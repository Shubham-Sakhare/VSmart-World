import type { BlueprintData, Vec3 } from '../core/types';
import type { WorldManager } from '../world/WorldManager';

export interface UndoEntry {
  changes: Array<{ x: number; y: number; z: number; prev: number; next: number }>;
}

/**
 * Creative Mode building tools: selection, copy/paste, rotation, symmetry, undo/redo, blueprint stamping.
 */
export class CreativeTools {
  posA: Vec3 | null = null;
  posB: Vec3 | null = null;
  clipboard: BlueprintData | null = null;
  rotationSteps = 0; // 0, 1, 2, 3 (90 deg increments)
  symmetryX = false;
  symmetryZ = false;

  private undoStack: UndoEntry[] = [];
  private redoStack: UndoEntry[] = [];
  private maxHistory = 30;

  pushUndo(entry: UndoEntry): void {
    if (entry.changes.length === 0) return;
    this.undoStack.push(entry);
    if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(world: WorldManager): number {
    const entry = this.undoStack.pop();
    if (!entry) return 0;
    for (let i = entry.changes.length - 1; i >= 0; i--) {
      const c = entry.changes[i];
      world.setBlock(c.x, c.y, c.z, c.prev);
    }
    this.redoStack.push(entry);
    return entry.changes.length;
  }

  redo(world: WorldManager): number {
    const entry = this.redoStack.pop();
    if (!entry) return 0;
    for (const c of entry.changes) {
      world.setBlock(c.x, c.y, c.z, c.next);
    }
    this.undoStack.push(entry);
    return entry.changes.length;
  }

  rotate90(): number {
    this.rotationSteps = (this.rotationSteps + 1) % 4;
    return this.rotationSteps * 90;
  }

  copySelection(world: WorldManager, name = 'Custom Build', author = 'Builder'): BlueprintData | null {
    if (!this.posA || !this.posB) return null;
    const minX = Math.min(this.posA.x, this.posB.x);
    const maxX = Math.max(this.posA.x, this.posB.x);
    const minY = Math.min(this.posA.y, this.posB.y);
    const maxY = Math.max(this.posA.y, this.posB.y);
    const minZ = Math.min(this.posA.z, this.posB.z);
    const maxZ = Math.max(this.posA.z, this.posB.z);

    const width = maxX - minX + 1;
    const height = maxY - minY + 1;
    const depth = maxZ - minZ + 1;
    if (width * height * depth > 4096) return null; // safety cap

    const blocks: BlueprintData['blocks'] = [];
    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let x = minX; x <= maxX; x++) {
          const id = world.getBlock(x, y, z);
          if (id !== 0) blocks.push({ dx: x - minX, dy: y - minY, dz: z - minZ, blockId: id });
        }
      }
    }
    const bp: BlueprintData = {
      id: `bp_${Date.now()}`,
      name,
      author,
      width,
      height,
      depth,
      blocks,
      createdAt: Date.now(),
    };
    this.clipboard = bp;
    return bp;
  }

  placeBlueprint(world: WorldManager, bp: BlueprintData, origin: Vec3, rotationSteps = this.rotationSteps): number {
    const changes: UndoEntry['changes'] = [];
    const rot = ((rotationSteps % 4) + 4) % 4;
    for (const b of bp.blocks) {
      let rx = b.dx;
      let rz = b.dz;
      if (rot === 1) {
        rx = b.dz;
        rz = bp.width - 1 - b.dx;
      } else if (rot === 2) {
        rx = bp.width - 1 - b.dx;
        rz = bp.depth - 1 - b.dz;
      } else if (rot === 3) {
        rx = bp.depth - 1 - b.dz;
        rz = b.dx;
      }
      const wx = Math.floor(origin.x) + rx;
      const wy = Math.floor(origin.y) + b.dy;
      const wz = Math.floor(origin.z) + rz;
      const prev = world.getBlock(wx, wy, wz);
      if (prev !== b.blockId && world.setBlock(wx, wy, wz, b.blockId)) {
        changes.push({ x: wx, y: wy, z: wz, prev, next: b.blockId });
      }
    }
    this.pushUndo({ changes });
    return changes.length;
  }

  clearHistory(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}
