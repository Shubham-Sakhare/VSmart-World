import { describe, expect, it } from 'vitest';
import { BlockId, BLOCK_LIST, getBlock } from '../src/world/BlockRegistry';
import { classifyBiome } from '../src/world/Biomes';
import { Chunk, localIndex } from '../src/world/Chunk';
import { TerrainGenerator } from '../src/world/TerrainGenerator';

describe('World Generation & Block System', () => {
  it('has unique IDs and keys across all registered blocks', () => {
    const ids = new Set<number>();
    const keys = new Set<string>();
    for (const b of BLOCK_LIST) {
      expect(ids.has(b.id)).toBe(false);
      expect(keys.has(b.key)).toBe(false);
      ids.add(b.id);
      keys.add(b.key);
    }
    expect(BLOCK_LIST.length).toBeGreaterThanOrEqual(45);
    expect(getBlock(BlockId.GRASS).name).toBe('Emerald Turf');
  });

  it('classifies biomes deterministically', () => {
    expect(classifyBiome(-0.4, 0, 0)).toBe('ocean');
    expect(classifyBiome(0.1, 0.5, -0.3)).toBe('desert');
    expect(classifyBiome(0.1, -0.5, 0)).toBe('snow');
    expect(classifyBiome(0.6, 0, 0)).toBe('mountains');
    expect(classifyBiome(0.05, 0, 0.3)).toBe('forest');
  });

  it('generates identical terrain for the same seed including starter outpost', () => {
    const g1 = new TerrainGenerator(77777);
    const g2 = new TerrainGenerator(77777);
    const c1 = new Chunk(0, 0);
    const c2 = new Chunk(0, 0);
    const m1 = g1.generateChunk(c1);
    const m2 = g2.generateChunk(c2);

    expect(m1.length).toBeGreaterThanOrEqual(1);
    expect(m1[0].kind).toBe('village');
    expect(m1[0].x).toBe(m2[0].x);
    expect(c1.blocks).toEqual(c2.blocks);
  });

  it('tracks and reapplies chunk edits cleanly', () => {
    const c = new Chunk(2, -3);
    c.setBlock(4, 20, 7, BlockId.BRICKS, true);
    c.setBlock(5, 21, 7, BlockId.LAMP_ON, true);
    const edits = c.exportEdits();
    expect(edits.length).toBe(2);

    const c2 = new Chunk(2, -3);
    c2.applyEdits(edits);
    expect(c2.blocks[localIndex(4, 20, 7)]).toBe(BlockId.BRICKS);
    expect(c2.blocks[localIndex(5, 21, 7)]).toBe(BlockId.LAMP_ON);
  });
});
