import type { BlueprintData } from '../core/types';
import { BlockId } from '../world/BlockRegistry';

function buildCottage(): BlueprintData {
  const blocks: BlueprintData['blocks'] = [];
  for (let z = 0; z < 5; z++) {
    for (let x = 0; x < 5; x++) {
      blocks.push({ dx: x, dy: 0, dz: z, blockId: BlockId.COBBLESTONE });
    }
  }
  for (let y = 1; y <= 3; y++) {
    for (let z = 0; z < 5; z++) {
      for (let x = 0; x < 5; x++) {
        const edge = x === 0 || x === 4 || z === 0 || z === 4;
        if (!edge) continue;
        if (x === 2 && z === 4 && y <= 2) {
          if (y === 1) blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.DOOR });
          continue;
        }
        const corner = (x === 0 || x === 4) && (z === 0 || z === 4);
        if (corner) blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.WOOD_LOG });
        else if (y === 2 && (x === 2 || z === 2)) blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.WINDOW });
        else blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.PLANKS });
      }
    }
  }
  for (let z = -1; z <= 5; z++) {
    for (let x = -1; x <= 5; x++) {
      const layer = (x >= 0 && x <= 4 && z >= 0 && z <= 4) ? 5 : 4;
      blocks.push({ dx: x + 1, dy: layer, dz: z + 1, blockId: BlockId.BRICKS });
    }
  }
  blocks.push({ dx: 2, dy: 1, dz: 1, blockId: BlockId.CRAFTING_TABLE });
  blocks.push({ dx: 3, dy: 1, dz: 1, blockId: BlockId.CHEST });
  blocks.push({ dx: 1, dy: 2, dz: 1, blockId: BlockId.TORCH });
  return {
    id: 'builtin_cottage',
    name: 'Timber Cottage',
    author: 'VSmart Studio',
    width: 7,
    height: 6,
    depth: 7,
    blocks,
    createdAt: 0,
    builtin: true,
  };
}

function buildWatchtower(): BlueprintData {
  const blocks: BlueprintData['blocks'] = [];
  for (let y = 0; y <= 9; y++) {
    for (let z = 0; z < 5; z++) {
      for (let x = 0; x < 5; x++) {
        const edge = x === 0 || x === 4 || z === 0 || z === 4;
        if (y === 0 || y === 4 || y === 8) {
          blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.COBBLESTONE });
        } else if (y === 9) {
          if (edge && (x + z) % 2 === 0) blocks.push({ dx: x, dy: y, dz: z, blockId: BlockId.CONCRETE_SLATE });
        } else if (edge) {
          if (x === 2 && z === 4 && y <= 2) continue;
          blocks.push({ dx: x, dy: y, dz: z, blockId: y === 6 && (x === 2 || z === 2) ? BlockId.WINDOW : BlockId.MOSS_STONE });
        }
      }
    }
  }
  for (let y = 1; y <= 8; y++) blocks.push({ dx: 2, dy: y, dz: 1, blockId: BlockId.LADDER });
  blocks.push({ dx: 0, dy: 10, dz: 0, blockId: BlockId.LAMP_ON });
  blocks.push({ dx: 4, dy: 10, dz: 4, blockId: BlockId.LAMP_ON });
  return {
    id: 'builtin_tower',
    name: 'Sky Watchtower',
    author: 'VSmart Studio',
    width: 5,
    height: 11,
    depth: 5,
    blocks,
    createdAt: 0,
    builtin: true,
  };
}

function buildBridge(): BlueprintData {
  const blocks: BlueprintData['blocks'] = [];
  for (let z = 0; z < 9; z++) {
    for (let x = 0; x < 3; x++) {
      blocks.push({ dx: x, dy: 0, dz: z, blockId: BlockId.PLANKS });
    }
    blocks.push({ dx: 0, dy: 1, dz: z, blockId: z % 4 === 0 ? BlockId.LAMP_ON : BlockId.FENCE });
    blocks.push({ dx: 2, dy: 1, dz: z, blockId: z % 4 === 0 ? BlockId.LAMP_ON : BlockId.FENCE });
  }
  return {
    id: 'builtin_bridge',
    name: 'Lantern Bridge',
    author: 'VSmart Studio',
    width: 3,
    height: 2,
    depth: 9,
    blocks,
    createdAt: 0,
    builtin: true,
  };
}

function buildCrystalShrine(): BlueprintData {
  const blocks: BlueprintData['blocks'] = [];
  for (let z = 0; z < 5; z++) {
    for (let x = 0; x < 5; x++) {
      blocks.push({ dx: x, dy: 0, dz: z, blockId: (x + z) % 2 === 0 ? BlockId.CONCRETE_WHITE : BlockId.CONCRETE_TEAL });
    }
  }
  const pillars = [[0, 0], [4, 0], [0, 4], [4, 4]];
  for (const [x, z] of pillars) {
    for (let y = 1; y <= 4; y++) blocks.push({ dx: x, dy: y, dz: z, blockId: y === 4 ? BlockId.DECOR_CARVED : BlockId.CONCRETE_WHITE });
    blocks.push({ dx: x, dy: 5, dz: z, blockId: BlockId.LAMP_ON });
  }
  blocks.push({ dx: 2, dy: 1, dz: 2, blockId: BlockId.CONCRETE_AMBER });
  blocks.push({ dx: 2, dy: 2, dz: 2, blockId: BlockId.CRYSTAL_BLOCK });
  return {
    id: 'builtin_shrine',
    name: 'Star Crystal Shrine',
    author: 'VSmart Studio',
    width: 5,
    height: 6,
    depth: 5,
    blocks,
    createdAt: 0,
    builtin: true,
  };
}

export const BUILTIN_BLUEPRINTS: BlueprintData[] = [
  buildCottage(),
  buildWatchtower(),
  buildBridge(),
  buildCrystalShrine(),
];
