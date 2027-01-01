import type {
  AppScreen,
  BlueprintData,
  ChestData,
  Difficulty,
  FurnaceData,
  GameMode,
  GameSettings,
  ItemStack,
  ProfileData,
  WorldMeta,
} from '../core/types';
import { detectIsMobile } from '../core/settings';
import { AVATAR_SKINS } from '../entities/PlayerAvatar';
import type { WorldEntity } from '../entities/EntityManager';
import { BUILTIN_BLUEPRINTS } from '../gameplay/Blueprints';
import { canCraft, RECIPES } from '../gameplay/CraftingSystem';
import type { RecipeDef } from '../gameplay/CraftingSystem';
import type { Inventory, InventorySlotRef } from '../gameplay/Inventory';
import { getItem, ITEM_LIST } from '../gameplay/ItemRegistry';
import { ACHIEVEMENTS, QUEST_DEFS } from '../gameplay/ProgressionSystem';
import type { ProgressionSystem } from '../gameplay/ProgressionSystem';
import type { SurvivalSystem } from '../gameplay/SurvivalSystem';
import type { ChatMessage, ConnectionState } from '../multiplayer/MultiplayerClient';
import { IconRenderer } from './IconRenderer';

export interface UIActions {
  getWorlds: () => WorldMeta[];
  quickPlay: (mode: GameMode) => void;
  createWorld: (opts: { name: string; seedText: string; mode: GameMode; difficulty: Difficulty; dayCycleEnabled: boolean; weatherEnabled: boolean; keepInventory: boolean }) => void;
  loadWorld: (id: string) => void;
  renameWorld: (id: string, name: string) => void;
  deleteWorld: (id: string) => void;
  exportWorld: (id: string) => void;
  importWorldJSON: (json: string) => void;
  setScreen: (screen: AppScreen) => void;
  resumeGame: () => void;
  saveNow: () => void;
  exitToMenu: () => void;
  respawn: (keepGear?: boolean) => void;
  watchRewardedHeal: () => void;
  selectHotbar: (idx: number) => void;
  swapSlots: (from: InventorySlotRef, to: InventorySlotRef) => void;
  splitSlot: (ref: InventorySlotRef) => void;
  sortInventory: () => void;
  giveCreativeItem: (itemId: string) => void;
  craft: (recipe: RecipeDef) => void;
  transferChestSlot: (chest: ChestData, slotIdx: number, fromPlayer: boolean) => void;
  interactFurnace: (furnace: FurnaceData, field: 'input' | 'fuel' | 'output') => void;
  tradeNPC: (offerId: string) => void;
  placeBlueprint: (bp: BlueprintData) => void;
  rotateBlueprint: () => number;
  setSelectionPos: (which: 'A' | 'B') => void;
  copySelection: (name: string) => void;
  undo: () => void;
  redo: () => void;
  toggleSymmetry: (axis: 'x' | 'z') => void;
  claimQuest: (questId: string) => void;
  summonBoss: () => void;
  toggleCamera: () => void;
  toggleFly: () => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  selectOrBuySkin: (skinId: string) => void;
  renamePlayer: (name: string) => void;
  connectMP: (url: string, room: string) => void;
  disconnectMP: () => void;
  sendChat: (text: string) => void;
  sendEmote: (emote: 'wave' | 'cheer' | 'build') => void;
  onMobileMove: (x: number, y: number) => void;
  onMobileBtn: (btn: 'jump' | 'mine' | 'place' | 'crouch' | 'sprint', down: boolean) => void;
  onMobileInteract: () => void;
  clickSfx: () => void;
}

export interface HudSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  biome: string;
  dayCount: number;
  timeLabel: string;
  weather: string;
  fps: number;
  chunks: number;
  mode: GameMode;
  flying: boolean;
  cameraMode: string;
  pointerLocked: boolean;
  interactLabel: string;
  damageFlash: number;
  oxygen: number;
  headInWater: boolean;
  mpState: ConnectionState;
  mpRoom: string;
  mpCount: number;
  sdkEnv: string;
  selectedName: string;
  coins: number;
  level: number;
}

export class UIManager {
  private root: HTMLElement;
  private icons: IconRenderer;
  private actions: UIActions;
  private screen: AppScreen = 'loading';
  private selectedInvRef: InventorySlotRef | null = null;
  private craftTab: RecipeDef['category'] = 'basics';
  private questTab: 'quests' | 'daily' | 'achievements' = 'quests';
  private showCreateForm = false;
  private activeChest: ChestData | null = null;
  private activeFurnace: FurnaceData | null = null;
  private activeNpc: WorldEntity | null = null;
  private hasBench = false;
  private creativeTab = false;
  private mpStatusText = 'Offline (Single Player)';
  private mpChat: ChatMessage[] = [];

  private hudEls: Partial<{
    hpFill: HTMLElement;
    hpText: HTMLElement;
    hungerFill: HTMLElement;
    hungerText: HTMLElement;
    stamFill: HTMLElement;
    stamText: HTMLElement;
    coordsPill: HTMLElement;
    fpsPill: HTMLElement;
    selectedLabel: HTMLElement;
    interactPrompt: HTMLElement;
    lockHint: HTMLElement;
    damageFlash: HTMLElement;
    underwaterTint: HTMLElement;
    hotbar: HTMLElement;
    minimap: HTMLCanvasElement;
    chatMsgs: HTMLElement;
  }> = {};

  private toastContainer: HTMLElement;

  constructor(root: HTMLElement, icons: IconRenderer, actions: UIActions) {
    this.root = root;
    this.icons = icons;
    this.actions = actions;

    this.toastContainer = document.createElement('div');
    this.toastContainer.className = 'toast-stack';
    document.body.appendChild(this.toastContainer);
  }

