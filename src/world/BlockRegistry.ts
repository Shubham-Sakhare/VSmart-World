export type BlockCategory = 'natural' | 'building' | 'resource' | 'functional';
export type ToolKind = 'none' | 'pickaxe' | 'axe' | 'shovel' | 'sword';
export type SoundMaterial = 'grass' | 'dirt' | 'stone' | 'wood' | 'sand' | 'snow' | 'glass' | 'metal' | 'water' | 'leaves' | 'crystal';

export interface BlockDef {
  id: number;
  key: string;
  name: string;
  category: BlockCategory;
  hardness: number; // seconds with bare hands (0 = instant, -1 = unbreakable)
  solid: boolean;
  opaque: boolean; // blocks AO & neighbor culling
  liquid?: boolean;
  transparent?: boolean;
  climbable?: boolean;
  emissive?: number; // 0..15 light level hint
  preferredTool: ToolKind;
  minToolTier: number; // 0=hand, 1=wood, 2=stone, 3=iron, 4=gold, 5=aether
  dropItem: string | null; // item id (defaults to key)
  dropCount?: number;
  sound: SoundMaterial;
  color: string; // representative color for particles/minimap
  /** Atlas tile indices [top, side, bottom] */
  tiles: [number, number, number];
  /** Special visual geometry */
  shape?: 'cube' | 'slab' | 'torch' | 'ladder' | 'fence' | 'door' | 'flower' | 'lamp' | 'stairs';
  interactable?: 'chest' | 'crafting_table' | 'furnace' | 'door' | 'switch' | 'lamp' | 'bed';
  flammable?: boolean;
}

export const enum BlockId {
  AIR = 0,
  BEDROCK = 1,
  GRASS = 2,
  DIRT = 3,
  STONE = 4,
  COBBLESTONE = 5,
  SAND = 6,
  GRAVEL = 7,
  SNOW = 8,
  CLAY = 9,
  WATER = 10,
  WOOD_LOG = 11,
  LEAVES = 12,
  PINE_LOG = 13,
  PINE_LEAVES = 14,
  CACTUS = 15,
  ICE = 16,
  // Building
  PLANKS = 17,
  BRICKS = 18,
  GLASS = 19,
  CONCRETE_WHITE = 20,
  CONCRETE_SLATE = 21,
  CONCRETE_TEAL = 22,
  CONCRETE_AMBER = 23,
  CONCRETE_CORAL = 24,
  TILES = 25,
  SANDSTONE = 26,
  MOSS_STONE = 27,
  DECOR_CARVED = 28,
  // Resources
  ORE_COAL = 29,
  ORE_IRON = 30,
  ORE_COPPER = 31,
  ORE_GOLD = 32,
  ORE_DIAMOND = 33, // Aether Diamond
  ORE_CRYSTAL = 34, // Rare Star Crystal
  CRYSTAL_BLOCK = 35,
  // Functional
  TORCH = 36,
  CHEST = 37,
  CRAFTING_TABLE = 38,
  FURNACE = 39,
  DOOR = 40,
  DOOR_OPEN = 41,
  WINDOW = 42,
  FENCE = 43,
  LADDER = 44,
  STAIRS = 45,
  SWITCH_OFF = 46,
  SWITCH_ON = 47,
  LAMP_OFF = 48,
  LAMP_ON = 49,
  // Flora / Extra
  FLOWER_GOLD = 50,
  FLOWER_TEAL = 51,
  TALL_GRASS = 52,
  BUSH_BERRY = 53,
  BED = 54,
}

