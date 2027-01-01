import { describe, expect, it } from 'vitest';
import { BUILTIN_BLUEPRINTS } from '../src/gameplay/Blueprints';
import { CreativeTools } from '../src/gameplay/CreativeTools';
import { BlockId } from '../src/world/BlockRegistry';
import type { WorldManager } from '../src/world/WorldManager';

function makeMockWorld() {
  const map = new Map<string, number>();
  return {
    getBlock: (x: number, y: number, z: number) => map.get(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`) ?? 0,
    setBlock: (x: number, y: number, z: number, id: number) => {
      map.set(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`, id);
      return true;
    },
    size: () => map.size,
  } as unknown as WorldManager & { size: () => number };
}

describe('Creative Tools & Blueprints', () => {
  it('provides valid built-in architectural blueprints', () => {
    expect(BUILTIN_BLUEPRINTS.length).toBeGreaterThanOrEqual(4);
    for (const bp of BUILTIN_BLUEPRINTS) {
      expect(bp.blocks.length).toBeGreaterThan(10);
      expect(bp.width).toBeGreaterThan(0);
      expect(bp.height).toBeGreaterThan(0);
      expect(bp.depth).toBeGreaterThan(0);
    }
  });

  it('stamps blueprints, rotates 90 degrees, and supports undo/redo', () => {
    const world = makeMockWorld();
    const tools = new CreativeTools();
    const bp = BUILTIN_BLUEPRINTS.find((b) => b.id === 'builtin_shrine')!;

    expect(tools.rotate90()).toBe(90);
    const placed = tools.placeBlueprint(world, bp, { x: 10, y: 25, z: 10 });
    expect(placed).toBe(bp.blocks.length);
    expect(tools.canUndo()).toBe(true);

    const undone = tools.undo(world);
    expect(undone).toBe(placed);
    expect(tools.canRedo()).toBe(true);

    const redone = tools.redo(world);
    expect(redone).toBe(placed);
  });

  it('copies a selected 3D region into a reusable blueprint', () => {
    const world = makeMockWorld();
    world.setBlock(0, 20, 0, BlockId.BRICKS);
    world.setBlock(1, 20, 0, BlockId.GLASS);
    const tools = new CreativeTools();
    tools.posA = { x: 0, y: 20, z: 0 };
    tools.posB = { x: 1, y: 21, z: 1 };

    const copied = tools.copySelection(world, 'Test Wall', 'QA');
    expect(copied).not.toBeNull();
    expect(copied?.blocks.length).toBe(2);
    expect(copied?.name).toBe('Test Wall');
  });
});
