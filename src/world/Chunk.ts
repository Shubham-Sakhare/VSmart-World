import { CHUNK_HEIGHT, CHUNK_SIZE } from '../core/types';
import type { BiomeId } from '../core/types';

export const CHUNK_VOLUME = CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE;

export function localIndex(lx: number, y: number, lz: number): number {
  return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function worldToChunk(v: number): number {
  return Math.floor(v / CHUNK_SIZE);
}

export function worldToLocal(v: number): number {
  return ((v % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
}

export class Chunk {
  readonly cx: number;
  readonly cz: number;
  readonly key: string;
  readonly blocks: Uint8Array;
  readonly biomes: BiomeId[];
  dirty = true;
  generated = false;
  /** Edits applied on top of deterministic generation for compact persistence */
  readonly edits = new Map<number, number>();

  constructor(cx: number, cz: number) {
    this.cx = cx;
    this.cz = cz;
    this.key = chunkKey(cx, cz);
    this.blocks = new Uint8Array(CHUNK_VOLUME);
    this.biomes = new Array<BiomeId>(CHUNK_SIZE * CHUNK_SIZE).fill('plains');
  }

  getBlock(lx: number, y: number, lz: number): number {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) return 0;
    return this.blocks[localIndex(lx, y, lz)];
  }

  setBlock(lx: number, y: number, lz: number, id: number, recordEdit = true): void {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) return;
    const idx = localIndex(lx, y, lz);
    this.blocks[idx] = id;
    if (recordEdit) {
      this.edits.set(idx, id);
    }
    this.dirty = true;
  }

  getBiome(lx: number, lz: number): BiomeId {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return 'plains';
    return this.biomes[lz * CHUNK_SIZE + lx];
  }

  setBiome(lx: number, lz: number, biome: BiomeId): void {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
    this.biomes[lz * CHUNK_SIZE + lx] = biome;
  }

  applyEdits(editList: Array<[number, number]>): void {
    for (const [idx, id] of editList) {
      if (idx >= 0 && idx < CHUNK_VOLUME) {
        this.blocks[idx] = id;
        this.edits.set(idx, id);
      }
    }
    this.dirty = true;
  }

  exportEdits(): Array<[number, number]> {
    return Array.from(this.edits.entries());
  }
}
