import { CHUNK_HEIGHT, CHUNK_SIZE, SEA_LEVEL } from '../core/types';
import type { BiomeId, Vec3 } from '../core/types';
import { hash2D, SeededNoise } from '../core/rng';
import { BlockId } from './BlockRegistry';
import { BIOMES, classifyBiome } from './Biomes';
import { Chunk } from './Chunk';

export interface StructureMarker {
  id: string;
  kind: 'village' | 'ruin' | 'shrine' | 'tower';
  x: number;
  y: number;
  z: number;
  chests: Vec3[];
}

export class TerrainGenerator {
  readonly seed: number;
  private noise: SeededNoise;

  constructor(seed: number) {
    this.seed = seed | 0;
    this.noise = new SeededNoise(this.seed);
  }

  sampleBiome(wx: number, wz: number): { biome: BiomeId; elevation: number; temperature: number; moisture: number } {
    // Keep spawn region gentle and inviting (plains/forest valley)
    const distFromOrigin = Math.hypot(wx, wz);
    const spawnBoost = Math.max(0, 1 - distFromOrigin / 42) * 0.28;

    const rawElev = this.noise.fbm2D(wx * 0.0068, wz * 0.0068, 4, 2.0, 0.5, 11);
    const elevation = rawElev + spawnBoost;
    const temperature = this.noise.fbm2D(wx * 0.0042, wz * 0.0042, 3, 2.0, 0.5, 73);
    const moisture = this.noise.fbm2D(wx * 0.0052, wz * 0.0052, 3, 2.0, 0.5, 137);
    const biome = distFromOrigin < 20 ? 'plains' : classifyBiome(elevation, temperature, moisture);
    return { biome, elevation, temperature, moisture };
  }

  sampleHeight(wx: number, wz: number): { height: number; biome: BiomeId } {
    const { biome, elevation } = this.sampleBiome(wx, wz);
    const detail = this.noise.fbm2D(wx * 0.032, wz * 0.032, 3, 2.1, 0.45, 29);
    const ridge = this.noise.ridged2D(wx * 0.016, wz * 0.016, 3, 51);
    const def = BIOMES[biome];

    let h = def.baseHeight + elevation * 12 + detail * def.heightAmp * 0.45;
    if (biome === 'mountains') {
      h += ridge * 13;
    } else if (biome === 'hills') {
      h += ridge * 5;
    }

    // Subtle river carving
    const riverVal = Math.abs(this.noise.noise2D(wx * 0.009, wz * 0.009, 211));
    const distFromOrigin = Math.hypot(wx, wz);
    if (riverVal < 0.045 && biome !== 'ocean' && distFromOrigin > 26) {
      const riverFactor = 1 - riverVal / 0.045;
      h = h * (1 - riverFactor * 0.72) + (SEA_LEVEL - 3) * (riverFactor * 0.72);
    }

    // Flatten cozy spawn village plaza around (0, 0)
    if (distFromOrigin < 16) {
      const flat = Math.max(0, 1 - Math.max(0, distFromOrigin - 10) / 6);
      h = h * (1 - flat) + 24 * flat;
    }

    const height = Math.max(4, Math.min(CHUNK_HEIGHT - 12, Math.round(h)));
    return { height, biome };
  }

  getSpawnPoint(): Vec3 {
    const { height } = this.sampleHeight(0, 0);
    return { x: 0.5, y: Math.max(SEA_LEVEL + 2, height + 1.1), z: 4.5 };
  }

