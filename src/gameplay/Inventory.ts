import type { ItemStack } from '../core/types';
import { getItem } from './ItemRegistry';

export const HOTBAR_SIZE = 9;
export const MAIN_INV_SIZE = 27;

export type InventorySlotRef =
  | { group: 'hotbar'; index: number }
  | { group: 'main'; index: number }
  | { group: 'armor'; slot: 'helmet' | 'chest' | 'legs' | 'boots' };

export class Inventory {
  hotbar: (ItemStack | null)[] = new Array(HOTBAR_SIZE).fill(null);
  main: (ItemStack | null)[] = new Array(MAIN_INV_SIZE).fill(null);
  armor: {
    helmet: ItemStack | null;
    chest: ItemStack | null;
    legs: ItemStack | null;
    boots: ItemStack | null;
  } = { helmet: null, chest: null, legs: null, boots: null };
  selectedSlot = 0;

  onChange?: () => void;

  private sanitize(stack: ItemStack | null): ItemStack | null {
    if (!stack || !Number.isFinite(stack.count) || stack.count <= 0) return null;
    const def = getItem(stack.id);
    if (!def) return null;
    return {
      id: stack.id,
      count: Math.min(def.maxStack, Math.floor(stack.count)),
      durability: stack.durability !== undefined ? Math.max(0, Math.floor(stack.durability)) : def.maxDurability,
      maxDurability: stack.maxDurability ?? def.maxDurability,
    };
  }

  getSelected(): ItemStack | null {
    return this.hotbar[this.selectedSlot] ?? null;
  }

  selectSlot(idx: number): void {
    if (idx < 0 || idx >= HOTBAR_SIZE) return;
    this.selectedSlot = idx;
    this.onChange?.();
  }

  getSlot(ref: InventorySlotRef): ItemStack | null {
    if (ref.group === 'hotbar') return this.hotbar[ref.index] ?? null;
    if (ref.group === 'main') return this.main[ref.index] ?? null;
    return this.armor[ref.slot];
  }

  setSlot(ref: InventorySlotRef, stack: ItemStack | null): void {
    const clean = this.sanitize(stack);
    if (ref.group === 'hotbar') this.hotbar[ref.index] = clean;
    else if (ref.group === 'main') this.main[ref.index] = clean;
    else this.armor[ref.slot] = clean;
    this.onChange?.();
  }

  /**
   * Adds items safely across stacks, hotbar first then main inventory.
   * Returns leftover count that didn't fit.
   */
  addItem(id: string, count: number): number {
    const def = getItem(id);
    if (!def || count <= 0 || !Number.isFinite(count)) return Math.max(0, count);
    let remaining = Math.floor(count);

    const arrays = [this.hotbar, this.main];
    // 1. Fill existing stacks
    if (def.maxStack > 1) {
      for (const arr of arrays) {
        for (let i = 0; i < arr.length && remaining > 0; i++) {
          const s = arr[i];
          if (s && s.id === id && s.count < def.maxStack) {
            const take = Math.min(remaining, def.maxStack - s.count);
            s.count += take;
            remaining -= take;
          }
        }
      }
    }
    // 2. Fill empty slots
    for (const arr of arrays) {
      for (let i = 0; i < arr.length && remaining > 0; i++) {
        if (!arr[i]) {
          const take = Math.min(remaining, def.maxStack);
          arr[i] = this.sanitize({ id, count: take, durability: def.maxDurability, maxDurability: def.maxDurability });
          remaining -= take;
        }
      }
    }
    this.onChange?.();
    return remaining;
  }

  countItem(id: string): number {
    let total = 0;
    for (const s of this.hotbar) if (s && s.id === id) total += s.count;
    for (const s of this.main) if (s && s.id === id) total += s.count;
    return total;
  }

  hasItem(id: string, amount: number): boolean {
    return amount > 0 && this.countItem(id) >= amount;
  }

  /**
   * Atomically removes items only if sufficient quantity exists (prevents partial loss & negatives).
   */
  consumeItem(id: string, amount: number): boolean {
    const need = Math.floor(amount);
    if (need <= 0 || !this.hasItem(id, need)) return false;
    let remaining = need;
    const arrays = [this.main, this.hotbar]; // consume main inventory first
    for (const arr of arrays) {
      for (let i = 0; i < arr.length && remaining > 0; i++) {
        const s = arr[i];
        if (!s || s.id !== id) continue;
        const take = Math.min(remaining, s.count);
        s.count -= take;
        remaining -= take;
        if (s.count <= 0) arr[i] = null;
      }
    }
    this.onChange?.();
    return true;
  }

  consumeSelected(amount = 1): boolean {
    const s = this.hotbar[this.selectedSlot];
    if (!s || s.count < amount) return false;
    s.count -= amount;
    if (s.count <= 0) this.hotbar[this.selectedSlot] = null;
    this.onChange?.();
    return true;
  }

  damageSelectedTool(amount = 1): boolean {
    const s = this.hotbar[this.selectedSlot];
    if (!s || s.durability === undefined) return false;
    s.durability = Math.max(0, s.durability - amount);
    const broke = s.durability <= 0;
    if (broke) this.hotbar[this.selectedSlot] = null;
    this.onChange?.();
    return broke;
  }

