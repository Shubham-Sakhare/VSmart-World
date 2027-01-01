import { describe, expect, it } from 'vitest';
import { ProgressionSystem } from '../src/gameplay/ProgressionSystem';
import { SurvivalSystem } from '../src/gameplay/SurvivalSystem';
import { migrateSave } from '../src/save/SaveSystem';
import { SAVE_VERSION } from '../src/core/types';
import type { WorldSaveData } from '../src/core/types';

describe('Survival, Progression & Save Migration', () => {
  it('applies armor defense mitigation and handles death/revive cleanly', () => {
    const s = new SurvivalSystem();
    s.takeDamage(20, 'stalker', 10);
    expect(s.health).toBeGreaterThan(80);
    expect(s.health).toBeLessThan(100);

    const died = s.takeDamage(500, 'boss', 0);
    expect(died).toBe(true);
    expect(s.isDead()).toBe(true);

    s.revive();
    expect(s.isDead()).toBe(false);
    expect(s.health).toBe(100);
  });

  it('never drains health or hunger in creative mode', () => {
    const s = new SurvivalSystem();
    s.hunger = 50;
    s.update(10, {
      creative: true,
      difficulty: 'hard',
      dayCycleEnabled: true,
      weatherEnabled: false,
      sprinting: true,
      headInWater: true,
      biomeWeatherKind: 'clear',
    });
    expect(s.hunger).toBe(50);
    expect(s.oxygen).toBe(100);
  });

  it('advances quests and unlocks achievements accurately', () => {
    const p = new ProgressionSystem();
    p.stats.blocksMined = 15;
    p.refresh();
    expect(p.achievements).toContain('first_mine');
    const q = p.quests.find((x) => x.id === 'q_gather_wood');
    expect(q?.completed).toBe(true);
    const claimed = p.claimQuest('q_gather_wood');
    expect(claimed?.rewardCoins).toBeGreaterThan(0);
    expect(p.claimQuest('q_gather_wood')).toBeNull(); // prevent double-claim
  });

  it('migrates legacy saves cleanly to latest version', () => {
    const partial = {
      version: 0,
      checksum: '',
      meta: { id: 'w1', name: 'Old', seed: 1, seedText: '1', mode: 'survival', difficulty: 'normal', createdAt: 0, updatedAt: 0, playTimeSeconds: 0, version: 0, dayCount: 1, thumbnailColor: '#fff' },
      settings: { mode: 'survival', difficulty: 'normal', seed: 1, seedText: '1', dayCycleEnabled: true, weatherEnabled: true, keepInventory: false, pvpEnabled: false },
      player: {} as WorldSaveData['player'],
      timeOfDay: NaN,
      dayCount: 0,
    } as WorldSaveData;

    const migrated = migrateSave(partial);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.dayCount).toBe(1);
    expect(migrated.timeOfDay).toBe(0.22);
    expect(migrated.chests).toEqual([]);
  });
});
