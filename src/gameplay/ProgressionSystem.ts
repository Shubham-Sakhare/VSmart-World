import type { BiomeId, PlayerStats, QuestProgress } from '../core/types';

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  statKey: keyof Pick<PlayerStats, 'blocksMined' | 'blocksPlaced' | 'itemsCrafted' | 'enemiesDefeated' | 'structuresFound' | 'foodEaten' | 'bossDefeated'> | 'biomes';
  rewardCoins: number;
  rewardXp: number;
  rewardItem?: { id: string; count: number };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  check: (stats: PlayerStats) => boolean;
}

export const QUEST_DEFS: QuestDef[] = [
  { id: 'q_gather_wood', title: 'First Harvest', description: 'Mine 12 blocks to start your adventure.', target: 12, statKey: 'blocksMined', rewardCoins: 35, rewardXp: 60, rewardItem: { id: 'bread', count: 3 } },
  { id: 'q_builder', title: 'Shelter Builder', description: 'Place 20 building blocks anywhere.', target: 20, statKey: 'blocksPlaced', rewardCoins: 45, rewardXp: 80, rewardItem: { id: 'torch', count: 8 } },
  { id: 'q_artisan', title: 'Master Artisan', description: 'Craft 4 items or tools.', target: 4, statKey: 'itemsCrafted', rewardCoins: 55, rewardXp: 90, rewardItem: { id: 'iron_ingot', count: 4 } },
  { id: 'q_explorer', title: 'Horizon Seeker', description: 'Discover 3 different biomes.', target: 3, statKey: 'biomes', rewardCoins: 75, rewardXp: 120, rewardItem: { id: 'health_elixir', count: 1 } },
  { id: 'q_guardian', title: 'Night Guardian', description: 'Defeat 3 night creatures.', target: 3, statKey: 'enemiesDefeated', rewardCoins: 90, rewardXp: 150, rewardItem: { id: 'gold_ingot', count: 3 } },
  { id: 'q_ruins', title: 'Relic Hunter', description: 'Discover an ancient ruin, shrine, or tower.', target: 1, statKey: 'structuresFound', rewardCoins: 100, rewardXp: 160, rewardItem: { id: 'star_crystal', count: 2 } },
  { id: 'q_boss', title: 'Crystal Vanquisher', description: 'Defeat the Crystal Golem boss.', target: 1, statKey: 'bossDefeated', rewardCoins: 250, rewardXp: 350, rewardItem: { id: 'aether_diamond', count: 4 } },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_mine', title: 'Groundbreaker', description: 'Mine your very first block.', check: (s) => s.blocksMined >= 1 },
  { id: 'miner_100', title: 'Deep Digger', description: 'Mine 100 blocks.', check: (s) => s.blocksMined >= 100 },
  { id: 'builder_50', title: 'Architect', description: 'Place 50 blocks.', check: (s) => s.blocksPlaced >= 50 },
  { id: 'crafter_10', title: 'Workshop Pro', description: 'Craft 10 items.', check: (s) => s.itemsCrafted >= 10 },
  { id: 'slayer_10', title: 'Brave Defender', description: 'Defeat 10 enemies.', check: (s) => s.enemiesDefeated >= 10 },
  { id: 'nomad', title: 'World Traveler', description: 'Travel 500 blocks.', check: (s) => s.distanceTraveled >= 500 },
  { id: 'biomes_4', title: 'Biome Explorer', description: 'Discover 4 biomes.', check: (s) => s.biomesDiscovered.length >= 4 },
  { id: 'boss_slayer', title: 'Titan Slayer', description: 'Defeat the Crystal Golem.', check: (s) => s.bossDefeated >= 1 },
];

export function createEmptyStats(): PlayerStats {
  return {
    blocksMined: 0,
    blocksPlaced: 0,
    itemsCrafted: 0,
    enemiesDefeated: 0,
    animalsBefriended: 0,
    distanceTraveled: 0,
    biomesDiscovered: ['plains'],
    structuresFound: 0,
    bossDefeated: 0,
    foodEaten: 0,
    deaths: 0,
  };
}

export function createInitialQuests(): QuestProgress[] {
  return QUEST_DEFS.map((q) => ({ id: q.id, progress: 0, completed: false, claimed: false }));
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function createDailyChallenges(dateKey = getTodayKey()) {
  return {
    dateKey,
    tasks: [
      { id: 'daily_mine', progress: 0, target: 25, completed: false, reward: 60 },
      { id: 'daily_build', progress: 0, target: 20, completed: false, reward: 60 },
      { id: 'daily_craft', progress: 0, target: 3, completed: false, reward: 75 },
    ],
  };
}

export class ProgressionSystem {
  stats: PlayerStats = createEmptyStats();
  quests: QuestProgress[] = createInitialQuests();
  achievements: string[] = [];
  dailyChallenge = createDailyChallenges();

  onQuestComplete?: (q: QuestDef) => void;
  onAchievementUnlock?: (a: AchievementDef) => void;

  discoverBiome(biome: BiomeId): void {
    if (!this.stats.biomesDiscovered.includes(biome)) {
      this.stats.biomesDiscovered.push(biome);
      this.refresh();
    }
  }

  refresh(): void {
    // Quests
    for (const qDef of QUEST_DEFS) {
      let prog = this.quests.find((q) => q.id === qDef.id);
      if (!prog) {
        prog = { id: qDef.id, progress: 0, completed: false, claimed: false };
        this.quests.push(prog);
      }
      const val = qDef.statKey === 'biomes' ? this.stats.biomesDiscovered.length : this.stats[qDef.statKey];
      prog.progress = Math.min(qDef.target, val);
      if (!prog.completed && prog.progress >= qDef.target) {
        prog.completed = true;
        this.onQuestComplete?.(qDef);
      }
    }
    // Achievements
    for (const a of ACHIEVEMENTS) {
      if (!this.achievements.includes(a.id) && a.check(this.stats)) {
        this.achievements.push(a.id);
        this.onAchievementUnlock?.(a);
      }
    }
  }

  recordDaily(id: 'daily_mine' | 'daily_build' | 'daily_craft', delta = 1): number {
    const today = getTodayKey();
    if (this.dailyChallenge.dateKey !== today) {
      this.dailyChallenge = createDailyChallenges(today);
    }
    const task = this.dailyChallenge.tasks.find((t) => t.id === id);
    if (!task || task.completed) return 0;
    task.progress = Math.min(task.target, task.progress + delta);
    if (task.progress >= task.target) {
      task.completed = true;
      return task.reward;
    }
    return 0;
  }

  claimQuest(questId: string): QuestDef | null {
    const prog = this.quests.find((q) => q.id === questId);
    const def = QUEST_DEFS.find((q) => q.id === questId);
    if (!prog || !def || !prog.completed || prog.claimed) return null;
    prog.claimed = true;
    return def;
  }
}
