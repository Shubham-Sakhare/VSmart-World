import * as THREE from 'three';
import { CHUNK_HEIGHT, CHUNK_SIZE, SEA_LEVEL } from '../core/types';
import type { BiomeId, Vec3 } from '../core/types';
import { BlockId, isLiquidBlock, isSolidBlock } from './BlockRegistry';
import { Chunk, chunkKey, worldToChunk, worldToLocal } from './Chunk';
import { buildChunkMesh } from './ChunkMesher';
import { TerrainGenerator } from './TerrainGenerator';
import type { StructureMarker } from './TerrainGenerator';

export interface RaycastHit {
  blockPos: Vec3; // hit block coordinate
  placePos: Vec3; // adjacent air position for placing
  normal: Vec3;
  blockId: number;
  distance: number;
}

interface ChunkVisuals {
  group: THREE.Group;
  opaque?: THREE.Mesh;
  water?: THREE.Mesh;
  cutout?: THREE.Mesh;
}

export class WorldManager {
  readonly scene: THREE.Scene;
  readonly seed: number;
  readonly generator: TerrainGenerator;
  readonly opaqueMat: THREE.MeshLambertMaterial;
  readonly cutoutMat: THREE.MeshLambertMaterial;
  readonly waterMat: THREE.MeshLambertMaterial;

  private chunks = new Map<string, Chunk>();
  private visuals = new Map<string, ChunkVisuals>();
  private persistedEdits = new Map<string, Array<[number, number]>>();
  private structures = new Map<string, StructureMarker>();
  private rootGroup = new THREE.Group();
  private aoEnabled = true;
  private shadowsEnabled = true;

  /** Callback fired when a procedural chest is discovered inside a new chunk */
  onStructureGenerated?: (marker: StructureMarker) => void;