  swapOrMerge(from: InventorySlotRef, to: InventorySlotRef): void {
    const a = this.getSlot(from);
    const b = this.getSlot(to);
    if (from.group === to.group && ('index' in from && 'index' in to ? from.index === to.index : false)) return;
    if (!a && !b) return;

    // Validate armor slot rules
    if (to.group === 'armor' && a) {
      const def = getItem(a.id);
      if (!def || def.armorSlot !== to.slot) return;
    }
    if (from.group === 'armor' && b) {
      const def = getItem(b.id);
      if (!def || def.armorSlot !== from.slot) return;
    }

    if (a && b && a.id === b.id) {
      const def = getItem(a.id);
      if (def && def.maxStack > 1 && b.count < def.maxStack) {
        const move = Math.min(a.count, def.maxStack - b.count);
        b.count += move;
        a.count -= move;
        if (a.count <= 0) this.setSlot(from, null);
        this.onChange?.();
        return;
      }
    }
    this.setSlot(from, b);
    this.setSlot(to, a);
  }

  splitHalf(ref: InventorySlotRef): boolean {
    const s = this.getSlot(ref);
    if (!s || s.count < 2) return false;
    const half = Math.floor(s.count / 2);
    const emptyIdx = this.main.findIndex((x) => !x);
    if (emptyIdx === -1) return false;
    s.count -= half;
    this.main[emptyIdx] = this.sanitize({ id: s.id, count: half });
    this.onChange?.();
    return true;
  }

  sortMain(): void {
    const items = this.main.filter((x): x is ItemStack => !!x);
    const merged = new Map<string, number>();
    const nonStack: ItemStack[] = [];
    for (const s of items) {
      const def = getItem(s.id);
      if (def && def.maxStack > 1) merged.set(s.id, (merged.get(s.id) ?? 0) + s.count);
      else nonStack.push(s);
    }
    const next: (ItemStack | null)[] = new Array(MAIN_INV_SIZE).fill(null);
    let idx = 0;
    const keys = Array.from(merged.keys()).sort();
    for (const k of keys) {
      const def = getItem(k)!;
      let rem = merged.get(k)!;
      while (rem > 0 && idx < MAIN_INV_SIZE) {
        const take = Math.min(rem, def.maxStack);
        next[idx++] = { id: k, count: take };
        rem -= take;
      }
    }
    for (const ns of nonStack) {
      if (idx < MAIN_INV_SIZE) next[idx++] = ns;
    }
    this.main = next;
    this.onChange?.();
  }

  getTotalDefense(): number {
    let def = 0;
    for (const s of Object.values(this.armor)) {
      if (s) def += getItem(s.id)?.defense ?? 0;
    }
    return def;
  }

  loadStarterKit(creative: boolean): void {
    this.hotbar.fill(null);
    this.main.fill(null);
    this.armor = { helmet: null, chest: null, legs: null, boots: null };
    if (creative) {
      this.hotbar[0] = this.sanitize({ id: 'planks', count: 64 });
      this.hotbar[1] = this.sanitize({ id: 'stone', count: 64 });
      this.hotbar[2] = this.sanitize({ id: 'bricks', count: 64 });
      this.hotbar[3] = this.sanitize({ id: 'glass', count: 64 });
      this.hotbar[4] = this.sanitize({ id: 'concrete_teal', count: 64 });
      this.hotbar[5] = this.sanitize({ id: 'concrete_amber', count: 64 });
      this.hotbar[6] = this.sanitize({ id: 'lamp_on', count: 64 });
      this.hotbar[7] = this.sanitize({ id: 'door', count: 64 });
      this.hotbar[8] = this.sanitize({ id: 'crystal_block', count: 64 });
    } else {
      this.hotbar[0] = this.sanitize({ id: 'wood_pickaxe', count: 1 });
      this.hotbar[1] = this.sanitize({ id: 'wood_axe', count: 1 });
      this.hotbar[2] = this.sanitize({ id: 'wood_sword', count: 1 });
      this.hotbar[3] = this.sanitize({ id: 'torch', count: 8 });
      this.hotbar[4] = this.sanitize({ id: 'apple', count: 5 });
      this.hotbar[5] = this.sanitize({ id: 'planks', count: 16 });
      this.hotbar[6] = this.sanitize({ id: 'cobblestone', count: 12 });
    }
    this.selectedSlot = 0;
    this.onChange?.();
  }

  serialize() {
    return {
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      inventory: this.main.map((s) => (s ? { ...s } : null)),
      armor: {
        helmet: this.armor.helmet ? { ...this.armor.helmet } : null,
        chest: this.armor.chest ? { ...this.armor.chest } : null,
        legs: this.armor.legs ? { ...this.armor.legs } : null,
        boots: this.armor.boots ? { ...this.armor.boots } : null,
      },
      selectedSlot: this.selectedSlot,
    };
  }

  deserialize(data: { hotbar: (ItemStack | null)[]; inventory: (ItemStack | null)[]; armor?: Inventory['armor']; selectedSlot?: number }): void {
    this.hotbar = new Array(HOTBAR_SIZE).fill(null);
    this.main = new Array(MAIN_INV_SIZE).fill(null);
    for (let i = 0; i < Math.min(HOTBAR_SIZE, data.hotbar?.length ?? 0); i++) {
      this.hotbar[i] = this.sanitize(data.hotbar[i]);
    }
    for (let i = 0; i < Math.min(MAIN_INV_SIZE, data.inventory?.length ?? 0); i++) {
      this.main[i] = this.sanitize(data.inventory[i]);
    }
    if (data.armor) {
      this.armor = {
        helmet: this.sanitize(data.armor.helmet),
        chest: this.sanitize(data.armor.chest),
        legs: this.sanitize(data.armor.legs),
        boots: this.sanitize(data.armor.boots),
      };
    }
    this.selectedSlot = Math.max(0, Math.min(HOTBAR_SIZE - 1, data.selectedSlot ?? 0));
    this.onChange?.();
  }
}
