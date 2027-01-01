import type { ChestData, FurnaceData, ItemStack, Vec3 } from '../core/types';
import { BlockId } from '../world/BlockRegistry';
import type { WorldManager } from '../world/WorldManager';
import { findSmeltRecipe } from './CraftingSystem';
import { getItem } from './ItemRegistry';

export const CHEST_SIZE = 18;

export function posKey(x: number, y: number, z: number): string {
  return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
}

export class InteractionSystem {
  private chests = new Map<string, ChestData>();
  private furnaces = new Map<string, FurnaceData>();

  getOrCreateChest(x: number, y: number, z: number): ChestData {
    const k = posKey(x, y, z);
    let c = this.chests.get(k);
    if (!c) {
      c = { key: k, slots: new Array<ItemStack | null>(CHEST_SIZE).fill(null) };
      this.chests.set(k, c);
    }
    return c;
  }

  populateTreasureChest(x: number, y: number, z: number, kind: 'village' | 'ruin' | 'shrine' | 'tower'): void {
    const k = posKey(x, y, z);
    if (this.chests.has(k)) return;
    const c = this.getOrCreateChest(x, y, z);
    if (kind === 'village') {
      c.slots[0] = { id: 'bread', count: 6 };
      c.slots[1] = { id: 'torch', count: 12 };
      c.slots[2] = { id: 'iron_ingot', count: 4 };
      c.slots[3] = { id: 'wood_shovel', count: 1, durability: 65, maxDurability: 65 };
      c.slots[4] = { id: 'coal', count: 10 };
    } else if (kind === 'ruin') {
      c.slots[0] = { id: 'star_crystal', count: 3 };
      c.slots[1] = { id: 'aether_diamond', count: 2 };
      c.slots[2] = { id: 'gold_ingot', count: 5 };
      c.slots[3] = { id: 'health_elixir', count: 2 };
    } else if (kind === 'shrine') {
      c.slots[0] = { id: 'gold_ingot', count: 8 };
      c.slots[1] = { id: 'copper_ingot', count: 10 };
      c.slots[2] = { id: 'coin_pouch', count: 3 };
      c.slots[3] = { id: 'health_elixir', count: 1 };
    } else {
      c.slots[0] = { id: 'iron_ingot', count: 8 };
      c.slots[1] = { id: 'arrow', count: 16 };
      c.slots[2] = { id: 'scout_bow', count: 1, durability: 220, maxDurability: 220 };
      c.slots[3] = { id: 'cooked_meat', count: 6 };
    }
  }

  getOrCreateFurnace(x: number, y: number, z: number): FurnaceData {
    const k = posKey(x, y, z);
    let f = this.furnaces.get(k);
    if (!f) {
      f = {
        key: k,
        input: null,
        fuel: null,
        output: null,
        fuelTime: 0,
        maxFuelTime: 1,
        cookProgress: 0,
        cookDuration: 5,
      };
      this.furnaces.set(k, f);
    }
    return f;
  }

  /**
   * Ticks all active furnaces smoothly in real time.
   */
  updateFurnaces(dt: number): void {
    for (const f of this.furnaces.values()) {
      const recipe = f.input ? findSmeltRecipe(f.input.id) : undefined;
      const canAcceptOutput =
        recipe &&
        (!f.output || (f.output.id === recipe.output && f.output.count < (getItem(recipe.output)?.maxStack ?? 64)));

      if (f.fuelTime > 0) {
        f.fuelTime = Math.max(0, f.fuelTime - dt);
      }

      if (recipe && canAcceptOutput) {
        if (f.fuelTime <= 0 && f.fuel && f.fuel.count > 0) {
          const fuelDef = getItem(f.fuel.id);
          if (fuelDef?.fuelSeconds) {
            f.fuelTime = fuelDef.fuelSeconds;
            f.maxFuelTime = fuelDef.fuelSeconds;
            f.fuel.count--;
            if (f.fuel.count <= 0) f.fuel = null;
          }
        }
        if (f.fuelTime > 0) {
          f.cookDuration = recipe.duration;
          f.cookProgress += dt;
          if (f.cookProgress >= recipe.duration) {
            f.cookProgress = 0;
            f.input!.count--;
            if (f.input!.count <= 0) f.input = null;
            if (f.output && f.output.id === recipe.output) f.output.count++;
            else f.output = { id: recipe.output, count: 1 };
          }
        } else {
          f.cookProgress = Math.max(0, f.cookProgress - dt);
        }
      } else {
        f.cookProgress = 0;
      }
    }
  }

  /** Toggle adjacent lamps when a switch is flipped */
  toggleSwitch(world: WorldManager, pos: Vec3): boolean {
    const id = world.getBlock(pos.x, pos.y, pos.z);
    const turnOn = id === BlockId.SWITCH_OFF;
    world.setBlock(pos.x, pos.y, pos.z, turnOn ? BlockId.SWITCH_ON : BlockId.SWITCH_OFF);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const bx = pos.x + dx;
          const by = pos.y + dy;
          const bz = pos.z + dz;
          const nb = world.getBlock(bx, by, bz);
          if (turnOn && nb === BlockId.LAMP_OFF) world.setBlock(bx, by, bz, BlockId.LAMP_ON);
          else if (!turnOn && nb === BlockId.LAMP_ON) world.setBlock(bx, by, bz, BlockId.LAMP_OFF);
        }
      }
    }
    return turnOn;
  }

  exportData(): { chests: ChestData[]; furnaces: FurnaceData[] } {
    return {
      chests: Array.from(this.chests.values()).map((c) => ({
        key: c.key,
        slots: c.slots.map((s) => (s ? { ...s } : null)),
      })),
      furnaces: Array.from(this.furnaces.values()).map((f) => ({
        ...f,
        input: f.input ? { ...f.input } : null,
        fuel: f.fuel ? { ...f.fuel } : null,
        output: f.output ? { ...f.output } : null,
      })),
    };
  }

  loadData(chests: ChestData[] = [], furnaces: FurnaceData[] = []): void {
    this.chests.clear();
    this.furnaces.clear();
    for (const c of chests) this.chests.set(c.key, { key: c.key, slots: c.slots.slice(0, CHEST_SIZE) });
    for (const f of furnaces) this.furnaces.set(f.key, { ...f });
  }
}
