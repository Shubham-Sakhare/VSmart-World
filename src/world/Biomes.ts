import type { BiomeId } from '../core/types';
import { BlockId } from './BlockRegistry';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  topBlock: number;
  subBlock: number;
  waterColor: string;
  fogTint: string;
  treeDensity: number;
  floraDensity: number;
  baseHeight: number;
  heightAmp: number;
  weatherKind: 'clear' | 'rain' | 'snow';
}

export const BIOMES: Record<BiomeId, BiomeDef> = {
  ocean: {
    id: 'ocean',
    name: 'Azure Ocean',
    topBlock: BlockId.SAND,
    subBlock: BlockId.CLAY,
    waterColor: '#2596be',
    fogTint: '#a6d2e8',
    treeDensity: 0,
    floraDensity: 0,
    baseHeight: 12,
    heightAmp: 4,
    weatherKind: 'rain',
  },
  beach: {
    id: 'beach',
    name: 'Golden Shore',
    topBlock: BlockId.SAND,
    subBlock: BlockId.SAND,
    waterColor: '#2eb8d4',
    fogTint: '#c8e4ef',
    treeDensity: 0.005,
    floraDensity: 0.01,
    baseHeight: 20,
    heightAmp: 2,
    weatherKind: 'rain',
  },
  plains: {
    id: 'plains',
    name: 'Emerald Plains',
    topBlock: BlockId.GRASS,
    subBlock: BlockId.DIRT,
    waterColor: '#2caac9',
    fogTint: '#b8dcf0',
    treeDensity: 0.012,
    floraDensity: 0.09,
    baseHeight: 24,
    heightAmp: 5,
    weatherKind: 'rain',
  },
  forest: {
    id: 'forest',
    name: 'Cedar Woods',
    topBlock: BlockId.GRASS,
    subBlock: BlockId.DIRT,
    waterColor: '#2899b5',
    fogTint: '#a7cfdd',
    treeDensity: 0.075,
    floraDensity: 0.12,
    baseHeight: 25,
    heightAmp: 6,
    weatherKind: 'rain',
  },
  hills: {
    id: 'hills',
    name: 'Windswept Hills',
    topBlock: BlockId.GRASS,
    subBlock: BlockId.DIRT,
    waterColor: '#2a9ab8',
    fogTint: '#b5d6e6',
    treeDensity: 0.025,
    floraDensity: 0.05,
    baseHeight: 30,
    heightAmp: 10,
    weatherKind: 'rain',
  },
  mountains: {
    id: 'mountains',
    name: 'Sky Peaks',
    topBlock: BlockId.STONE,
    subBlock: BlockId.STONE,
    waterColor: '#318fb5',
    fogTint: '#c9dde8',
    treeDensity: 0.006,
    floraDensity: 0.01,
    baseHeight: 38,
    heightAmp: 17,
    weatherKind: 'snow',
  },
  desert: {
    id: 'desert',
    name: 'Amber Dunes',
    topBlock: BlockId.SAND,
    subBlock: BlockId.SANDSTONE,
    waterColor: '#36b5b0',
    fogTint: '#edd9b4',
    treeDensity: 0.014,
    floraDensity: 0.005,
    baseHeight: 23,
    heightAmp: 5,
    weatherKind: 'clear',
  },
  snow: {
    id: 'snow',
    name: 'Frost Tundra',
    topBlock: BlockId.SNOW,
    subBlock: BlockId.DIRT,
    waterColor: '#569ec4',
    fogTint: '#dce8f2',
    treeDensity: 0.032,
    floraDensity: 0.01,
    baseHeight: 26,
    heightAmp: 8,
    weatherKind: 'snow',
  },
};

export function classifyBiome(elevation: number, temperature: number, moisture: number): BiomeId {
  if (elevation < -0.22) return 'ocean';
  if (elevation < -0.09) return 'beach';
  if (elevation > 0.45) return 'mountains';
  if (temperature > 0.34 && moisture < -0.08) return 'desert';
  if (temperature < -0.28) return 'snow';
  if (elevation > 0.22) return 'hills';
  if (moisture > 0.14) return 'forest';
  return 'plains';
}
