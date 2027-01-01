import { computeChecksum } from '../core/rng';
import type { BlueprintData, ProfileData, WorldMeta, WorldSaveData } from '../core/types';
import { SAVE_VERSION } from '../core/types';

const DB_NAME = 'vsmart_world_db';
const DB_VERSION = 1;
const STORE_WORLDS = 'worlds';
const STORE_META = 'meta';
const PROFILE_KEY = 'vsmart_world_profile_v1';

export class SaveSystem {
  private dbPromise: Promise<IDBDatabase | null>;

  constructor() {
    this.dbPromise = this.openDB();
  }

  private openDB(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_WORLDS)) db.createObjectStore(STORE_WORLDS);
          if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('[SaveSystem] IndexedDB unavailable, using fallback storage.');
          resolve(null);
        };
      } catch {
        resolve(null);
      }
    });
  }

  async listWorlds(): Promise<WorldMeta[]> {
    const db = await this.dbPromise;
    if (!db) {
      return this.listFallbackMeta();
    }
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const store = tx.objectStore(STORE_META);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as WorldMeta[]).filter(Boolean);
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  }

  async saveWorld(save: WorldSaveData): Promise<{ ok: boolean; error?: string }> {
    try {
      const payload: WorldSaveData = {
        ...save,
        version: SAVE_VERSION,
        meta: { ...save.meta, updatedAt: Date.now(), version: SAVE_VERSION },
        checksum: '',
      };
      const bodyStr = JSON.stringify({
        settings: payload.settings,
        player: payload.player,
        chunkEdits: payload.chunkEdits,
        dayCount: payload.dayCount,
      });
      payload.checksum = computeChecksum(bodyStr);

      const db = await this.dbPromise;
      if (!db) {
        return this.saveFallback(payload);
      }
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_WORLDS, STORE_META], 'readwrite');
        tx.objectStore(STORE_WORLDS).put(payload, payload.meta.id);
        tx.objectStore(STORE_META).put(payload.meta, payload.meta.id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      });
      return { ok: true };
    } catch (err) {
      console.error('[SaveSystem] Failed to save world:', err);
      return { ok: false, error: err instanceof Error ? err.message : 'Save failed' };
    }
  }

  async loadWorld(id: string): Promise<{ data: WorldSaveData | null; warning?: string }> {
    try {
      const db = await this.dbPromise;
      let raw: WorldSaveData | null = null;
      if (!db) {
        raw = this.loadFallback(id);
      } else {
        raw = await new Promise<WorldSaveData | null>((resolve) => {
          const tx = db.transaction(STORE_WORLDS, 'readonly');
          const req = tx.objectStore(STORE_WORLDS).get(id);
          req.onsuccess = () => resolve((req.result as WorldSaveData) ?? null);
          req.onerror = () => resolve(null);
        });
      }
      if (!raw) return { data: null };

      // Integrity checksum validation
      const bodyStr = JSON.stringify({
        settings: raw.settings,
        player: raw.player,
        chunkEdits: raw.chunkEdits,
        dayCount: raw.dayCount,
      });
      const expected = computeChecksum(bodyStr);
      let warning: string | undefined;
      if (raw.checksum && raw.checksum !== expected) {
        warning = 'Save integrity mismatch detected — recovered latest readable state.';
        console.warn('[SaveSystem]', warning);
      }
      return { data: migrateSave(raw), warning };
    } catch (err) {
      console.error('[SaveSystem] Load error:', err);
      return { data: null, warning: 'Could not read world save file.' };
    }
  }

  async renameWorld(id: string, newName: string): Promise<boolean> {
    const clean = newName.trim().slice(0, 32);
    if (!clean) return false;
    const { data } = await this.loadWorld(id);
    if (!data) return false;
    data.meta.name = clean;
    const res = await this.saveWorld(data);
    return res.ok;
  }

  async deleteWorld(id: string): Promise<boolean> {
    try {
      const db = await this.dbPromise;
      if (!db) {
        localStorage.removeItem(`vsmart_world_${id}`);
        const metas = this.listFallbackMeta().filter((m) => m.id !== id);
        localStorage.setItem('vsmart_worlds_index', JSON.stringify(metas));
        return true;
      }
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_WORLDS, STORE_META], 'readwrite');
        tx.objectStore(STORE_WORLDS).delete(id);
        tx.objectStore(STORE_META).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch (err) {
      console.error('[SaveSystem] Delete error:', err);
      return false;
    }
  }

  exportWorldJSON(save: WorldSaveData): string {
    return JSON.stringify(save, null, 2);
  }

  validateImportedJSON(json: string): WorldSaveData | null {
    try {
      const parsed = JSON.parse(json) as WorldSaveData;
      if (!parsed || !parsed.meta?.id || !parsed.settings || !parsed.player) return null;
      return migrateSave({
        ...parsed,
        meta: { ...parsed.meta, id: `w_${Date.now()}_${Math.floor(Math.random() * 999)}` },
      });
    } catch {
      return null;
    }
  }

  loadProfile(defaultName: string): ProfileData {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as ProfileData;
        return {
          playerName: p.playerName || defaultName,
          skinId: p.skinId || 'ranger',
          unlockedSkins: Array.isArray(p.unlockedSkins) ? p.unlockedSkins : ['ranger', 'nomad'],
          totalCoins: Number.isFinite(p.totalCoins) ? p.totalCoins : 60,
          totalAchievements: Array.isArray(p.totalAchievements) ? p.totalAchievements : [],
          totalPlayTimeSeconds: Number.isFinite(p.totalPlayTimeSeconds) ? p.totalPlayTimeSeconds : 0,
          blueprints: Array.isArray(p.blueprints) ? p.blueprints : [],
        };
      }
    } catch {
      // ignore corrupted profile
    }
    return {
      playerName: defaultName,
      skinId: 'ranger',
      unlockedSkins: ['ranger', 'nomad'],
      totalCoins: 60,
      totalAchievements: [],
      totalPlayTimeSeconds: 0,
      blueprints: [],
    };
  }

  saveProfile(profile: ProfileData): void {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (err) {
      console.warn('[SaveSystem] Failed to save profile:', err);
    }
  }

  addCustomBlueprint(profile: ProfileData, bp: BlueprintData): void {
    profile.blueprints = [bp, ...profile.blueprints.filter((x) => x.id !== bp.id)].slice(0, 20);
    this.saveProfile(profile);
  }

  private listFallbackMeta(): WorldMeta[] {
    try {
      const raw = localStorage.getItem('vsmart_worlds_index');
      return raw ? (JSON.parse(raw) as WorldMeta[]) : [];
    } catch {
      return [];
    }
  }

  private saveFallback(save: WorldSaveData): { ok: boolean; error?: string } {
    try {
      localStorage.setItem(`vsmart_world_${save.meta.id}`, JSON.stringify(save));
      const metas = this.listFallbackMeta().filter((m) => m.id !== save.meta.id);
      metas.unshift(save.meta);
      localStorage.setItem('vsmart_worlds_index', JSON.stringify(metas));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Storage quota exceeded' };
    }
  }

  private loadFallback(id: string): WorldSaveData | null {
    try {
      const raw = localStorage.getItem(`vsmart_world_${id}`);
      return raw ? (JSON.parse(raw) as WorldSaveData) : null;
    } catch {
      return null;
    }
  }
}

export function migrateSave(raw: WorldSaveData): WorldSaveData {
  return {
    ...raw,
    version: SAVE_VERSION,
    chunkEdits: raw.chunkEdits ?? {},
    chests: Array.isArray(raw.chests) ? raw.chests : [],
    furnaces: Array.isArray(raw.furnaces) ? raw.furnaces : [],
    npcStates: raw.npcStates ?? {},
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    quests: Array.isArray(raw.quests) ? raw.quests : [],
    weather: raw.weather ?? 'clear',
    timeOfDay: Number.isFinite(raw.timeOfDay) ? raw.timeOfDay : 0.22,
    dayCount: Math.max(1, raw.dayCount ?? 1),
  };
}
