import type { Difficulty, WeatherType } from '../core/types';
import { getItem } from './ItemRegistry';

export class SurvivalSystem {
  health = 100;
  maxHealth = 100;
  hunger = 100;
  maxHunger = 100;
  stamina = 100;
  maxStamina = 100;
  oxygen = 100;
  xp = 0;
  level = 1;
  coins = 40;

  timeOfDay = 0.22; // bright morning
  dayCount = 1;
  weather: WeatherType = 'clear';
  private weatherTimer = 110;
  private damageFlash = 0;
  private dead = false;

  onDamage?: (amount: number, source: string) => void;
  onDeath?: () => void;
  onLevelUp?: (level: number) => void;
  onWeatherChange?: (weather: WeatherType) => void;

  getDamageFlash(): number {
    return this.damageFlash;
  }

  isDead(): boolean {
    return this.dead;
  }

  isNight(): boolean {
    return this.timeOfDay > 0.52 && this.timeOfDay < 0.96;
  }

  getDifficultyMultiplier(difficulty: Difficulty): number {
    switch (difficulty) {
      case 'peaceful': return 0;
      case 'easy': return 0.6;
      case 'normal': return 1.0;
      case 'hard': return 1.65;
    }
  }

  update(
    dt: number,
    opts: {
      creative: boolean;
      difficulty: Difficulty;
      dayCycleEnabled: boolean;
      weatherEnabled: boolean;
      sprinting: boolean;
      headInWater: boolean;
      biomeWeatherKind: 'clear' | 'rain' | 'snow';
    }
  ): void {
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);

    // Day / night cycle (1 full day = ~7.5 minutes)
    if (opts.dayCycleEnabled) {
      this.timeOfDay += dt / 450;
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
        this.dayCount++;
      }
    }

    // Weather transitions
    if (opts.weatherEnabled) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 95 + Math.random() * 140;
        const r = Math.random();
        const next: WeatherType = r < 0.68 ? 'clear' : opts.biomeWeatherKind;
        if (next !== this.weather) {
          this.weather = next;
          this.onWeatherChange?.(next);
        }
      }
    } else if (this.weather !== 'clear') {
      this.weather = 'clear';
      this.onWeatherChange?.('clear');
    }

    if (opts.creative || this.dead) {
      this.oxygen = 100;
      this.stamina = 100;
      return;
    }

    const diffMult = this.getDifficultyMultiplier(opts.difficulty);

    // Stamina
    if (opts.sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 16);
    } else {
      const regen = this.hunger > 25 ? 24 : 10;
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * regen);
    }

    // Hunger drain & peaceful regen
    if (opts.difficulty === 'peaceful') {
      this.hunger = Math.min(this.maxHunger, this.hunger + dt * 6);
      this.health = Math.min(this.maxHealth, this.health + dt * 5);
    } else {
      const hungerDrain = (opts.sprinting ? 1.05 : 0.32) * diffMult;
      this.hunger = Math.max(0, this.hunger - dt * hungerDrain);
      if (this.hunger > 75 && this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + dt * 1.4);
      } else if (this.hunger <= 0.1) {
        this.takeDamage(dt * 2.5 * diffMult, 'hunger', 0);
      }
    }

    // Oxygen underwater
    if (opts.headInWater) {
      this.oxygen = Math.max(0, this.oxygen - dt * 14);
      if (this.oxygen <= 0.1) {
        this.takeDamage(dt * 9, 'drowning', 0);
      }
    } else {
      this.oxygen = Math.min(100, this.oxygen + dt * 32);
    }
  }

  takeDamage(rawAmount: number, source: string, defense: number, creative = false): boolean {
    if (creative || this.dead || rawAmount <= 0) return false;
    const reduction = Math.min(0.65, defense * 0.035);
    const dmg = Math.max(0.1, rawAmount * (1 - reduction));
    this.health = Math.max(0, this.health - dmg);
    if (dmg >= 1) {
      this.damageFlash = 0.85;
      this.onDamage?.(dmg, source);
    }
    if (this.health <= 0 && !this.dead) {
      this.dead = true;
      this.onDeath?.();
      return true;
    }
    return false;
  }

  eatItem(itemId: string): boolean {
    const def = getItem(itemId);
    if (!def || def.category !== 'food') return false;
    if (this.hunger >= this.maxHunger && this.health >= this.maxHealth) return false;
    this.hunger = Math.min(this.maxHunger, this.hunger + (def.hungerRestore ?? 0));
    this.health = Math.min(this.maxHealth, this.health + (def.healthRestore ?? 0));
    return true;
  }

  addXp(amount: number): void {
    this.xp += amount;
    const needed = this.level * 100;
    while (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      this.coins += 25;
      this.onLevelUp?.(this.level);
    }
  }

  revive(): void {
    this.dead = false;
    this.health = this.maxHealth;
    this.hunger = Math.max(70, this.maxHunger * 0.85);
    this.stamina = this.maxStamina;
    this.oxygen = 100;
    this.damageFlash = 0;
  }
}
