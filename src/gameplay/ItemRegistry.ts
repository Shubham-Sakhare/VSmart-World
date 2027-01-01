import { BLOCK_LIST, BlockId } from '../world/BlockRegistry';
import type { ToolKind } from '../world/BlockRegistry';

export type ItemCategory = 'block' | 'tool' | 'weapon' | 'armor' | 'food' | 'material';
export type ArmorSlot = 'helmet' | 'chest' | 'legs' | 'boots';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  maxStack: number;
  blockId?: number;
  toolKind?: ToolKind;
  toolTier?: number; // 1=wood,2=stone,3=iron,4=gold,5=aether
  miningSpeed?: number;
  damage?: number;
  maxDurability?: number;
  armorSlot?: ArmorSlot;
  defense?: number;
  hungerRestore?: number;
  healthRestore?: number;
  fuelSeconds?: number;
  color: string;
  iconGlyph?: string;
}

const ITEMS: ItemDef[] = [];

// Register every placeable block as an item
for (const b of BLOCK_LIST) {
  if (b.id === BlockId.AIR || b.id === BlockId.BEDROCK || b.id === BlockId.WATER || b.id === BlockId.DOOR_OPEN || b.id === BlockId.SWITCH_ON || b.id === BlockId.LAMP_ON) {
    continue;
  }
  ITEMS.push({
    id: b.key,
    name: b.name,
    category: 'block',
    maxStack: 64,
    blockId: b.id,
    color: b.color,
    fuelSeconds: b.flammable ? 12 : undefined,
  });
}

// Materials
const MATERIALS: ItemDef[] = [
  { id: 'stick', name: 'Timber Stick', category: 'material', maxStack: 64, color: '#9c6e42', iconGlyph: 'stick', fuelSeconds: 5 },
  { id: 'coal', name: 'Coal Chunk', category: 'material', maxStack: 64, color: '#333840', iconGlyph: 'ore', fuelSeconds: 40 },
  { id: 'raw_iron', name: 'Raw Iron', category: 'material', maxStack: 64, color: '#c4a48a', iconGlyph: 'ore' },
  { id: 'iron_ingot', name: 'Iron Ingot', category: 'material', maxStack: 64, color: '#d5dde4', iconGlyph: 'ingot' },
  { id: 'raw_copper', name: 'Raw Copper', category: 'material', maxStack: 64, color: '#d47c4e', iconGlyph: 'ore' },
  { id: 'copper_ingot', name: 'Copper Ingot', category: 'material', maxStack: 64, color: '#e68c5c', iconGlyph: 'ingot' },
  { id: 'raw_gold', name: 'Raw Gold', category: 'material', maxStack: 64, color: '#e6b83e', iconGlyph: 'ore' },
  { id: 'gold_ingot', name: 'Gold Ingot', category: 'material', maxStack: 64, color: '#ffd354', iconGlyph: 'ingot' },
  { id: 'aether_diamond', name: 'Aether Diamond', category: 'material', maxStack: 64, color: '#3ee4f2', iconGlyph: 'gem' },
  { id: 'star_crystal', name: 'Star Crystal', category: 'material', maxStack: 64, color: '#45f5c6', iconGlyph: 'gem' },
  { id: 'leather', name: 'Tanned Hide', category: 'material', maxStack: 64, color: '#9c653a', iconGlyph: 'hide' },
  { id: 'wool', name: 'Soft Wool', category: 'material', maxStack: 64, color: '#eef2f5', iconGlyph: 'wool' },
  { id: 'string', name: 'Woven Fiber', category: 'material', maxStack: 64, color: '#d8dcd9', iconGlyph: 'stick' },
  { id: 'arrow', name: 'Scout Arrow', category: 'material', maxStack: 64, color: '#cfd8dc', iconGlyph: 'arrow' },
  { id: 'ember_shard', name: 'Ember Shard', category: 'material', maxStack: 64, color: '#ff8a47', iconGlyph: 'gem' },
  { id: 'frost_essence', name: 'Frost Essence', category: 'material', maxStack: 64, color: '#9ae6ff', iconGlyph: 'gem' },
  { id: 'coin_pouch', name: 'Explorer Relic', category: 'material', maxStack: 64, color: '#f5c242', iconGlyph: 'coin' },
];
ITEMS.push(...MATERIALS);

// Foods
const FOODS: ItemDef[] = [
  { id: 'apple', name: 'Meadow Apple', category: 'food', maxStack: 32, hungerRestore: 18, healthRestore: 6, color: '#e34e4e', iconGlyph: 'apple' },
  { id: 'berry', name: 'Wild Berries', category: 'food', maxStack: 32, hungerRestore: 10, healthRestore: 4, color: '#d63e6c', iconGlyph: 'berry' },
  { id: 'raw_meat', name: 'Raw Cutlet', category: 'food', maxStack: 32, hungerRestore: 12, healthRestore: 2, color: '#cf6d6b', iconGlyph: 'meat' },
  { id: 'cooked_meat', name: 'Roasted Feast', category: 'food', maxStack: 32, hungerRestore: 38, healthRestore: 16, color: '#9e5332', iconGlyph: 'meat' },
  { id: 'bread', name: 'Hearth Loaf', category: 'food', maxStack: 32, hungerRestore: 28, healthRestore: 10, color: '#d99e4e', iconGlyph: 'bread' },
  { id: 'fish', name: 'Grilled River Fish', category: 'food', maxStack: 32, hungerRestore: 26, healthRestore: 12, color: '#6cb2cf', iconGlyph: 'fish' },
  { id: 'health_elixir', name: 'Vital Elixir', category: 'food', maxStack: 16, hungerRestore: 10, healthRestore: 55, color: '#45e0a8', iconGlyph: 'gem' },
];
ITEMS.push(...FOODS);

