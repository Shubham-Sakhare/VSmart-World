export type GameMode = 'survival' | 'creative';
export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard';
export type CameraMode = 'first' | 'third';
export type WeatherType = 'clear' | 'rain' | 'snow';
export type QualityPreset = 'low' | 'medium' | 'high' | 'auto';
export type AppScreen =
  | 'loading'
  | 'menu'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'crafting'
  | 'chest'
  | 'furnace'
  | 'npc'
  | 'blueprints'
  | 'quests'
  | 'settings'
  | 'multiplayer'
  | 'profile'
  | 'death';

export type BiomeId =
  | 'ocean'
  | 'beach'
  | 'plains'
  | 'forest'
  | 'hills'
  | 'mountains'
  | 'desert'
  | 'snow';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ItemStack {
  id: string;
  count: number;
  durability?: number;
  maxDurability?: number;
}

export interface ChestData {
  key: string; // "x,y,z"
  slots: (ItemStack | null)[];
}

export interface FurnaceData {
  key: string;
  input: ItemStack | null;
  fuel: ItemStack | null;
  output: ItemStack | null;
  fuelTime: number;
  maxFuelTime: number;
  cookProgress: number;
  cookDuration: number;
}

export interface BlueprintData {
  id: string;
  name: string;
  author: string;
  width: number;
  height: number;
  depth: number;
  blocks: Array<{ dx: number; dy: number; dz: number; blockId: number }>;
  createdAt: number;
  builtin?: boolean;
}

export interface QuestProgress {
  id: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface WorldSettings {
  mode: GameMode;
  difficulty: Difficulty;
  seed: number;
  seedText: string;
  dayCycleEnabled: boolean;
  weatherEnabled: boolean;
  keepInventory: boolean;
  pvpEnabled: boolean;
}

export interface PlayerSaveData {
  position: Vec3;
  yaw: number;
  pitch: number;
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  stamina: number;
  maxStamina: number;
  oxygen: number;
  xp: number;
  level: number;
  coins: number;
  spawnPoint: Vec3;
  isFlying: boolean;
  hotbar: (ItemStack | null)[];
  inventory: (ItemStack | null)[];
  armor: {
    helmet: ItemStack | null;
    chest: ItemStack | null;
    legs: ItemStack | null;
    boots: ItemStack | null;
  };
  selectedSlot: number;
  skinId: string;
}

export interface WorldMeta {
  id: string;
  name: string;
  seed: number;
  seedText: string;
  mode: GameMode;
  difficulty: Difficulty;
  createdAt: number;
  updatedAt: number;
  playTimeSeconds: number;
  version: number;
  dayCount: number;
  thumbnailColor: string;
}

export interface WorldSaveData {
  version: number;
  checksum: string;
  meta: WorldMeta;
  settings: WorldSettings;
  player: PlayerSaveData;
  timeOfDay: number; // 0..1
  dayCount: number;
  weather: WeatherType;
  /** Compact diff map: key = "cx,cz", value = array of [localIndex, blockId] */
  chunkEdits: Record<string, Array<[number, number]>>;
  chests: ChestData[];
  furnaces: FurnaceData[];
  npcStates: Record<string, { tradedCount: number; questStage: number }>;
  stats: PlayerStats;
  quests: QuestProgress[];
  achievements: string[];
  dailyChallenge: {
    dateKey: string;
    tasks: Array<{ id: string; progress: number; target: number; completed: boolean; reward: number }>;
  };
}

export interface PlayerStats {
  blocksMined: number;
  blocksPlaced: number;
  itemsCrafted: number;
  enemiesDefeated: number;
  animalsBefriended: number;
  distanceTraveled: number;
  biomesDiscovered: BiomeId[];
  structuresFound: number;
  bossDefeated: number;
  foodEaten: number;
  deaths: number;
}

export interface GameSettings {
  renderDistance: number; // in chunks (2..7)
  quality: QualityPreset;
  fov: number;
  mouseSensitivity: number;
  touchSensitivity: number;
  invertY: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  showFps: boolean;
  showCoordinates: boolean;
  shadowsEnabled: boolean;
  particlesEnabled: boolean;
  aoEnabled: boolean;
  autoJump: boolean;
  controlScheme: 'auto' | 'desktop' | 'mobile';
  cameraMode: CameraMode;
  playerName: string;
  skinId: string;
}

export interface ProfileData {
  playerName: string;
  skinId: string;
  unlockedSkins: string[];
  totalCoins: number;
  totalAchievements: string[];
  totalPlayTimeSeconds: number;
  blueprints: BlueprintData[];
}

export const SAVE_VERSION = 1;
export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;
export const SEA_LEVEL = 20;