  toast(message: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  setMpStatus(state: ConnectionState, info?: string, chat?: ChatMessage[]): void {
    this.mpStatusText = info || (state === 'connected' ? 'Connected' : state === 'connecting' ? 'Connecting…' : state === 'error' ? 'Connection failed' : 'Offline');
    if (chat) this.mpChat = chat;
    if (this.hudEls.chatMsgs) {
      this.hudEls.chatMsgs.innerHTML = this.mpChat
        .slice(-5)
        .map((m) => `<div class="chat-line ${m.system ? 'sys' : ''}"><strong>${esc(m.sender)}:</strong> ${esc(m.text)}</div>`)
        .join('');
    }
  }

  openChest(chest: ChestData): void {
    this.activeChest = chest;
  }

  openFurnace(furnace: FurnaceData): void {
    this.activeFurnace = furnace;
  }

  openNpc(npc: WorldEntity): void {
    this.activeNpc = npc;
  }

  setHasBench(val: boolean): void {
    this.hasBench = val;
  }

  render(
    screen: AppScreen,
    ctx: {
      settings: GameSettings;
      profile: ProfileData;
      inv: Inventory;
      survival: SurvivalSystem;
      prog: ProgressionSystem;
      mode: GameMode;
      sdkEnv: string;
      adsEnabled: boolean;
      mpState: ConnectionState;
      mpRoom: string;
      rotationDeg: number;
      hasSelA: boolean;
      hasSelB: boolean;
      symX: boolean;
      symZ: boolean;
      canUndo: boolean;
      canRedo: boolean;
      worldName?: string;
    }
  ): void {
    this.screen = screen;
    this.selectedInvRef = null;
    this.hudEls = {};

    if (screen === 'loading') {
      this.root.innerHTML = '';
      return;
    }

    if (screen === 'menu') {
      this.renderMenu(ctx.settings, ctx.profile, ctx.sdkEnv);
      return;
    }

    // Always render HUD underneath active gameplay/modals
    this.renderHUD(ctx.settings, ctx.inv, ctx.mode);

    if (screen === 'paused') this.renderPause(ctx.worldName ?? 'World', ctx.sdkEnv, ctx.adsEnabled);
    else if (screen === 'inventory') this.renderInventoryModal(ctx.inv, ctx.mode);
    else if (screen === 'crafting') this.renderCraftingModal(ctx.inv);
    else if (screen === 'chest' && this.activeChest) this.renderChestModal(this.activeChest, ctx.inv);
    else if (screen === 'furnace' && this.activeFurnace) this.renderFurnaceModal(this.activeFurnace, ctx.inv);
    else if (screen === 'npc' && this.activeNpc) this.renderNpcModal(this.activeNpc, ctx.inv);
    else if (screen === 'blueprints') this.renderBlueprintsModal(ctx.profile, ctx.rotationDeg, ctx.hasSelA, ctx.hasSelB, ctx.symX, ctx.symZ, ctx.canUndo, ctx.canRedo);
    else if (screen === 'quests') this.renderQuestsModal(ctx.prog, ctx.survival);
    else if (screen === 'settings') this.renderSettingsModal(ctx.settings);
    else if (screen === 'multiplayer') this.renderMultiplayerModal(ctx.mpState, ctx.mpRoom, ctx.settings);
    else if (screen === 'profile') this.renderProfileModal(ctx.profile, ctx.settings);
    else if (screen === 'death') this.renderDeathModal(ctx.sdkEnv, ctx.adsEnabled);
  }

  private renderMenu(settings: GameSettings, profile: ProfileData, sdkEnv: string): void {
    const worlds = this.actions.getWorlds();
    const wrap = document.createElement('div');
    wrap.className = 'menu-shell';
    wrap.innerHTML = `
      <div class="menu-left">
        <div>
          <span class="sdk-badge">VSMART STUDIO · ${sdkEnv.toUpperCase()}</span>
          <h1 class="menu-hero-title">VSMART<br/>WORLD</h1>
        </div>
        <p class="menu-hero-sub">Explore an infinite procedural 3D voxel world. Mine rare crystals, craft tools, build cities in Creative Mode, trade with villagers, and survive the night.</p>
        <div class="menu-actions">
          <button id="btn-quick-survival" class="btn btn-primary btn-play-main">Play Survival World</button>
          <div class="menu-grid-2">
            <button id="btn-quick-creative" class="btn btn-amber">Creative Sandbox</button>
            <button id="btn-menu-create" class="btn">+ New Custom World</button>
          </div>
          <div class="menu-grid-3">
            <button id="btn-menu-mp" class="btn btn-sm">Multiplayer</button>
            <button id="btn-menu-profile" class="btn btn-sm">Profile &amp; Skins</button>
            <button id="btn-menu-settings" class="btn btn-sm">Settings</button>
          </div>
        </div>
        <div class="menu-footer-note">
          <span>Player: <strong>${esc(profile.playerName)}</strong></span>
          <span>•</span>
          <span>${profile.totalCoins} Coins</span>
          <span>•</span>
          <span>${profile.totalAchievements.length} Achievements</span>
        </div>
      </div>

      <div class="menu-right">
        ${this.showCreateForm ? `
          <div class="between">
            <h2 class="modal-title">Create New World</h2>
            <button id="btn-close-create" class="btn btn-sm">Back</button>
          </div>
          <div class="col">
            <label class="field-label" for="new-world-name">World Name</label>
            <input id="new-world-name" type="text" maxlength="28" value="My VSmart World" />
          </div>
          <div class="col">
            <label class="field-label" for="new-world-seed">Seed (optional)</label>
            <input id="new-world-seed" type="text" maxlength="24" placeholder="Leave blank for random" />
          </div>
          <div class="row">
            <div class="col">
              <label class="field-label" for="new-world-mode">Game Mode</label>
              <select id="new-world-mode">
                <option value="survival">Survival</option>
                <option value="creative">Creative</option>
              </select>
            </div>
            <div class="col">
              <label class="field-label" for="new-world-diff">Difficulty</label>
              <select id="new-world-diff">
                <option value="peaceful">Peaceful</option>
                <option value="easy">Easy</option>
                <option value="normal" selected>Normal</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
          <div class="row muted">
            <label><input id="new-world-day" type="checkbox" checked /> Day/Night</label>
            <label><input id="new-world-weather" type="checkbox" checked /> Weather</label>
            <label><input id="new-world-keep" type="checkbox" /> Keep Gear</label>
          </div>
          <button id="btn-create-submit" class="btn btn-primary btn-block">Generate &amp; Enter World</button>
        ` : `
          <div class="between">
            <h2 class="modal-title">Saved Worlds (${worlds.length})</h2>
            <label class="btn btn-sm" style="cursor:pointer;">
              Import JSON
              <input id="input-import-world" type="file" accept=".json" style="display:none;" />
            </label>
          </div>
          <div class="world-list">
            ${worlds.length === 0 ? `<p class="muted" style="text-align:center;padding:24px 8px;">No saved worlds yet. Click <strong>Play Survival World</strong> or create a custom world to begin!</p>` : worlds.map((w) => `
              <div class="world-item">
                <div class="world-item-meta">
                  <div class="world-item-name">${esc(w.name)}</div>
                  <div class="world-item-sub">${w.mode.toUpperCase()} · ${w.difficulty} · Day ${w.dayCount} · Seed ${w.seed}</div>
                </div>
                <div class="world-item-btns">
                  <button class="btn btn-primary btn-sm" data-play="${esc(w.id)}">Play</button>
                  <button class="btn btn-sm" data-rename="${esc(w.id)}" title="Rename">✎</button>
                  <button class="btn btn-sm" data-export="${esc(w.id)}" title="Export JSON">⤓</button>
                  <button class="btn btn-danger btn-sm" data-del="${esc(w.id)}" title="Delete">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="divider"></div>
          <p class="muted" style="margin:0;font-size:0.75rem;">
            Desktop: WASD move · Mouse look · LMB mine · RMB place · E bag · C craft · F interact · V camera · G fly
          </p>
        `}
      </div>
    `;

    this.root.innerHTML = '';
    this.root.appendChild(wrap);

    wrap.querySelector('#btn-quick-survival')?.addEventListener('click', () => { this.actions.clickSfx(); this.actions.quickPlay('survival'); });
    wrap.querySelector('#btn-quick-creative')?.addEventListener('click', () => { this.actions.clickSfx(); this.actions.quickPlay('creative'); });
    wrap.querySelector('#btn-menu-create')?.addEventListener('click', () => { this.actions.clickSfx(); this.showCreateForm = true; this.renderMenu(settings, profile, sdkEnv); });
    wrap.querySelector('#btn-close-create')?.addEventListener('click', () => { this.actions.clickSfx(); this.showCreateForm = false; this.renderMenu(settings, profile, sdkEnv); });
    wrap.querySelector('#btn-menu-mp')?.addEventListener('click', () => { this.actions.clickSfx(); this.actions.setScreen('multiplayer'); });
    wrap.querySelector('#btn-menu-profile')?.addEventListener('click', () => { this.actions.clickSfx(); this.actions.setScreen('profile'); });
    wrap.querySelector('#btn-menu-settings')?.addEventListener('click', () => { this.actions.clickSfx(); this.actions.setScreen('settings'); });

    wrap.querySelector('#btn-create-submit')?.addEventListener('click', () => {
      const name = (wrap.querySelector('#new-world-name') as HTMLInputElement).value.trim() || 'My VSmart World';
      const seedText = (wrap.querySelector('#new-world-seed') as HTMLInputElement).value.trim();
      const mode = (wrap.querySelector('#new-world-mode') as HTMLSelectElement).value as GameMode;
      const difficulty = (wrap.querySelector('#new-world-diff') as HTMLSelectElement).value as Difficulty;
      const dayCycleEnabled = (wrap.querySelector('#new-world-day') as HTMLInputElement).checked;
      const weatherEnabled = (wrap.querySelector('#new-world-weather') as HTMLInputElement).checked;
      const keepInventory = (wrap.querySelector('#new-world-keep') as HTMLInputElement).checked;
      this.showCreateForm = false;
      this.actions.createWorld({ name, seedText, mode, difficulty, dayCycleEnabled, weatherEnabled, keepInventory });
    });

    wrap.querySelector('#input-import-world')?.addEventListener('change', (ev) => {
      const file = (ev.target as HTMLInputElement).files?.[0];
      if (!file) return;
      file.text().then((txt) => this.actions.importWorldJSON(txt));
    });

    wrap.querySelectorAll('[data-play]').forEach((el) => {
      el.addEventListener('click', () => { this.actions.clickSfx(); this.actions.loadWorld((el as HTMLElement).dataset.play!); });
    });
    wrap.querySelectorAll('[data-rename]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.rename!;
        const name = window.prompt('Enter new world name:');
        if (name) this.actions.renameWorld(id, name);
      });
    });
    wrap.querySelectorAll('[data-export]').forEach((el) => {
      el.addEventListener('click', () => this.actions.exportWorld((el as HTMLElement).dataset.export!));
    });
    wrap.querySelectorAll('[data-del]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.del!;
        if (window.confirm('Delete this saved world permanently?')) this.actions.deleteWorld(id);
      });
    });
  }

  private renderHUD(settings: GameSettings, inv: Inventory, mode: GameMode): void {
    const showMobile = settings.controlScheme === 'mobile' || (settings.controlScheme === 'auto' && detectIsMobile());
    const hud = document.createElement('div');
    hud.className = 'hud-layer';
    hud.innerHTML = `
      <div id="underwater-tint" class="underwater-tint"></div>
      <div id="damage-flash" class="damage-flash"></div>
      <div class="crosshair"></div>
      <div id="lock-hint" class="lock-hint ${showMobile ? 'hidden' : ''}">Click canvas to look · ESC pause · E bag · C craft</div>

      <div class="hud-top-left">
        <div id="hud-coords" class="hud-pill ${settings.showCoordinates ? '' : 'hidden'}">XYZ 0, 0, 0</div>
        <div id="hud-fps" class="hud-pill ${settings.showFps ? '' : 'hidden'}">60 FPS</div>
      </div>

      <div class="hud-top-right interactive">
        <button id="hud-btn-inv" class="hud-icon-btn" title="Inventory (E)">🎒</button>
        <button id="hud-btn-craft" class="hud-icon-btn" title="Crafting (C)">⚒</button>
        <button id="hud-btn-bp" class="hud-icon-btn" title="Blueprints (B)">🏛</button>
        <button id="hud-btn-quest" class="hud-icon-btn" title="Quests &amp; Boss (Q)">★</button>
        <button id="hud-btn-cam" class="hud-icon-btn" title="Camera View (V)">👁</button>
        <button id="hud-btn-fly" class="hud-icon-btn" title="Toggle Fly (G)">🕊</button>
        <button id="hud-btn-save" class="hud-icon-btn" title="Save World">💾</button>
        <button id="hud-btn-pause" class="hud-icon-btn" title="Pause (Esc)">☰</button>
      </div>

      <div class="minimap-wrap">
        <canvas id="hud-minimap" width="108" height="108"></canvas>
      </div>

      <div id="chat-overlay" class="chat-overlay">
        <div id="chat-msgs" class="chat-messages"></div>
      </div>

      <div id="interact-prompt" class="interact-prompt hidden"></div>

      <div class="hud-bottom interactive">
        <div id="selected-label" class="selected-label"></div>
        <div class="status-bars ${mode === 'creative' ? 'hidden' : ''}">
          <div class="stat-bar"><div id="hp-fill" class="stat-bar-fill hp" style="width:100%"></div><div id="hp-text" class="stat-bar-label">HP 100</div></div>
          <div class="stat-bar"><div id="hunger-fill" class="stat-bar-fill hunger" style="width:100%"></div><div id="hunger-text" class="stat-bar-label">FOOD 100</div></div>
          <div class="stat-bar"><div id="stam-fill" class="stat-bar-fill stamina" style="width:100%"></div><div id="stam-text" class="stat-bar-label">STM 100</div></div>
        </div>
        <div id="hud-hotbar" class="hotbar"></div>
      </div>

      ${showMobile ? `
        <div class="mobile-controls">
          <div id="joy-base" class="joy-base"><div id="joy-knob" class="joy-knob"></div></div>
          <div class="mobile-actions">
            <button id="mob-mine" class="mob-btn">MINE</button>
            <button id="mob-place" class="mob-btn amber">PLACE</button>
            <button id="mob-use" class="mob-btn">USE</button>
            <button id="mob-jump" class="mob-btn accent">JUMP</button>
            <button id="mob-crouch" class="mob-btn sm">DOWN</button>
            <button id="mob-fly" class="mob-btn sm">FLY</button>
          </div>
        </div>
      ` : ''}
    `;

    this.root.innerHTML = '';
    this.root.appendChild(hud);

    this.hudEls = {
      hpFill: hud.querySelector('#hp-fill') as HTMLElement,
      hpText: hud.querySelector('#hp-text') as HTMLElement,
      hungerFill: hud.querySelector('#hunger-fill') as HTMLElement,
      hungerText: hud.querySelector('#hunger-text') as HTMLElement,
      stamFill: hud.querySelector('#stam-fill') as HTMLElement,
      stamText: hud.querySelector('#stam-text') as HTMLElement,
      coordsPill: hud.querySelector('#hud-coords') as HTMLElement,
      fpsPill: hud.querySelector('#hud-fps') as HTMLElement,
      selectedLabel: hud.querySelector('#selected-label') as HTMLElement,
      interactPrompt: hud.querySelector('#interact-prompt') as HTMLElement,
      lockHint: hud.querySelector('#lock-hint') as HTMLElement,
      damageFlash: hud.querySelector('#damage-flash') as HTMLElement,
      underwaterTint: hud.querySelector('#underwater-tint') as HTMLElement,
      hotbar: hud.querySelector('#hud-hotbar') as HTMLElement,
      minimap: hud.querySelector('#hud-minimap') as HTMLCanvasElement,
      chatMsgs: hud.querySelector('#chat-msgs') as HTMLElement,
    };

    this.refreshHotbar(inv);

    hud.querySelector('#hud-btn-inv')?.addEventListener('click', () => this.actions.setScreen('inventory'));
    hud.querySelector('#hud-btn-craft')?.addEventListener('click', () => this.actions.setScreen('crafting'));
    hud.querySelector('#hud-btn-bp')?.addEventListener('click', () => this.actions.setScreen('blueprints'));
    hud.querySelector('#hud-btn-quest')?.addEventListener('click', () => this.actions.setScreen('quests'));
    hud.querySelector('#hud-btn-cam')?.addEventListener('click', () => this.actions.toggleCamera());
    hud.querySelector('#hud-btn-fly')?.addEventListener('click', () => this.actions.toggleFly());
    hud.querySelector('#hud-btn-save')?.addEventListener('click', () => this.actions.saveNow());
    hud.querySelector('#hud-btn-pause')?.addEventListener('click', () => this.actions.setScreen('paused'));

    if (showMobile) this.bindMobileControls(hud);
  }

  private bindMobileControls(hud: HTMLElement): void {
    const base = hud.querySelector('#joy-base') as HTMLElement;
    const knob = hud.querySelector('#joy-knob') as HTMLElement;
    let joyTouchId: number | null = null;
    const maxR = 38;

    const updateStick = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.actions.onMobileMove(dx / maxR, -dy / maxR);
    };

    base.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      if (!t) return;
      joyTouchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    }, { passive: false });

    base.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === joyTouchId) updateStick(t.clientX, t.clientY);
      }
    }, { passive: false });

    const endJoy = () => {
      joyTouchId = null;
      knob.style.transform = 'translate(0, 0)';
      this.actions.onMobileMove(0, 0);
    };
    base.addEventListener('touchend', endJoy);
    base.addEventListener('touchcancel', endJoy);

    const holdBtn = (id: string, btn: 'jump' | 'mine' | 'place' | 'crouch' | 'sprint') => {
      const el = hud.querySelector(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => { e.preventDefault(); this.actions.onMobileBtn(btn, true); }, { passive: false });
      el.addEventListener('touchend', () => this.actions.onMobileBtn(btn, false));
      el.addEventListener('touchcancel', () => this.actions.onMobileBtn(btn, false));
    };
    holdBtn('#mob-jump', 'jump');
    holdBtn('#mob-mine', 'mine');
    holdBtn('#mob-place', 'place');
    holdBtn('#mob-crouch', 'crouch');
    hud.querySelector('#mob-fly')?.addEventListener('touchstart', (e) => { e.preventDefault(); this.actions.toggleFly(); }, { passive: false });
    hud.querySelector('#mob-use')?.addEventListener('touchstart', (e) => { e.preventDefault(); this.actions.onMobileInteract(); }, { passive: false });
  }

  refreshHotbar(inv: Inventory): void {
    const el = this.hudEls.hotbar;
    if (!el) return;
    el.innerHTML = inv.hotbar
      .map((s, i) => {
        const icon = s ? `<img src="${this.icons.getIcon(s.id)}" alt="" />` : '';
        const count = s && s.count > 1 ? `<span class="inv-count">${s.count}</span>` : '';
        const dur = s && s.maxDurability && s.durability !== undefined
          ? `<div class="inv-dur-bar"><div class="inv-dur-fill" style="width:${Math.round((s.durability / s.maxDurability) * 100)}%"></div></div>`
          : '';
        return `<div class="inv-slot ${inv.selectedSlot === i ? 'selected' : ''}" data-hslot="${i}"><span class="inv-key">${i + 1}</span>${icon}${count}${dur}</div>`;
      })
      .join('');
    el.querySelectorAll('[data-hslot]').forEach((node) => {
      node.addEventListener('click', () => this.actions.selectHotbar(Number((node as HTMLElement).dataset.hslot)));
    });
  }

  updateHUD(snap: HudSnapshot, survival: SurvivalSystem, drawMinimap: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): void {
    if (this.screen !== 'playing' && !this.hudEls.hpFill) return;
    if (this.hudEls.hpFill) {
      this.hudEls.hpFill.style.width = `${Math.round((survival.health / survival.maxHealth) * 100)}%`;
      this.hudEls.hpText!.textContent = `HP ${Math.ceil(survival.health)}`;
    }
    if (this.hudEls.hungerFill) {
      this.hudEls.hungerFill.style.width = `${Math.round((survival.hunger / survival.maxHunger) * 100)}%`;
      this.hudEls.hungerText!.textContent = snap.headInWater ? `O2 ${Math.ceil(snap.oxygen)}` : `FOOD ${Math.ceil(survival.hunger)}`;
    }
    if (this.hudEls.stamFill) {
      this.hudEls.stamFill.style.width = `${Math.round((survival.stamina / survival.maxStamina) * 100)}%`;
      this.hudEls.stamText!.textContent = snap.flying ? 'FLYING' : `STM ${Math.ceil(survival.stamina)}`;
    }
    if (this.hudEls.coordsPill) {
      const mp = snap.mpState === 'connected' ? ` · ROOM ${snap.mpRoom} (${snap.mpCount})` : '';
      this.hudEls.coordsPill.textContent = `${Math.floor(snap.x)}, ${Math.floor(snap.y)}, ${Math.floor(snap.z)} · ${snap.biome} · Day ${snap.dayCount} ${snap.timeLabel}${snap.weather !== 'clear' ? ` · ${snap.weather}` : ''}${mp}`;
    }
    if (this.hudEls.fpsPill) {
      this.hudEls.fpsPill.textContent = `${Math.round(snap.fps)} FPS · ${snap.chunks} chunks · Lv ${snap.level} · ${snap.coins}c`;
    }
    if (this.hudEls.selectedLabel) {
      this.hudEls.selectedLabel.textContent = snap.selectedName;
    }
    if (this.hudEls.interactPrompt) {
      if (snap.interactLabel) {
        this.hudEls.interactPrompt.textContent = snap.interactLabel;
        this.hudEls.interactPrompt.classList.remove('hidden');
      } else {
        this.hudEls.interactPrompt.classList.add('hidden');
      }
    }
    if (this.hudEls.lockHint) {
      this.hudEls.lockHint.classList.toggle('hidden', snap.pointerLocked || this.screen !== 'playing');
    }
    if (this.hudEls.damageFlash) {
      this.hudEls.damageFlash.style.opacity = String(Math.min(1, snap.damageFlash));
    }
    if (this.hudEls.underwaterTint) {
      this.hudEls.underwaterTint.classList.toggle('active', snap.headInWater);
    }
    if (this.hudEls.minimap) {
      const ctx = this.hudEls.minimap.getContext('2d');
      if (ctx) drawMinimap(ctx, this.hudEls.minimap.width, this.hudEls.minimap.height);
    }
  }

  private slotHtml(stack: ItemStack | null, refAttr: string, selected = false): string {
    const icon = stack ? `<img src="${this.icons.getIcon(stack.id)}" alt="" />` : '';
    const count = stack && stack.count > 1 ? `<span class="inv-count">${stack.count}</span>` : '';
    const title = stack ? `${getItem(stack.id)?.name ?? stack.id} (${stack.count})` : 'Empty';
    return `<div class="inv-slot ${selected ? 'selected' : ''}" ${refAttr} title="${esc(title)}">${icon}${count}</div>`;
  }

  private renderInventoryModal(inv: Inventory, mode: GameMode): void {
    const backdrop = this.makeModal('Inventory & Equipment', `
      <div class="between">
        <div class="tabs-row">
          <button class="tab-btn ${!this.creativeTab ? 'active' : ''}" id="tab-inv-bag">Backpack</button>
          ${mode === 'creative' ? `<button class="tab-btn ${this.creativeTab ? 'active' : ''}" id="tab-inv-creative">All Creative Items</button>` : ''}
        </div>
        <div class="row">
          <button class="btn btn-sm" id="btn-inv-split">Split Half</button>
          <button class="btn btn-sm" id="btn-inv-sort">Sort</button>
        </div>
      </div>

      ${this.creativeTab && mode === 'creative' ? `
        <p class="muted" style="margin:0;">Click any item to add a full stack to your hotbar or backpack.</p>
        <div class="creative-palette">
          ${ITEM_LIST.map((item) => `
            <div class="inv-slot" data-give="${esc(item.id)}" title="${esc(item.name)}">
              <img src="${this.icons.getIcon(item.id)}" alt="" />
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="row" style="justify-content:center;gap:14px;">
          <div class="col" style="flex:0 0 auto;align-items:center;">
            <span class="muted">Armor (DEF ${inv.getTotalDefense()})</span>
            <div class="row">
              ${(['helmet', 'chest', 'legs', 'boots'] as const).map((slot) => this.slotHtml(inv.armor[slot], `data-group="armor" data-slot="${slot}"`)).join('')}
            </div>
          </div>
        </div>
        <span class="muted">Backpack (click two slots to swap or merge)</span>
        <div class="inv-grid">
          ${inv.main.map((s, i) => this.slotHtml(s, `data-group="main" data-idx="${i}"`)).join('')}
        </div>
        <span class="muted">Hotbar</span>
        <div class="inv-grid">
          ${inv.hotbar.map((s, i) => this.slotHtml(s, `data-group="hotbar" data-idx="${i}"`, inv.selectedSlot === i)).join('')}
        </div>
      `}
    `);

    backdrop.querySelector('#tab-inv-bag')?.addEventListener('click', () => { this.creativeTab = false; this.actions.setScreen('inventory'); });
    backdrop.querySelector('#tab-inv-creative')?.addEventListener('click', () => { this.creativeTab = true; this.actions.setScreen('inventory'); });
    backdrop.querySelector('#btn-inv-sort')?.addEventListener('click', () => this.actions.sortInventory());
    backdrop.querySelector('#btn-inv-split')?.addEventListener('click', () => {
      if (this.selectedInvRef) {
        this.actions.splitSlot(this.selectedInvRef);
        this.selectedInvRef = null;
      } else {
        this.toast('Select a stack first, then click Split Half.');
      }
    });

    backdrop.querySelectorAll('[data-give]').forEach((el) => {
      el.addEventListener('click', () => {
        this.actions.giveCreativeItem((el as HTMLElement).dataset.give!);
        this.toast('Added to inventory.');
      });
    });

    backdrop.querySelectorAll('[data-group]').forEach((el) => {
      el.addEventListener('click', () => {
        const ds = (el as HTMLElement).dataset;
        const ref: InventorySlotRef = ds.group === 'armor'
          ? { group: 'armor', slot: ds.slot as 'helmet' | 'chest' | 'legs' | 'boots' }
          : { group: ds.group as 'main' | 'hotbar', index: Number(ds.idx) };
        if (!this.selectedInvRef) {
          this.selectedInvRef = ref;
          el.classList.add('selected');
        } else {
          this.actions.swapSlots(this.selectedInvRef, ref);
          this.selectedInvRef = null;
        }
      });
    });
  }

  private renderCraftingModal(inv: Inventory): void {
    const filtered = RECIPES.filter((r) => r.category === this.craftTab);
    const backdrop = this.makeModal(this.hasBench ? 'Artisan Bench Crafting' : 'Hand Crafting (use Bench for tier 3+)', `
      <div class="tabs-row">
        ${(['basics', 'building', 'tools', 'armor', 'food'] as const).map((cat) => `
          <button class="tab-btn ${this.craftTab === cat ? 'active' : ''}" data-ctab="${cat}">${cat.toUpperCase()}</button>
        `).join('')}
      </div>
      <div class="recipe-list">
        ${filtered.map((r) => {
          const outItem = getItem(r.output.id);
          const ready = canCraft(r, inv, this.hasBench);
          const ings = r.ingredients.map((ing) => {
            const have = inv.countItem(ing.id);
            const nm = getItem(ing.id)?.name ?? ing.id;
            return `<span style="color:${have >= ing.count ? '#7ef0d0' : '#f29e96'}">${ing.count}× ${esc(nm)} (${have})</span>`;
          }).join(', ');
          return `
            <div class="recipe-card ${ready ? 'ready' : ''}">
              <div class="recipe-top">
                <img src="${this.icons.getIcon(r.output.id)}" alt="" />
                <div>
                  <div style="font-weight:700;font-size:0.88rem;">${esc(outItem?.name ?? r.output.id)} ×${r.output.count}</div>
                  <div class="recipe-ings">${ings}</div>
                </div>
              </div>
              <button class="btn btn-sm ${ready ? 'btn-primary' : ''}" data-craft="${esc(r.id)}" ${ready ? '' : 'disabled'}>
                ${r.requiresBench && !this.hasBench ? 'Needs Artisan Bench' : ready ? 'Craft' : 'Missing Items'}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `);
    backdrop.querySelectorAll('[data-ctab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.craftTab = (el as HTMLElement).dataset.ctab as RecipeDef['category'];
        this.actions.setScreen('crafting');
      });
    });
    backdrop.querySelectorAll('[data-craft]').forEach((el) => {
      el.addEventListener('click', () => {
        const rec = RECIPES.find((r) => r.id === (el as HTMLElement).dataset.craft);
        if (rec) this.actions.craft(rec);
      });
    });
  }

  private renderChestModal(chest: ChestData, inv: Inventory): void {
    const backdrop = this.makeModal('Storage Chest', `
      <span class="muted">Click chest slot to take, or hotbar slot to store.</span>
      <div class="inv-grid" style="grid-template-columns:repeat(6,46px);">
        ${chest.slots.map((s, i) => this.slotHtml(s, `data-cslot="${i}"`)).join('')}
      </div>
      <div class="divider"></div>
      <span class="muted">Your Hotbar (click to deposit)</span>
      <div class="inv-grid">
        ${inv.hotbar.map((s, i) => this.slotHtml(s, `data-pslot="${i}"`)).join('')}
      </div>
    `, true);
    backdrop.querySelectorAll('[data-cslot]').forEach((el) => {
      el.addEventListener('click', () => this.actions.transferChestSlot(chest, Number((el as HTMLElement).dataset.cslot), false));
    });
    backdrop.querySelectorAll('[data-pslot]').forEach((el) => {
      el.addEventListener('click', () => this.actions.transferChestSlot(chest, Number((el as HTMLElement).dataset.pslot), true));
    });
  }

  private renderFurnaceModal(furnace: FurnaceData, inv: Inventory): void {
    const pct = Math.min(100, Math.round((furnace.cookProgress / Math.max(0.1, furnace.cookDuration)) * 100));
    const fuelPct = Math.min(100, Math.round((furnace.fuelTime / Math.max(1, furnace.maxFuelTime)) * 100));
    const backdrop = this.makeModal('Stone Furnace', `
      <p class="muted" style="margin:0;">Select an item in your hotbar, then click Input (ore/sand/raw meat) or Fuel (coal/wood/planks).</p>
      <div class="row" style="justify-content:center;gap:18px;">
        <div class="col" style="flex:0 0 auto;align-items:center;">
          <span class="muted">Input</span>
          ${this.slotHtml(furnace.input, 'data-ffield="input"')}
        </div>
        <div class="col" style="flex:0 0 auto;align-items:center;">
          <span class="muted">Fuel (${fuelPct}%)</span>
          ${this.slotHtml(furnace.fuel, 'data-ffield="fuel"')}
        </div>
        <div class="col" style="flex:0 0 auto;align-items:center;">
          <span class="muted">Output (${pct}%)</span>
          ${this.slotHtml(furnace.output, 'data-ffield="output"')}
        </div>
      </div>
      <div class="loading-bar-track"><div class="loading-bar-fill" style="width:${pct}%"></div></div>
      <div class="muted" style="text-align:center;">Smelts: Raw Iron/Copper/Gold, Sand → Glass, Cobble → Stone, Raw Meat → Feast, Wood → Coal</div>
      <div class="inv-grid">
        ${inv.hotbar.map((s, i) => this.slotHtml(s, `data-fhot="${i}"`, inv.selectedSlot === i)).join('')}
      </div>
    `, true);
    backdrop.querySelectorAll('[data-fhot]').forEach((el) => {
      el.addEventListener('click', () => { this.actions.selectHotbar(Number((el as HTMLElement).dataset.fhot)); this.actions.setScreen('furnace'); });
    });
    backdrop.querySelectorAll('[data-ffield]').forEach((el) => {
      el.addEventListener('click', () => this.actions.interactFurnace(furnace, (el as HTMLElement).dataset.ffield as 'input' | 'fuel' | 'output'));
    });
  }

  private renderNpcModal(npc: WorldEntity, inv: Inventory): void {
    const line = npc.dialogue?.[Math.floor(Math.random() * (npc.dialogue.length || 1))] ?? 'Hello, Traveler!';
    const backdrop = this.makeModal(npc.name, `
      <div style="padding:12px;border-radius:10px;background:rgba(255,255,255,0.06);border:1px solid var(--border);font-size:0.95rem;">
        “${esc(line)}”
      </div>
      <span class="muted">Available Trades</span>
      <div class="col">
        ${(npc.trades ?? []).map((t) => {
          const have = inv.countItem(t.costItem);
          const ok = have >= t.costCount;
          return `
            <div class="world-item">
              <div class="world-item-meta">
                <div class="world-item-name">${esc(t.label)}</div>
                <div class="world-item-sub">You have: ${have} ${esc(getItem(t.costItem)?.name ?? t.costItem)}</div>
              </div>
              <button class="btn btn-sm ${ok ? 'btn-primary' : ''}" data-trade="${esc(t.id)}" ${ok ? '' : 'disabled'}>Trade</button>
            </div>
          `;
        }).join('')}
      </div>
    `, true);
    backdrop.querySelectorAll('[data-trade]').forEach((el) => {
      el.addEventListener('click', () => this.actions.tradeNPC((el as HTMLElement).dataset.trade!));
    });
  }

  private renderBlueprintsModal(profile: ProfileData, rotDeg: number, hasA: boolean, hasB: boolean, symX: boolean, symZ: boolean, canUndo: boolean, canRedo: boolean): void {
    const allBps = [...BUILTIN_BLUEPRINTS, ...profile.blueprints];
    const backdrop = this.makeModal('Building Tools & Blueprints', `
      <div class="row" style="flex-wrap:wrap;">
        <button id="bp-rot" class="btn btn-sm">Rotate: ${rotDeg}°</button>
        <button id="bp-symx" class="btn btn-sm ${symX ? 'btn-primary' : ''}">Mirror X ${symX ? 'ON' : 'OFF'}</button>
        <button id="bp-symz" class="btn btn-sm ${symZ ? 'btn-primary' : ''}">Mirror Z ${symZ ? 'ON' : 'OFF'}</button>
        <button id="bp-posa" class="btn btn-sm">Set Corner A ${hasA ? '✓' : ''}</button>
        <button id="bp-posb" class="btn btn-sm">Set Corner B ${hasB ? '✓' : ''}</button>
        <button id="bp-copy" class="btn btn-sm btn-amber">Save Selection</button>
        <button id="bp-undo" class="btn btn-sm" ${canUndo ? '' : 'disabled'}>Undo</button>
        <button id="bp-redo" class="btn btn-sm" ${canRedo ? '' : 'disabled'}>Redo</button>
      </div>
      <p class="muted" style="margin:0;">Stamp architectural templates directly in front of you. Mirror X/Z clones placed blocks across the outpost center (X=6, Z=6). Undo/Redo reverses edits.</p>
      <div class="recipe-list">
        ${allBps.map((bp) => `
          <div class="recipe-card ready">
            <div style="font-weight:700;">${esc(bp.name)}</div>
            <div class="recipe-ings">${bp.width}×${bp.height}×${bp.depth} · ${bp.blocks.length} blocks · ${bp.builtin ? 'Built-in' : 'Custom'}</div>
            <button class="btn btn-sm btn-primary" data-bp="${esc(bp.id)}">Place Here</button>
          </div>
        `).join('')}
      </div>
    `);
    backdrop.querySelector('#bp-rot')?.addEventListener('click', () => { this.actions.rotateBlueprint(); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-symx')?.addEventListener('click', () => { this.actions.toggleSymmetry('x'); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-symz')?.addEventListener('click', () => { this.actions.toggleSymmetry('z'); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-posa')?.addEventListener('click', () => { this.actions.setSelectionPos('A'); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-posb')?.addEventListener('click', () => { this.actions.setSelectionPos('B'); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-copy')?.addEventListener('click', () => {
      const nm = window.prompt('Blueprint name:', 'My Structure');
      if (nm) this.actions.copySelection(nm);
    });
    backdrop.querySelector('#bp-undo')?.addEventListener('click', () => { this.actions.undo(); this.actions.setScreen('blueprints'); });
    backdrop.querySelector('#bp-redo')?.addEventListener('click', () => { this.actions.redo(); this.actions.setScreen('blueprints'); });
    backdrop.querySelectorAll('[data-bp]').forEach((el) => {
      el.addEventListener('click', () => {
        const bp = allBps.find((x) => x.id === (el as HTMLElement).dataset.bp);
        if (bp) this.actions.placeBlueprint(bp);
      });
    });
  }

  private renderQuestsModal(prog: ProgressionSystem, survival: SurvivalSystem): void {
    const backdrop = this.makeModal(`Adventure Log · Lv ${survival.level} · ${survival.coins} Coins`, `
      <div class="between">
        <div class="tabs-row">
          <button class="tab-btn ${this.questTab === 'quests' ? 'active' : ''}" data-qtab="quests">Quests</button>
          <button class="tab-btn ${this.questTab === 'daily' ? 'active' : ''}" data-qtab="daily">Daily</button>
          <button class="tab-btn ${this.questTab === 'achievements' ? 'active' : ''}" data-qtab="achievements">Achievements</button>
        </div>
        <button id="btn-summon-boss" class="btn btn-amber btn-sm">Summon Crystal Golem</button>
      </div>

      ${this.questTab === 'quests' ? `
        <div class="col">
          ${QUEST_DEFS.map((q) => {
            const p = prog.quests.find((x) => x.id === q.id);
            const done = p?.completed ?? false;
            const claimed = p?.claimed ?? false;
            return `
              <div class="world-item">
                <div class="world-item-meta">
                  <div class="world-item-name">${esc(q.title)} (${p?.progress ?? 0}/${q.target})</div>
                  <div class="world-item-sub">${esc(q.description)} · Reward: ${q.rewardCoins}c + ${q.rewardXp}XP</div>
                </div>
                <button class="btn btn-sm ${done && !claimed ? 'btn-primary' : ''}" data-claim="${esc(q.id)}" ${done && !claimed ? '' : 'disabled'}>
                  ${claimed ? 'Claimed' : done ? 'Claim' : 'In Progress'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      ` : this.questTab === 'daily' ? `
        <div class="col">
          <span class="muted">Daily Challenges (${prog.dailyChallenge.dateKey})</span>
          ${prog.dailyChallenge.tasks.map((t) => `
            <div class="world-item">
              <div class="world-item-meta">
                <div class="world-item-name">${t.id === 'daily_mine' ? 'Mine Blocks' : t.id === 'daily_build' ? 'Place Blocks' : 'Craft Items'} (${t.progress}/${t.target})</div>
                <div class="world-item-sub">Auto-reward: ${t.reward} Coins</div>
              </div>
              <span class="sdk-badge">${t.completed ? 'DONE' : 'ACTIVE'}</span>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="recipe-list">
          ${ACHIEVEMENTS.map((a) => {
            const unlocked = prog.achievements.includes(a.id);
            return `
              <div class="recipe-card ${unlocked ? 'ready' : ''}">
                <div style="font-weight:700;">${unlocked ? '★ ' : ''}${esc(a.title)}</div>
                <div class="recipe-ings">${esc(a.description)}</div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `);
    backdrop.querySelectorAll('[data-qtab]').forEach((el) => {
      el.addEventListener('click', () => { this.questTab = (el as HTMLElement).dataset.qtab as 'quests' | 'daily' | 'achievements'; this.actions.setScreen('quests'); });
    });
    backdrop.querySelectorAll('[data-claim]').forEach((el) => {
      el.addEventListener('click', () => this.actions.claimQuest((el as HTMLElement).dataset.claim!));
    });
    backdrop.querySelector('#btn-summon-boss')?.addEventListener('click', () => this.actions.summonBoss());
  }

  private renderSettingsModal(s: GameSettings): void {
    const backdrop = this.makeModal('Settings', `
      <div class="row">
        <div class="col">
          <label class="field-label">Graphics Quality</label>
          <select id="set-quality">
            <option value="auto" ${s.quality === 'auto' ? 'selected' : ''}>Auto (Adaptive)</option>
            <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low (Battery/Mobile)</option>
            <option value="medium" ${s.quality === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High</option>
          </select>
        </div>
        <div class="col">
          <label class="field-label">Controls Mode</label>
          <select id="set-controls">
            <option value="auto" ${s.controlScheme === 'auto' ? 'selected' : ''}>Auto Detect</option>
            <option value="desktop" ${s.controlScheme === 'desktop' ? 'selected' : ''}>Desktop</option>
            <option value="mobile" ${s.controlScheme === 'mobile' ? 'selected' : ''}>Mobile Touch</option>
          </select>
        </div>
      </div>
      <div class="row">
        <div class="col"><label class="field-label">Render Distance (${s.renderDistance} chunks)</label><input id="set-dist" type="range" min="2" max="7" value="${s.renderDistance}" /></div>
        <div class="col"><label class="field-label">FOV (${s.fov}°)</label><input id="set-fov" type="range" min="55" max="95" value="${s.fov}" /></div>
      </div>
      <div class="row">
        <div class="col"><label class="field-label">Mouse Sensitivity (${s.mouseSensitivity.toFixed(1)})</label><input id="set-msens" type="range" min="0.2" max="3" step="0.1" value="${s.mouseSensitivity}" /></div>
        <div class="col"><label class="field-label">Touch Sensitivity (${s.touchSensitivity.toFixed(1)})</label><input id="set-tsens" type="range" min="0.2" max="3" step="0.1" value="${s.touchSensitivity}" /></div>
      </div>
      <div class="row">
        <div class="col"><label class="field-label">Master Volume</label><input id="set-vol" type="range" min="0" max="1" step="0.05" value="${s.masterVolume}" /></div>
        <div class="col"><label class="field-label">SFX Volume</label><input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}" /></div>
        <div class="col"><label class="field-label">Music Volume</label><input id="set-music" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}" /></div>
      </div>
      <div class="row" style="flex-wrap:wrap;gap:14px;">
        <label><input id="set-mute" type="checkbox" ${s.muted ? 'checked' : ''} /> Mute All</label>
        <label><input id="set-shadows" type="checkbox" ${s.shadowsEnabled ? 'checked' : ''} /> Shadows</label>
        <label><input id="set-ao" type="checkbox" ${s.aoEnabled ? 'checked' : ''} /> Ambient Occlusion</label>
        <label><input id="set-part" type="checkbox" ${s.particlesEnabled ? 'checked' : ''} /> Particles</label>
        <label><input id="set-fps" type="checkbox" ${s.showFps ? 'checked' : ''} /> Show FPS</label>
        <label><input id="set-coords" type="checkbox" ${s.showCoordinates ? 'checked' : ''} /> Show Coords</label>
        <label><input id="set-autojump" type="checkbox" ${s.autoJump ? 'checked' : ''} /> Auto Jump</label>
        <label><input id="set-invert" type="checkbox" ${s.invertY ? 'checked' : ''} /> Invert Y</label>
      </div>
      <button id="btn-set-done" class="btn btn-primary">Apply Settings</button>
    `);

    backdrop.querySelector('#btn-set-done')?.addEventListener('click', () => {
      this.actions.updateSettings({
        quality: (backdrop.querySelector('#set-quality') as HTMLSelectElement).value as GameSettings['quality'],
        controlScheme: (backdrop.querySelector('#set-controls') as HTMLSelectElement).value as GameSettings['controlScheme'],
        renderDistance: Number((backdrop.querySelector('#set-dist') as HTMLInputElement).value),
        fov: Number((backdrop.querySelector('#set-fov') as HTMLInputElement).value),
        mouseSensitivity: Number((backdrop.querySelector('#set-msens') as HTMLInputElement).value),
        touchSensitivity: Number((backdrop.querySelector('#set-tsens') as HTMLInputElement).value),
        masterVolume: Number((backdrop.querySelector('#set-vol') as HTMLInputElement).value),
        sfxVolume: Number((backdrop.querySelector('#set-sfx') as HTMLInputElement).value),
        musicVolume: Number((backdrop.querySelector('#set-music') as HTMLInputElement).value),
        muted: (backdrop.querySelector('#set-mute') as HTMLInputElement).checked,
        shadowsEnabled: (backdrop.querySelector('#set-shadows') as HTMLInputElement).checked,
        aoEnabled: (backdrop.querySelector('#set-ao') as HTMLInputElement).checked,
        particlesEnabled: (backdrop.querySelector('#set-part') as HTMLInputElement).checked,
        showFps: (backdrop.querySelector('#set-fps') as HTMLInputElement).checked,
        showCoordinates: (backdrop.querySelector('#set-coords') as HTMLInputElement).checked,
        autoJump: (backdrop.querySelector('#set-autojump') as HTMLInputElement).checked,
        invertY: (backdrop.querySelector('#set-invert') as HTMLInputElement).checked,
      });
      this.toast('Settings saved.');
      this.actions.resumeGame();
    });
  }

  private renderMultiplayerModal(mpState: ConnectionState, mpRoom: string, _settings: GameSettings): void {
    const backdrop = this.makeModal('Multiplayer Rooms (Authoritative WebSocket)', `
      <div class="world-item">
        <div class="world-item-meta">
          <div class="world-item-name">Status: ${mpState.toUpperCase()}</div>
          <div class="world-item-sub">${esc(this.mpStatusText)}</div>
        </div>
        ${mpState === 'connected' ? `<button id="mp-disc" class="btn btn-danger btn-sm">Leave Room</button>` : ''}
      </div>
      <p class="muted" style="margin:0;">No fake bots! Run <code>npm run server</code> inside <code>/server</code> (or enter any wss:// server running the VSMART WORLD server) to play with real friends.</p>
      <div class="row">
        <div class="col">
          <label class="field-label">WebSocket Server URL</label>
          <input id="mp-url" type="text" value="ws://localhost:8787" />
        </div>
        <div class="col" style="flex:0 0 150px;">
          <label class="field-label">Room Code</label>
          <input id="mp-room" type="text" value="${esc(mpRoom || 'PUBLIC')}" maxlength="12" />
        </div>
      </div>
      <div class="row">
        <button id="mp-connect" class="btn btn-primary">Join / Create Room</button>
        <button id="mp-wave" class="btn btn-sm" ${mpState === 'connected' ? '' : 'disabled'}>Wave</button>
        <button id="mp-cheer" class="btn btn-sm" ${mpState === 'connected' ? '' : 'disabled'}>Cheer</button>
      </div>
      ${mpState === 'connected' ? `
        <div class="row">
          <input id="mp-chat-in" type="text" placeholder="Type chat message…" maxlength="160" />
          <button id="mp-chat-send" class="btn btn-amber">Send</button>
        </div>
      ` : ''}
    `, true);

    backdrop.querySelector('#mp-connect')?.addEventListener('click', () => {
      const url = (backdrop.querySelector('#mp-url') as HTMLInputElement).value.trim();
      const room = (backdrop.querySelector('#mp-room') as HTMLInputElement).value.trim();
      this.actions.connectMP(url, room);
    });
    backdrop.querySelector('#mp-disc')?.addEventListener('click', () => this.actions.disconnectMP());
    backdrop.querySelector('#mp-wave')?.addEventListener('click', () => this.actions.sendEmote('wave'));
    backdrop.querySelector('#mp-cheer')?.addEventListener('click', () => this.actions.sendEmote('cheer'));
    backdrop.querySelector('#mp-chat-send')?.addEventListener('click', () => {
      const inp = backdrop.querySelector('#mp-chat-in') as HTMLInputElement;
      if (inp.value.trim()) {
        this.actions.sendChat(inp.value);
        inp.value = '';
      }
    });
  }

  private renderProfileModal(profile: ProfileData, _settings: GameSettings): void {
    const backdrop = this.makeModal(`Explorer Profile · ${profile.totalCoins} Coins`, `
      <div class="row">
        <div class="col">
          <label class="field-label">Display Name</label>
          <input id="prof-name" type="text" maxlength="20" value="${esc(profile.playerName)}" />
        </div>
        <button id="prof-save-name" class="btn btn-primary" style="margin-top:20px;">Save</button>
      </div>
      <span class="muted">Avatar Skins (Cosmetic Unlockables)</span>
      <div class="skin-grid">
        ${AVATAR_SKINS.map((sk) => {
          const unlocked = profile.unlockedSkins.includes(sk.id);
          const active = profile.skinId === sk.id;
          return `
            <div class="skin-card ${active ? 'active' : ''}">
              <div class="skin-swatch" style="background:linear-gradient(135deg,${sk.shirt} 50%,${sk.accent} 50%)"></div>
              <div style="font-weight:700;font-size:0.84rem;">${esc(sk.name)}</div>
              <button class="btn btn-sm ${active ? 'btn-amber' : unlocked ? 'btn-primary' : ''}" data-skin="${sk.id}">
                ${active ? 'Equipped' : unlocked ? 'Equip' : `Unlock ${sk.cost}c`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="muted">Playtime: ${Math.floor(profile.totalPlayTimeSeconds / 60)} min · Achievements Unlocked: ${profile.totalAchievements.length}/${ACHIEVEMENTS.length}</div>
    `);
    backdrop.querySelector('#prof-save-name')?.addEventListener('click', () => {
      const nm = (backdrop.querySelector('#prof-name') as HTMLInputElement).value.trim();
      if (nm) this.actions.renamePlayer(nm);
    });
    backdrop.querySelectorAll('[data-skin]').forEach((el) => {
      el.addEventListener('click', () => this.actions.selectOrBuySkin((el as HTMLElement).dataset.skin!));
    });
  }

  private renderPause(worldName: string, sdkEnv: string, adsEnabled: boolean): void {
    const backdrop = this.makeModal(`Paused — ${worldName}`, `
      <div class="col" style="gap:9px;">
        <button id="p-resume" class="btn btn-primary btn-block">Resume Game</button>
        <button id="p-save" class="btn btn-block">Save World Now</button>
        <div class="menu-grid-2">
          <button id="p-settings" class="btn">Settings</button>
          <button id="p-mp" class="btn">Multiplayer</button>
        </div>
        <button id="p-respawn" class="btn btn-block">Teleport to Spawn</button>
        ${adsEnabled && sdkEnv !== 'standalone' ? `<button id="p-reward" class="btn btn-amber btn-block">Watch Ad: Full Heal + 50 Coins</button>` : ''}
        <button id="p-menu" class="btn btn-danger btn-block">Save &amp; Return to Menu</button>
      </div>
    `, true);
    backdrop.querySelector('#p-resume')?.addEventListener('click', () => this.actions.resumeGame());
    backdrop.querySelector('#p-save')?.addEventListener('click', () => this.actions.saveNow());
    backdrop.querySelector('#p-settings')?.addEventListener('click', () => this.actions.setScreen('settings'));
    backdrop.querySelector('#p-mp')?.addEventListener('click', () => this.actions.setScreen('multiplayer'));
    backdrop.querySelector('#p-respawn')?.addEventListener('click', () => { this.actions.respawn(true); this.actions.resumeGame(); });
    backdrop.querySelector('#p-reward')?.addEventListener('click', () => this.actions.watchRewardedHeal());
    backdrop.querySelector('#p-menu')?.addEventListener('click', () => this.actions.exitToMenu());
  }

  private renderDeathModal(sdkEnv: string, adsEnabled: boolean): void {
    const backdrop = this.makeModal('You Were Defeated!', `
      <p class="muted" style="margin:0;text-align:center;">Your adventure isn't over yet. Respawn at your home outpost and keep exploring!</p>
      <div class="col" style="gap:10px;">
        <button id="d-respawn" class="btn btn-primary btn-block">Respawn at Outpost</button>
        ${adsEnabled && sdkEnv !== 'standalone' ? `<button id="d-revive-ad" class="btn btn-amber btn-block">Watch Ad: Revive &amp; Keep Gear</button>` : ''}
        <button id="d-menu" class="btn btn-danger btn-block">Return to Menu</button>
      </div>
    `, true);
    backdrop.querySelector('#d-respawn')?.addEventListener('click', () => this.actions.respawn(false));
    backdrop.querySelector('#d-revive-ad')?.addEventListener('click', () => this.actions.watchRewardedHeal());
    backdrop.querySelector('#d-menu')?.addEventListener('click', () => this.actions.exitToMenu());
  }

  private makeModal(title: string, bodyHtml: string, narrow = false): HTMLElement {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card ${narrow ? 'narrow' : ''}">
        <div class="modal-header">
          <h2 class="modal-title">${esc(title)}</h2>
          <button class="btn btn-sm" data-close-modal="1">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    `;
    this.root.appendChild(backdrop);
    backdrop.querySelector('[data-close-modal]')?.addEventListener('click', () => {
      if (this.screen === 'settings' || this.screen === 'multiplayer' || this.screen === 'profile') {
        this.actions.resumeGame();
      } else {
        this.actions.resumeGame();
      }
    });
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop && this.screen !== 'death') this.actions.resumeGame();
    });
    return backdrop;
  }
}

function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