// Tools & Weapons across 5 tiers
const TIERS: Array<{ key: string; name: string; tier: number; speed: number; dmg: number; dur: number; color: string }> = [
  { key: 'wood', name: 'Timber', tier: 1, speed: 2.0, dmg: 3, dur: 65, color: '#b58450' },
  { key: 'stone', name: 'Stone', tier: 2, speed: 3.4, dmg: 5, dur: 140, color: '#959ea8' },
  { key: 'iron', name: 'Iron', tier: 3, speed: 5.2, dmg: 7, dur: 280, color: '#dce4ea' },
  { key: 'gold', name: 'Sun-Gold', tier: 4, speed: 7.4, dmg: 8, dur: 180, color: '#f5c642' },
  { key: 'aether', name: 'Aether', tier: 5, speed: 9.0, dmg: 12, dur: 650, color: '#42e8e0' },
];

for (const t of TIERS) {
  ITEMS.push(
    { id: `${t.key}_pickaxe`, name: `${t.name} Pickaxe`, category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: t.tier, miningSpeed: t.speed, damage: t.dmg * 0.65, maxDurability: t.dur, color: t.color, iconGlyph: 'pickaxe' },
    { id: `${t.key}_axe`, name: `${t.name} Axe`, category: 'tool', maxStack: 1, toolKind: 'axe', toolTier: t.tier, miningSpeed: t.speed, damage: t.dmg * 0.85, maxDurability: t.dur, color: t.color, iconGlyph: 'axe' },
    { id: `${t.key}_shovel`, name: `${t.name} Shovel`, category: 'tool', maxStack: 1, toolKind: 'shovel', toolTier: t.tier, miningSpeed: t.speed, damage: t.dmg * 0.55, maxDurability: t.dur, color: t.color, iconGlyph: 'shovel' },
    { id: `${t.key}_sword`, name: `${t.name} Blade`, category: 'weapon', maxStack: 1, toolKind: 'sword', toolTier: t.tier, miningSpeed: 1.5, damage: t.dmg + 2, maxDurability: t.dur, color: t.color, iconGlyph: 'sword' },
    { id: `${t.key}_hammer`, name: `${t.name} Hammer`, category: 'tool', maxStack: 1, toolKind: 'pickaxe', toolTier: t.tier, miningSpeed: t.speed * 0.85, damage: t.dmg + 1, maxDurability: Math.round(t.dur * 1.25), color: t.color, iconGlyph: 'hammer' },
  );
}

// Ranged weapon
ITEMS.push({
  id: 'scout_bow',
  name: 'Ranger Bow',
  category: 'weapon',
  maxStack: 1,
  toolKind: 'none',
  damage: 9,
  maxDurability: 220,
  color: '#a67442',
  iconGlyph: 'bow',
});

// Armor sets (Leather, Iron, Gold, Aether)
const ARMOR_TIERS: Array<{ key: string; name: string; def: number; dur: number; color: string }> = [
  { key: 'leather', name: 'Hide', def: 2, dur: 90, color: '#9c653a' },
  { key: 'iron', name: 'Iron', def: 4, dur: 220, color: '#cbd6e0' },
  { key: 'gold', name: 'Gold', def: 5, dur: 170, color: '#f5c642' },
  { key: 'aether', name: 'Aether', def: 7, dur: 420, color: '#42e8e0' },
];
const SLOTS: Array<{ slot: ArmorSlot; label: string; mult: number }> = [
  { slot: 'helmet', label: 'Helm', mult: 0.8 },
  { slot: 'chest', label: 'Vest', mult: 1.4 },
  { slot: 'legs', label: 'Greaves', mult: 1.1 },
  { slot: 'boots', label: 'Boots', mult: 0.7 },
];
for (const a of ARMOR_TIERS) {
  for (const s of SLOTS) {
    ITEMS.push({
      id: `${a.key}_${s.slot}`,
      name: `${a.name} ${s.label}`,
      category: 'armor',
      maxStack: 1,
      armorSlot: s.slot,
      defense: Math.max(1, Math.round(a.def * s.mult)),
      maxDurability: a.dur,
      color: a.color,
      iconGlyph: 'armor',
    });
  }
}

export const ITEM_LIST = ITEMS;
export const ITEM_BY_ID = new Map<string, ItemDef>();
for (const item of ITEMS) ITEM_BY_ID.set(item.id, item);

export function getItem(id: string | undefined | null): ItemDef | undefined {
  if (!id) return undefined;
  return ITEM_BY_ID.get(id);
}