  constructor(scene: THREE.Scene, seed: number, atlasTexture: THREE.Texture) {
    this.scene = scene;
    this.seed = seed | 0;
    this.generator = new TerrainGenerator(this.seed);

    this.opaqueMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true,
    });
    this.cutoutMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });
    this.waterMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.rootGroup.name = 'voxel_world';
    this.scene.add(this.rootGroup);
  }

  setAO(enabled: boolean): void {
    if (this.aoEnabled === enabled) return;
    this.aoEnabled = enabled;
    for (const chunk of this.chunks.values()) chunk.dirty = true;
  }

  setShadows(enabled: boolean): void {
    if (this.shadowsEnabled === enabled) return;
    this.shadowsEnabled = enabled;
    for (const v of this.visuals.values()) {
      if (v.opaque) {
        v.opaque.castShadow = enabled;
        v.opaque.receiveShadow = enabled;
      }
      if (v.cutout) {
        v.cutout.castShadow = enabled;
        v.cutout.receiveShadow = enabled;
      }
    }
  }

  loadSavedEdits(edits: Record<string, Array<[number, number]>>): void {
    this.persistedEdits.clear();
    for (const [k, list] of Object.entries(edits)) {
      if (Array.isArray(list) && list.length > 0) {
        this.persistedEdits.set(k, list);
      }
    }
  }

  exportAllEdits(): Record<string, Array<[number, number]>> {
    // Sync currently loaded chunks first
    for (const [k, chunk] of this.chunks.entries()) {
      if (chunk.edits.size > 0) {
        this.persistedEdits.set(k, chunk.exportEdits());
      }
    }
    const out: Record<string, Array<[number, number]>> = {};
    for (const [k, list] of this.persistedEdits.entries()) {
      out[k] = list;
    }
    return out;
  }

  getSpawnPoint(): Vec3 {
    return this.generator.getSpawnPoint();
  }

  getStructures(): StructureMarker[] {
    return Array.from(this.structures.values());
  }

  getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  getChunk(cx: number, cz: number): Chunk | undefined {
    return this.chunks.get(chunkKey(cx, cz));
  }

  ensureChunk(cx: number, cz: number): Chunk {
    const k = chunkKey(cx, cz);
    let chunk = this.chunks.get(k);
    if (!chunk) {
      chunk = new Chunk(cx, cz);
      const markers = this.generator.generateChunk(chunk);
      const saved = this.persistedEdits.get(k);
      if (saved) chunk.applyEdits(saved);
      this.chunks.set(k, chunk);
      for (const m of markers) {
        if (!this.structures.has(m.id)) {
          this.structures.set(m.id, m);
          this.onStructureGenerated?.(m);
        }
      }
      // Mark neighbors dirty so border faces cull accurately
      const n1 = this.chunks.get(chunkKey(cx + 1, cz));
      const n2 = this.chunks.get(chunkKey(cx - 1, cz));
      const n3 = this.chunks.get(chunkKey(cx, cz + 1));
      const n4 = this.chunks.get(chunkKey(cx, cz - 1));
      if (n1) n1.dirty = true;
      if (n2) n2.dirty = true;
      if (n3) n3.dirty = true;
      if (n4) n4.dirty = true;
    }
    return chunk;
  }

  /**
   * Synchronously prepares initial spawn radius so player never spawns in void.
   */
  preloadAround(x: number, z: number, radius = 2): void {
    const pcx = worldToChunk(Math.floor(x));
    const pcz = worldToChunk(Math.floor(z));
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        this.ensureChunk(pcx + dx, pcz + dz);
      }
    }
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = this.getChunk(pcx + dx, pcz + dz);
        if (c && c.dirty) this.rebuildChunkMesh(c);
      }
    }
  }

  /**
   * Budgeted per-frame chunk streaming (loads closest chunks first, unloads far chunks).
   */
  updateStreaming(playerX: number, playerZ: number, renderDistance: number, maxBuildPerFrame = 2): void {
    const pcx = worldToChunk(Math.floor(playerX));
    const pcz = worldToChunk(Math.floor(playerZ));

    // Unload distant chunks (keep hysteresis +1 to avoid thrashing)
    const unloadDist = renderDistance + 1;
    for (const [k, chunk] of this.chunks.entries()) {
      if (Math.abs(chunk.cx - pcx) > unloadDist || Math.abs(chunk.cz - pcz) > unloadDist) {
        if (chunk.edits.size > 0) {
          this.persistedEdits.set(k, chunk.exportEdits());
        }
        this.disposeChunkVisuals(k);
        this.chunks.delete(k);
      }
    }

    // Queue missing chunks sorted by distance
    const missing: Array<{ cx: number; cz: number; dist: number }> = [];
    for (let dz = -renderDistance; dz <= renderDistance; dz++) {
      for (let dx = -renderDistance; dx <= renderDistance; dx++) {
        const d2 = dx * dx + dz * dz;
        if (d2 > (renderDistance + 0.5) * (renderDistance + 0.5)) continue;
        const cx = pcx + dx;
        const cz = pcz + dz;
        if (!this.chunks.has(chunkKey(cx, cz))) {
          missing.push({ cx, cz, dist: d2 });
        }
      }
    }
    missing.sort((a, b) => a.dist - b.dist);

    let generated = 0;
    for (const item of missing) {
      if (generated >= maxBuildPerFrame) break;
      this.ensureChunk(item.cx, item.cz);
      generated++;
    }

    // Rebuild dirty meshes prioritizing closest chunks
    const dirtyChunks: Array<{ chunk: Chunk; dist: number }> = [];
    for (const chunk of this.chunks.values()) {
      if (!chunk.dirty) continue;
      const d2 = (chunk.cx - pcx) ** 2 + (chunk.cz - pcz) ** 2;
      dirtyChunks.push({ chunk, dist: d2 });
    }
    dirtyChunks.sort((a, b) => a.dist - b.dist);

    let built = 0;
    for (const { chunk } of dirtyChunks) {
      if (built >= maxBuildPerFrame + 1) break;
      this.rebuildChunkMesh(chunk);
      built++;
    }
  }

  private rebuildChunkMesh(chunk: Chunk): void {
    const meshed = buildChunkMesh(chunk, (wx, y, wz) => this.getBlock(wx, y, wz), this.aoEnabled);
    this.disposeChunkVisuals(chunk.key);

    const group = new THREE.Group();
    group.position.set(chunk.cx * CHUNK_SIZE, 0, chunk.cz * CHUNK_SIZE);
    const vis: ChunkVisuals = { group };

    if (meshed.opaque) {
      const m = new THREE.Mesh(meshed.opaque, this.opaqueMat);
      m.castShadow = this.shadowsEnabled;
      m.receiveShadow = this.shadowsEnabled;
      group.add(m);
      vis.opaque = m;
    }
    if (meshed.cutout) {
      const m = new THREE.Mesh(meshed.cutout, this.cutoutMat);
      m.castShadow = this.shadowsEnabled;
      m.receiveShadow = this.shadowsEnabled;
      group.add(m);
      vis.cutout = m;
    }
    if (meshed.water) {
      const m = new THREE.Mesh(meshed.water, this.waterMat);
      m.renderOrder = 2;
      group.add(m);
      vis.water = m;
    }

    this.rootGroup.add(group);
    this.visuals.set(chunk.key, vis);
    chunk.dirty = false;
  }

  private disposeChunkVisuals(key: string): void {
    const vis = this.visuals.get(key);
    if (!vis) return;
    vis.opaque?.geometry.dispose();
    vis.cutout?.geometry.dispose();
    vis.water?.geometry.dispose();
    this.rootGroup.remove(vis.group);
    this.visuals.delete(key);
  }

  getBlock = (wx: number, y: number, wz: number): number => {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= CHUNK_HEIGHT) return BlockId.AIR;
    const ix = Math.floor(wx);
    const iz = Math.floor(wz);
    const cx = worldToChunk(ix);
    const cz = worldToChunk(iz);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return BlockId.AIR;
    return chunk.getBlock(worldToLocal(ix), iy, worldToLocal(iz));
  };

  setBlock(wx: number, y: number, wz: number, blockId: number, recordEdit = true): boolean {
    const ix = Math.floor(wx);
    const iy = Math.floor(y);
    const iz = Math.floor(wz);
    if (iy < 1 || iy >= CHUNK_HEIGHT - 1) return false; // protect bedrock floor & ceiling

    const cx = worldToChunk(ix);
    const cz = worldToChunk(iz);
    const chunk = this.ensureChunk(cx, cz);
    const lx = worldToLocal(ix);
    const lz = worldToLocal(iz);
    const prev = chunk.getBlock(lx, iy, lz);
    if (prev === blockId) return false;

    chunk.setBlock(lx, iy, lz, blockId, recordEdit);
    if (recordEdit) {
      this.persistedEdits.set(chunk.key, chunk.exportEdits());
    }

    // Mark adjacent chunks dirty if edit touches a border
    if (lx === 0) {
      const nb = this.getChunk(cx - 1, cz);
      if (nb) nb.dirty = true;
    } else if (lx === CHUNK_SIZE - 1) {
      const nb = this.getChunk(cx + 1, cz);
      if (nb) nb.dirty = true;
    }
    if (lz === 0) {
      const nb = this.getChunk(cx, cz - 1);
      if (nb) nb.dirty = true;
    } else if (lz === CHUNK_SIZE - 1) {
      const nb = this.getChunk(cx, cz + 1);
      if (nb) nb.dirty = true;
    }

    // Immediate local mesh rebuild for snappy block mining/placing feedback
    this.rebuildChunkMesh(chunk);
    return true;
  }

  getBiomeAt(wx: number, wz: number): BiomeId {
    const ix = Math.floor(wx);
    const iz = Math.floor(wz);
    const chunk = this.getChunk(worldToChunk(ix), worldToChunk(iz));
    if (chunk) return chunk.getBiome(worldToLocal(ix), worldToLocal(iz));
    return this.generator.sampleBiome(ix, iz).biome;
  }

  getSurfaceY(wx: number, wz: number): number {
    const ix = Math.floor(wx);
    const iz = Math.floor(wz);
    const chunk = this.getChunk(worldToChunk(ix), worldToChunk(iz));
    if (chunk) {
      const lx = worldToLocal(ix);
      const lz = worldToLocal(iz);
      for (let y = CHUNK_HEIGHT - 1; y >= 1; y--) {
        const b = chunk.getBlock(lx, y, lz);
        if (b !== BlockId.AIR && !isLiquidBlock(b)) return y;
      }
    }
    return this.generator.sampleHeight(ix, iz).height;
  }

  isWaterAt(x: number, y: number, z: number): boolean {
    return isLiquidBlock(this.getBlock(x, y, z));
  }

  isSolidAt(x: number, y: number, z: number): boolean {
    return isSolidBlock(this.getBlock(x, y, z));
  }

  /**
   * Fast exact voxel DDA raycast (Amanatides & Woo).
   */
  raycast(origin: Vec3, dir: Vec3, maxDist = 6.5): RaycastHit | null {
    const len = Math.hypot(dir.x, dir.y, dir.z);
    if (len < 1e-6) return null;
    const dx = dir.x / len;
    const dy = dir.y / len;
    const dz = dir.z / len;

    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dx >= 0 ? 1 : -1;
    const stepY = dy >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;

    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

    let tMaxX = dx >= 0 ? (x + 1 - origin.x) * tDeltaX : (origin.x - x) * tDeltaX;
    let tMaxY = dy >= 0 ? (y + 1 - origin.y) * tDeltaY : (origin.y - y) * tDeltaY;
    let tMaxZ = dz >= 0 ? (z + 1 - origin.z) * tDeltaZ : (origin.z - z) * tDeltaZ;

    let dist = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;

    for (let i = 0; i < 64; i++) {
      if (dist > maxDist) return null;
      const b = this.getBlock(x, y, z);
      if (b !== BlockId.AIR && b !== BlockId.WATER) {
        return {
          blockPos: { x, y, z },
          placePos: { x: x + nx, y: y + ny, z: z + nz },
          normal: { x: nx, y: ny, z: nz },
          blockId: b,
          distance: dist,
        };
      }
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX;
          dist = tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX; ny = 0; nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          y += stepY;
          dist = tMaxY;
          tMaxY += tDeltaY;
          nx = 0; ny = -stepY; nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      }
    }
    return null;
  }

  getSeaLevel(): number {
    return SEA_LEVEL;
  }

  dispose(): void {
    for (const key of Array.from(this.visuals.keys())) {
      this.disposeChunkVisuals(key);
    }
    this.chunks.clear();
    this.scene.remove(this.rootGroup);
    this.opaqueMat.dispose();
    this.cutoutMat.dispose();
    this.waterMat.dispose();
  }
}