  generateChunk(chunk: Chunk): StructureMarker[] {
    const markers: StructureMarker[] = [];
    const baseWx = chunk.cx * CHUNK_SIZE;
    const baseWz = chunk.cz * CHUNK_SIZE;
    const heights = new Int16Array(CHUNK_SIZE * CHUNK_SIZE);

    // 1. Base terrain column fill
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        const { height, biome } = this.sampleHeight(wx, wz);
        const def = BIOMES[biome];
        heights[lz * CHUNK_SIZE + lx] = height;
        chunk.setBiome(lx, lz, biome);

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          let block = BlockId.AIR;
          if (y === 0) {
            block = BlockId.BEDROCK;
          } else if (y <= height) {
            if (y === height) {
              if (biome === 'mountains' && y >= 43) block = BlockId.SNOW;
              else if (height < SEA_LEVEL - 1) block = hash2D(wx, wz, this.seed + 5) > 0.65 ? BlockId.GRAVEL : BlockId.SAND;
              else if (height === SEA_LEVEL - 1 || height === SEA_LEVEL) block = biome === 'snow' ? BlockId.SNOW : BlockId.SAND;
              else block = def.topBlock;
            } else if (y >= height - 3) {
              block = height < SEA_LEVEL ? BlockId.CLAY : def.subBlock;
            } else {
              block = BlockId.STONE;
            }

            // Underground caves (skip shallow surface and bedrock)
            if (y >= 3 && y <= height - 3) {
              const cave = this.noise.noise3D(wx * 0.068, y * 0.095, wz * 0.068, 307);
              const cave2 = this.noise.noise3D(wx * 0.09, y * 0.11, wz * 0.09, 349);
              if (cave > 0.42 && Math.abs(cave2) < 0.55) {
                block = BlockId.AIR;
              }
            }

            // Ore veins inside stone
            if (block === BlockId.STONE) {
              block = this.pickOre(wx, y, wz);
            }
          } else if (y <= SEA_LEVEL) {
            block = biome === 'snow' && y === SEA_LEVEL ? BlockId.ICE : BlockId.WATER;
          }

          chunk.setBlock(lx, y, lz, block, false);
        }
      }
    }

    // 2. Natural flora & trees (kept safely inside chunk margin so no abrupt cut-offs)
    for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
      for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        if (Math.hypot(wx, wz) < 16) continue; // keep village plaza clean

        const h = heights[lz * CHUNK_SIZE + lx];
        const biome = chunk.getBiome(lx, lz);
        const top = chunk.getBlock(lx, h, lz);
        if (h <= SEA_LEVEL) continue;
        if (top === BlockId.AIR || top === BlockId.WATER) continue;

        const r = hash2D(wx, wz, this.seed + 701);
        const def = BIOMES[biome];

        if (r < def.treeDensity && h < CHUNK_HEIGHT - 12) {
          if (biome === 'desert' && top === BlockId.SAND) {
            this.placeCactus(chunk, lx, h + 1, lz, wx, wz);
          } else if (biome === 'snow' || biome === 'mountains') {
            this.placePineTree(chunk, lx, h + 1, lz, wx, wz);
          } else if (top === BlockId.GRASS) {
            this.placeCedarTree(chunk, lx, h + 1, lz, wx, wz);
          }
        } else if (r < def.treeDensity + def.floraDensity && h + 1 < CHUNK_HEIGHT) {
          if (top === BlockId.GRASS) {
            const rf = hash2D(wx, wz, this.seed + 823);
            if (rf < 0.14) chunk.setBlock(lx, h + 1, lz, BlockId.FLOWER_GOLD, false);
            else if (rf < 0.28) chunk.setBlock(lx, h + 1, lz, BlockId.FLOWER_TEAL, false);
            else if (rf < 0.36) chunk.setBlock(lx, h + 1, lz, BlockId.BUSH_BERRY, false);
            else chunk.setBlock(lx, h + 1, lz, BlockId.TALL_GRASS, false);
          }
        }
      }
    }

    // 3. Spawn Explorer Outpost (origin chunk 0,0)
    if (chunk.cx === 0 && chunk.cz === 0) {
      const village = this.placeStarterOutpost(chunk, 3, 24, 3);
      markers.push(village);
    }

    // 4. Procedural ancient crystal ruins, desert shrines, and watchtowers
    const structHash = hash2D(chunk.cx, chunk.cz, this.seed + 991);
    const chunkDist = Math.hypot(chunk.cx, chunk.cz);
    if (chunkDist >= 2.2 && structHash > 0.94) {
      const cxMid = 8;
      const czMid = 8;
      const h = heights[czMid * CHUNK_SIZE + cxMid];
      const biome = chunk.getBiome(cxMid, czMid);
      if (h > SEA_LEVEL + 1 && h < CHUNK_HEIGHT - 14) {
        if (biome === 'desert') {
          markers.push(this.placeDesertShrine(chunk, cxMid, h, czMid));
        } else if (biome === 'hills' || biome === 'mountains') {
          markers.push(this.placeWatchtower(chunk, cxMid, h, czMid));
        } else {
          markers.push(this.placeAncientRuin(chunk, cxMid, h, czMid));
        }
      }
    }

    chunk.generated = true;
    chunk.dirty = true;
    return markers;
  }

  private pickOre(wx: number, y: number, wz: number): number {
    const r = this.noise.noise3D(wx * 0.24, y * 0.24, wz * 0.24, 509);
    const r2 = this.noise.noise3D(wx * 0.28, y * 0.28, wz * 0.28, 617);
    if (y <= 8 && r > 0.63 && r2 > 0.2) return BlockId.ORE_CRYSTAL;
    if (y <= 12 && r < -0.62 && r2 > 0.15) return BlockId.ORE_DIAMOND;
    if (y <= 18 && r > 0.59 && r2 < -0.15) return BlockId.ORE_GOLD;
    if (y <= 26 && r < -0.54 && r2 < 0.1) return BlockId.ORE_IRON;
    if (y <= 32 && r > 0.56) return BlockId.ORE_COPPER;
    if (y <= 40 && r2 > 0.62) return BlockId.ORE_COAL;
    return BlockId.STONE;
  }

  private placeCedarTree(chunk: Chunk, lx: number, y: number, lz: number, wx: number, wz: number): void {
    const trunkH = 4 + Math.floor(hash2D(wx, wz, this.seed + 41) * 3);
    for (let i = 0; i < trunkH; i++) {
      chunk.setBlock(lx, y + i, lz, BlockId.WOOD_LOG, false);
    }
    const top = y + trunkH;
    for (let dy = -2; dy <= 1; dy++) {
      const radius = dy === 1 ? 1 : 2;
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) === radius && Math.abs(dz) === radius && dy >= 0) continue;
          const bx = lx + dx;
          const by = top + dy;
          const bz = lz + dz;
          if (bx < 0 || bx >= CHUNK_SIZE || bz < 0 || bz >= CHUNK_SIZE || by >= CHUNK_HEIGHT) continue;
          if (chunk.getBlock(bx, by, bz) === BlockId.AIR) {
            chunk.setBlock(bx, by, bz, BlockId.LEAVES, false);
          }
        }
      }
    }
  }

  private placePineTree(chunk: Chunk, lx: number, y: number, lz: number, wx: number, wz: number): void {
    const trunkH = 5 + Math.floor(hash2D(wx, wz, this.seed + 61) * 3);
    for (let i = 0; i < trunkH; i++) {
      chunk.setBlock(lx, y + i, lz, BlockId.PINE_LOG, false);
    }
    for (let dy = 0; dy <= 4; dy++) {
      const radius = dy === 4 ? 0 : dy >= 2 ? 1 : 2;
      const by = y + trunkH - 2 + dy;
      if (by >= CHUNK_HEIGHT) continue;
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (radius >= 2 && Math.abs(dx) === radius && Math.abs(dz) === radius) continue;
          const bx = lx + dx;
          const bz = lz + dz;
          if (bx < 0 || bx >= CHUNK_SIZE || bz < 0 || bz >= CHUNK_SIZE) continue;
          if (chunk.getBlock(bx, by, bz) === BlockId.AIR) {
            chunk.setBlock(bx, by, bz, BlockId.PINE_LEAVES, false);
          }
        }
      }
    }
  }

  private placeCactus(chunk: Chunk, lx: number, y: number, lz: number, wx: number, wz: number): void {
    const h = 2 + Math.floor(hash2D(wx, wz, this.seed + 83) * 3);
    for (let i = 0; i < h; i++) {
      if (y + i < CHUNK_HEIGHT) chunk.setBlock(lx, y + i, lz, BlockId.CACTUS, false);
    }
  }

  private placeStarterOutpost(chunk: Chunk, ox: number, baseY: number, oz: number): StructureMarker {
    // Cozy Explorer Cottage (7x7 footprint inside chunk 0,0)
    const w = 7;
    const d = 7;
    const h = 4;

    // Stone plaza & floor
    for (let z = ox - 2; z <= oz + d + 2; z++) {
      for (let x = ox - 2; x <= ox + w + 2; x++) {
        if (x < 0 || x >= CHUNK_SIZE || z < 0 || z >= CHUNK_SIZE) continue;
        chunk.setBlock(x, baseY, z, (x + z) % 2 === 0 ? BlockId.COBBLESTONE : BlockId.TILES, false);
        for (let y = baseY + 1; y <= baseY + 6; y++) chunk.setBlock(x, y, z, BlockId.AIR, false);
      }
    }

    // Walls
    for (let y = 1; y <= h; y++) {
      for (let dz = 0; dz < d; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const isEdge = dx === 0 || dx === w - 1 || dz === 0 || dz === d - 1;
          const isCorner = (dx === 0 || dx === w - 1) && (dz === 0 || dz === d - 1);
          if (!isEdge) continue;
          const x = ox + dx;
          const z = oz + dz;
          if (y === 1) {
            chunk.setBlock(x, baseY + y, z, BlockId.COBBLESTONE, false);
          } else if (isCorner) {
            chunk.setBlock(x, baseY + y, z, BlockId.WOOD_LOG, false);
          } else if (y === 2 && (dx === 3 || dz === 3)) {
            chunk.setBlock(x, baseY + y, z, BlockId.WINDOW, false);
          } else {
            chunk.setBlock(x, baseY + y, z, BlockId.PLANKS, false);
          }
        }
      }
    }

    // Front doorway facing south (towards spawn 0,4.5)
    chunk.setBlock(ox + 3, baseY + 1, oz + d - 1, BlockId.DOOR, false);
    chunk.setBlock(ox + 3, baseY + 2, oz + d - 1, BlockId.AIR, false);

    // Pitched amber-trimmed roof
    for (let step = 0; step < 3; step++) {
      for (let dz = step - 1; dz <= d - step; dz++) {
        for (let dx = step - 1; dx <= w - step; dx++) {
          const x = ox + dx;
          const z = oz + dz;
          if (x < 0 || x >= CHUNK_SIZE || z < 0 || z >= CHUNK_SIZE) continue;
          if (step === 0 || dx === step - 1 || dx === w - step || dz === step - 1 || dz === d - step || step === 2) {
            chunk.setBlock(x, baseY + h + 1 + step, z, step === 2 ? BlockId.CONCRETE_TEAL : BlockId.BRICKS, false);
          }
        }
      }
    }

    // Interior essentials: Crafting Table, Furnace, Chest, Cot, Torch
    chunk.setBlock(ox + 1, baseY + 1, oz + 1, BlockId.CRAFTING_TABLE, false);
    chunk.setBlock(ox + 2, baseY + 1, oz + 1, BlockId.FURNACE, false);
    chunk.setBlock(ox + 5, baseY + 1, oz + 1, BlockId.CHEST, false);
    chunk.setBlock(ox + 5, baseY + 1, oz + 2, BlockId.BED, false);
    chunk.setBlock(ox + 1, baseY + 3, oz + 3, BlockId.TORCH, false);
    chunk.setBlock(ox + 5, baseY + 3, oz + 3, BlockId.TORCH, false);

    // Exterior warm lamp posts
    chunk.setBlock(ox - 1, baseY + 1, oz + d, BlockId.FENCE, false);
    chunk.setBlock(ox - 1, baseY + 2, oz + d, BlockId.LAMP_ON, false);
    chunk.setBlock(ox + w, baseY + 1, oz + d, BlockId.FENCE, false);
    chunk.setBlock(ox + w, baseY + 2, oz + d, BlockId.LAMP_ON, false);

    // Signpost crystal beacon so players can spot home from far away
    chunk.setBlock(ox + 3, baseY + h + 4, oz + 3, BlockId.CRYSTAL_BLOCK, false);

    return {
      id: 'starter_outpost',
      kind: 'village',
      x: chunk.cx * CHUNK_SIZE + ox + 3,
      y: baseY + 1,
      z: chunk.cz * CHUNK_SIZE + oz + 3,
      chests: [{ x: chunk.cx * CHUNK_SIZE + ox + 5, y: baseY + 1, z: chunk.cz * CHUNK_SIZE + oz + 1 }],
    };
  }

  private placeAncientRuin(chunk: Chunk, cx: number, baseY: number, cz: number): StructureMarker {
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        chunk.setBlock(cx + dx, baseY, cz + dz, BlockId.MOSS_STONE, false);
        for (let y = 1; y <= 5; y++) chunk.setBlock(cx + dx, baseY + y, cz + dz, BlockId.AIR, false);
      }
    }
    const corners = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
    for (const [dx, dz] of corners) {
      const h = 3 + (dx > 0 ? 1 : 0);
      for (let y = 1; y <= h; y++) {
        chunk.setBlock(cx + dx, baseY + y, cz + dz, y === h ? BlockId.DECOR_CARVED : BlockId.MOSS_STONE, false);
      }
      chunk.setBlock(cx + dx, baseY + h + 1, cz + dz, BlockId.TORCH, false);
    }
    chunk.setBlock(cx, baseY + 1, cz, BlockId.CRYSTAL_BLOCK, false);
    chunk.setBlock(cx + 1, baseY + 1, cz, BlockId.CHEST, false);
    return {
      id: `ruin_${chunk.cx}_${chunk.cz}`,
      kind: 'ruin',
      x: chunk.cx * CHUNK_SIZE + cx,
      y: baseY + 1,
      z: chunk.cz * CHUNK_SIZE + cz,
      chests: [{ x: chunk.cx * CHUNK_SIZE + cx + 1, y: baseY + 1, z: chunk.cz * CHUNK_SIZE + cz }],
    };
  }

  private placeDesertShrine(chunk: Chunk, cx: number, baseY: number, cz: number): StructureMarker {
    for (let layer = 0; layer < 4; layer++) {
      const r = 4 - layer;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const isEdge = Math.abs(dx) === r || Math.abs(dz) === r;
          if (layer === 0 || isEdge) {
            chunk.setBlock(cx + dx, baseY + layer, cz + dz, layer === 3 ? BlockId.CONCRETE_AMBER : BlockId.SANDSTONE, false);
          } else {
            chunk.setBlock(cx + dx, baseY + layer, cz + dz, BlockId.AIR, false);
          }
        }
      }
    }
    chunk.setBlock(cx, baseY + 1, cz + 4, BlockId.AIR, false);
    chunk.setBlock(cx, baseY + 2, cz + 4, BlockId.AIR, false);
    chunk.setBlock(cx, baseY + 1, cz, BlockId.CHEST, false);
    chunk.setBlock(cx, baseY + 4, cz, BlockId.LAMP_ON, false);
    return {
      id: `shrine_${chunk.cx}_${chunk.cz}`,
      kind: 'shrine',
      x: chunk.cx * CHUNK_SIZE + cx,
      y: baseY + 1,
      z: chunk.cz * CHUNK_SIZE + cz,
      chests: [{ x: chunk.cx * CHUNK_SIZE + cx, y: baseY + 1, z: chunk.cz * CHUNK_SIZE + cz }],
    };
  }

  private placeWatchtower(chunk: Chunk, cx: number, baseY: number, cz: number): StructureMarker {
    for (let y = 0; y <= 8; y++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (y === 0 || y === 4 || y === 7) {
            chunk.setBlock(cx + dx, baseY + y, cz + dz, BlockId.COBBLESTONE, false);
          } else if (y === 8) {
            if (edge && (dx + dz) % 2 === 0) chunk.setBlock(cx + dx, baseY + y, cz + dz, BlockId.STONE, false);
          } else if (edge) {
            chunk.setBlock(cx + dx, baseY + y, cz + dz, BlockId.MOSS_STONE, false);
          } else {
            chunk.setBlock(cx + dx, baseY + y, cz + dz, BlockId.AIR, false);
          }
        }
      }
    }
    chunk.setBlock(cx, baseY + 1, cz + 2, BlockId.AIR, false);
    chunk.setBlock(cx, baseY + 2, cz + 2, BlockId.AIR, false);
    for (let y = 1; y <= 7; y++) chunk.setBlock(cx, baseY + y, cz - 1, BlockId.LADDER, false);
    chunk.setBlock(cx + 1, baseY + 8, cz + 1, BlockId.CHEST, false);
    chunk.setBlock(cx - 1, baseY + 8, cz - 1, BlockId.TORCH, false);
    return {
      id: `tower_${chunk.cx}_${chunk.cz}`,
      kind: 'tower',
      x: chunk.cx * CHUNK_SIZE + cx,
      y: baseY + 1,
      z: chunk.cz * CHUNK_SIZE + cz,
      chests: [{ x: chunk.cx * CHUNK_SIZE + cx + 1, y: baseY + 8, z: chunk.cz * CHUNK_SIZE + cz + 1 }],
    };
  }
}