export const BLOCK_LIST: BlockDef[] = [
  { id: BlockId.AIR, key: 'air', name: 'Air', category: 'natural', hardness: 0, solid: false, opaque: false, preferredTool: 'none', minToolTier: 0, dropItem: null, sound: 'grass', color: '#000000', tiles: [0, 0, 0] },
  { id: BlockId.BEDROCK, key: 'bedrock', name: 'Core Bedrock', category: 'natural', hardness: -1, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 99, dropItem: null, sound: 'stone', color: '#262930', tiles: [1, 1, 1] },
  { id: BlockId.GRASS, key: 'grass', name: 'Emerald Turf', category: 'natural', hardness: 0.55, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'dirt', sound: 'grass', color: '#4da656', tiles: [2, 3, 4] },
  { id: BlockId.DIRT, key: 'dirt', name: 'Rich Soil', category: 'natural', hardness: 0.45, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'dirt', sound: 'dirt', color: '#7d5738', tiles: [4, 4, 4] },
  { id: BlockId.STONE, key: 'stone', name: 'Basalt Stone', category: 'natural', hardness: 1.8, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'cobblestone', sound: 'stone', color: '#7e8691', tiles: [5, 5, 5] },
  { id: BlockId.COBBLESTONE, key: 'cobblestone', name: 'Cobblestone', category: 'building', hardness: 1.9, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'cobblestone', sound: 'stone', color: '#6b727d', tiles: [6, 6, 6] },
  { id: BlockId.SAND, key: 'sand', name: 'Sun Sand', category: 'natural', hardness: 0.45, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'sand', sound: 'sand', color: '#e2ca8a', tiles: [7, 7, 7] },
  { id: BlockId.GRAVEL, key: 'gravel', name: 'River Gravel', category: 'natural', hardness: 0.6, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'gravel', sound: 'sand', color: '#8f8b87', tiles: [8, 8, 8] },
  { id: BlockId.SNOW, key: 'snow', name: 'Alpine Snow', category: 'natural', hardness: 0.35, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'snow', sound: 'snow', color: '#eef5fa', tiles: [9, 9, 9] },
  { id: BlockId.CLAY, key: 'clay', name: 'River Clay', category: 'natural', hardness: 0.65, solid: true, opaque: true, preferredTool: 'shovel', minToolTier: 0, dropItem: 'clay', sound: 'dirt', color: '#9ca8b8', tiles: [10, 10, 10] },
  { id: BlockId.WATER, key: 'water', name: 'Crystal Water', category: 'natural', hardness: -1, solid: false, opaque: false, liquid: true, transparent: true, preferredTool: 'none', minToolTier: 0, dropItem: null, sound: 'water', color: '#2ea8c9', tiles: [11, 11, 11] },
  { id: BlockId.WOOD_LOG, key: 'wood_log', name: 'Cedar Log', category: 'natural', hardness: 1.4, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'wood_log', sound: 'wood', color: '#6f4e32', tiles: [12, 13, 12], flammable: true },
  { id: BlockId.LEAVES, key: 'leaves', name: 'Meadow Leaves', category: 'natural', hardness: 0.25, solid: true, opaque: false, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'apple', dropCount: 1, sound: 'leaves', color: '#3b8c4b', tiles: [14, 14, 14] },
  { id: BlockId.PINE_LOG, key: 'pine_log', name: 'Spruce Log', category: 'natural', hardness: 1.5, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'pine_log', sound: 'wood', color: '#4d3523', tiles: [15, 16, 15], flammable: true },
  { id: BlockId.PINE_LEAVES, key: 'pine_leaves', name: 'Spruce Needles', category: 'natural', hardness: 0.25, solid: true, opaque: false, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: null, sound: 'leaves', color: '#2a5f4c', tiles: [17, 17, 17] },
  { id: BlockId.CACTUS, key: 'cactus', name: 'Dune Cactus', category: 'natural', hardness: 0.5, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'cactus', sound: 'leaves', color: '#4e8c45', tiles: [18, 19, 18] },
  { id: BlockId.ICE, key: 'ice', name: 'Glacier Ice', category: 'natural', hardness: 0.7, solid: true, opaque: false, transparent: true, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'ice', sound: 'glass', color: '#8fd5eb', tiles: [20, 20, 20] },
  // Building
  { id: BlockId.PLANKS, key: 'planks', name: 'Timber Planks', category: 'building', hardness: 1.2, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'planks', sound: 'wood', color: '#b58450', tiles: [21, 21, 21], flammable: true },
  { id: BlockId.BRICKS, key: 'bricks', name: 'Terracotta Bricks', category: 'building', hardness: 2.0, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'bricks', sound: 'stone', color: '#b15943', tiles: [22, 22, 22] },
  { id: BlockId.GLASS, key: 'glass', name: 'Clear Glass', category: 'building', hardness: 0.4, solid: true, opaque: false, transparent: true, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'glass', sound: 'glass', color: '#bfe8f2', tiles: [23, 23, 23] },
  { id: BlockId.CONCRETE_WHITE, key: 'concrete_white', name: 'Ivory Concrete', category: 'building', hardness: 1.7, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'concrete_white', sound: 'stone', color: '#eceee9', tiles: [24, 24, 24] },
  { id: BlockId.CONCRETE_SLATE, key: 'concrete_slate', name: 'Slate Concrete', category: 'building', hardness: 1.7, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'concrete_slate', sound: 'stone', color: '#3b4654', tiles: [25, 25, 25] },
  { id: BlockId.CONCRETE_TEAL, key: 'concrete_teal', name: 'Teal Concrete', category: 'building', hardness: 1.7, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'concrete_teal', sound: 'stone', color: '#27918e', tiles: [26, 26, 26] },
  { id: BlockId.CONCRETE_AMBER, key: 'concrete_amber', name: 'Amber Concrete', category: 'building', hardness: 1.7, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'concrete_amber', sound: 'stone', color: '#d89b38', tiles: [27, 27, 27] },
  { id: BlockId.CONCRETE_CORAL, key: 'concrete_coral', name: 'Coral Concrete', category: 'building', hardness: 1.7, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'concrete_coral', sound: 'stone', color: '#d46350', tiles: [28, 28, 28] },
  { id: BlockId.TILES, key: 'tiles', name: 'Studio Tiles', category: 'building', hardness: 1.6, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'tiles', sound: 'stone', color: '#cfd8dc', tiles: [29, 29, 29] },
  { id: BlockId.SANDSTONE, key: 'sandstone', name: 'Carved Sandstone', category: 'building', hardness: 1.4, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'sandstone', sound: 'stone', color: '#d5b77c', tiles: [30, 31, 30] },
  { id: BlockId.MOSS_STONE, key: 'moss_stone', name: 'Ancient Ruin Stone', category: 'building', hardness: 2.0, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'moss_stone', sound: 'stone', color: '#5f7363', tiles: [32, 32, 32] },
  { id: BlockId.DECOR_CARVED, key: 'decor_carved', name: 'Sunburst Motif', category: 'building', hardness: 1.8, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'decor_carved', sound: 'stone', color: '#d4b375', tiles: [33, 33, 33] },
  // Resources
  { id: BlockId.ORE_COAL, key: 'ore_coal', name: 'Coal Vein', category: 'resource', hardness: 2.1, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'coal', sound: 'stone', color: '#31353b', tiles: [34, 34, 34] },
  { id: BlockId.ORE_IRON, key: 'ore_iron', name: 'Iron Vein', category: 'resource', hardness: 2.5, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 2, dropItem: 'raw_iron', sound: 'metal', color: '#c9a68b', tiles: [35, 35, 35] },
  { id: BlockId.ORE_COPPER, key: 'ore_copper', name: 'Copper Vein', category: 'resource', hardness: 2.2, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'raw_copper', sound: 'metal', color: '#d47c4e', tiles: [36, 36, 36] },
  { id: BlockId.ORE_GOLD, key: 'ore_gold', name: 'Gold Vein', category: 'resource', hardness: 2.8, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 3, dropItem: 'raw_gold', sound: 'metal', color: '#e6b83e', tiles: [37, 37, 37] },
  { id: BlockId.ORE_DIAMOND, key: 'ore_diamond', name: 'Aether Diamond Ore', category: 'resource', hardness: 3.4, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 3, dropItem: 'aether_diamond', sound: 'crystal', color: '#3ed4e6', tiles: [38, 38, 38] },
  { id: BlockId.ORE_CRYSTAL, key: 'ore_crystal', name: 'Star Crystal Ore', category: 'resource', hardness: 3.6, solid: true, opaque: true, emissive: 8, preferredTool: 'pickaxe', minToolTier: 3, dropItem: 'star_crystal', sound: 'crystal', color: '#45f5c6', tiles: [39, 39, 39] },
  { id: BlockId.CRYSTAL_BLOCK, key: 'crystal_block', name: 'Star Crystal Block', category: 'building', hardness: 2.4, solid: true, opaque: false, emissive: 14, transparent: true, preferredTool: 'pickaxe', minToolTier: 2, dropItem: 'crystal_block', sound: 'crystal', color: '#3be8c3', tiles: [40, 40, 40] },
  // Functional
  { id: BlockId.TORCH, key: 'torch', name: 'Amber Torch', category: 'functional', hardness: 0.1, solid: false, opaque: false, emissive: 14, preferredTool: 'none', minToolTier: 0, dropItem: 'torch', sound: 'wood', color: '#ffae3d', tiles: [41, 41, 41], shape: 'torch' },
  { id: BlockId.CHEST, key: 'chest', name: 'Storage Chest', category: 'functional', hardness: 1.4, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'chest', sound: 'wood', color: '#9c6a37', tiles: [42, 43, 42], interactable: 'chest' },
  { id: BlockId.CRAFTING_TABLE, key: 'crafting_table', name: 'Artisan Bench', category: 'functional', hardness: 1.4, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'crafting_table', sound: 'wood', color: '#a8703b', tiles: [44, 45, 21], interactable: 'crafting_table' },
  { id: BlockId.FURNACE, key: 'furnace', name: 'Stone Furnace', category: 'functional', hardness: 2.0, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'furnace', sound: 'stone', color: '#6b7075', tiles: [46, 47, 46], interactable: 'furnace' },
  { id: BlockId.DOOR, key: 'door', name: 'Timber Door', category: 'functional', hardness: 1.1, solid: true, opaque: false, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'door', sound: 'wood', color: '#8f5d34', tiles: [48, 48, 48], shape: 'door', interactable: 'door' },
  { id: BlockId.DOOR_OPEN, key: 'door_open', name: 'Open Door', category: 'functional', hardness: 1.1, solid: false, opaque: false, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'door', sound: 'wood', color: '#8f5d34', tiles: [48, 48, 48], shape: 'door', interactable: 'door' },
  { id: BlockId.WINDOW, key: 'window', name: 'Framed Window', category: 'functional', hardness: 0.5, solid: true, opaque: false, transparent: true, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'window', sound: 'glass', color: '#b5d9e3', tiles: [49, 49, 49] },
  { id: BlockId.FENCE, key: 'fence', name: 'Timber Fence', category: 'functional', hardness: 1.0, solid: true, opaque: false, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'fence', sound: 'wood', color: '#a67647', tiles: [21, 21, 21], shape: 'fence' },
  { id: BlockId.LADDER, key: 'ladder', name: 'Rope Ladder', category: 'functional', hardness: 0.4, solid: false, opaque: false, climbable: true, transparent: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'ladder', sound: 'wood', color: '#b58450', tiles: [50, 50, 50], shape: 'ladder' },
  { id: BlockId.STAIRS, key: 'stairs', name: 'Stone Stairs', category: 'functional', hardness: 1.5, solid: true, opaque: false, transparent: true, preferredTool: 'pickaxe', minToolTier: 1, dropItem: 'stairs', sound: 'stone', color: '#808894', tiles: [6, 6, 6], shape: 'stairs' },
  { id: BlockId.SWITCH_OFF, key: 'switch_off', name: 'Power Switch', category: 'functional', hardness: 0.8, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'switch_off', sound: 'metal', color: '#5b6673', tiles: [51, 51, 51], interactable: 'switch' },
  { id: BlockId.SWITCH_ON, key: 'switch_on', name: 'Active Switch', category: 'functional', hardness: 0.8, solid: true, opaque: true, emissive: 6, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'switch_off', sound: 'metal', color: '#2fe0a6', tiles: [52, 52, 52], interactable: 'switch' },
  { id: BlockId.LAMP_OFF, key: 'lamp_off', name: 'Studio Lamp', category: 'functional', hardness: 0.9, solid: true, opaque: true, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'lamp_off', sound: 'glass', color: '#7a7567', tiles: [53, 53, 53], interactable: 'lamp' },
  { id: BlockId.LAMP_ON, key: 'lamp_on', name: 'Glow Lamp', category: 'functional', hardness: 0.9, solid: true, opaque: true, emissive: 15, preferredTool: 'pickaxe', minToolTier: 0, dropItem: 'lamp_off', sound: 'glass', color: '#ffe59c', tiles: [54, 54, 54], interactable: 'lamp' },
  // Flora
  { id: BlockId.FLOWER_GOLD, key: 'flower_gold', name: 'Sunburst Flower', category: 'natural', hardness: 0.05, solid: false, opaque: false, preferredTool: 'none', minToolTier: 0, dropItem: 'flower_gold', sound: 'leaves', color: '#f2c335', tiles: [55, 55, 55], shape: 'flower' },
  { id: BlockId.FLOWER_TEAL, key: 'flower_teal', name: 'Azure Bloom', category: 'natural', hardness: 0.05, solid: false, opaque: false, preferredTool: 'none', minToolTier: 0, dropItem: 'flower_teal', sound: 'leaves', color: '#45c7d4', tiles: [56, 56, 56], shape: 'flower' },
  { id: BlockId.TALL_GRASS, key: 'tall_grass', name: 'Wild Grass', category: 'natural', hardness: 0.05, solid: false, opaque: false, preferredTool: 'none', minToolTier: 0, dropItem: 'berry', dropCount: 1, sound: 'leaves', color: '#58b35b', tiles: [57, 57, 57], shape: 'flower' },
  { id: BlockId.BUSH_BERRY, key: 'bush_berry', name: 'Berry Shrub', category: 'natural', hardness: 0.25, solid: true, opaque: false, transparent: true, preferredTool: 'none', minToolTier: 0, dropItem: 'berry', dropCount: 2, sound: 'leaves', color: '#4a9e52', tiles: [58, 58, 58] },
  { id: BlockId.BED, key: 'bed', name: 'Explorer Cot', category: 'functional', hardness: 0.8, solid: true, opaque: true, preferredTool: 'axe', minToolTier: 0, dropItem: 'bed', sound: 'wood', color: '#cf5a48', tiles: [59, 60, 21], interactable: 'bed' },
];

export const BLOCK_BY_ID = new Map<number, BlockDef>();
export const BLOCK_BY_KEY = new Map<string, BlockDef>();

for (const def of BLOCK_LIST) {
  BLOCK_BY_ID.set(def.id, def);
  BLOCK_BY_KEY.set(def.key, def);
}

export function getBlock(id: number): BlockDef {
  return BLOCK_BY_ID.get(id) ?? BLOCK_LIST[0];
}

export function getBlockByKey(key: string): BlockDef | undefined {
  return BLOCK_BY_KEY.get(key);
}

export function isSolidBlock(id: number): boolean {
  return (BLOCK_BY_ID.get(id)?.solid) ?? false;
}

export function isOpaqueBlock(id: number): boolean {
  return (BLOCK_BY_ID.get(id)?.opaque) ?? false;
}

export function isLiquidBlock(id: number): boolean {
  return (BLOCK_BY_ID.get(id)?.liquid) ?? false;
}

export function isClimbableBlock(id: number): boolean {
  return (BLOCK_BY_ID.get(id)?.climbable) ?? false;
}
