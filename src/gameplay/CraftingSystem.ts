import type { Inventory } from './Inventory';

export interface RecipeDef {
  id: string;
  category: 'basics' | 'tools' | 'building' | 'armor' | 'food';
  output: { id: string; count: number };
  ingredients: Array<{ id: string; count: number }>;
  requiresBench?: boolean;
}

export interface SmeltRecipe {
  input: string;
  output: string;
  duration: number;
}

export const RECIPES: RecipeDef[] = [
  // Basics
  { id: 'planks_from_wood', category: 'basics', output: { id: 'planks', count: 4 }, ingredients: [{ id: 'wood_log', count: 1 }] },
  { id: 'planks_from_pine', category: 'basics', output: { id: 'planks', count: 4 }, ingredients: [{ id: 'pine_log', count: 1 }] },
  { id: 'sticks', category: 'basics', output: { id: 'stick', count: 4 }, ingredients: [{ id: 'planks', count: 2 }] },
  { id: 'torch', category: 'basics', output: { id: 'torch', count: 4 }, ingredients: [{ id: 'stick', count: 1 }, { id: 'coal', count: 1 }] },
  { id: 'crafting_table', category: 'basics', output: { id: 'crafting_table', count: 1 }, ingredients: [{ id: 'planks', count: 4 }] },
  { id: 'furnace', category: 'basics', output: { id: 'furnace', count: 1 }, ingredients: [{ id: 'cobblestone', count: 8 }] },
  { id: 'chest', category: 'basics', output: { id: 'chest', count: 1 }, ingredients: [{ id: 'planks', count: 8 }] },
  { id: 'bed', category: 'basics', output: { id: 'bed', count: 1 }, ingredients: [{ id: 'wool', count: 2 }, { id: 'planks', count: 3 }] },
  { id: 'door', category: 'basics', output: { id: 'door', count: 2 }, ingredients: [{ id: 'planks', count: 4 }] },
  { id: 'fence', category: 'basics', output: { id: 'fence', count: 4 }, ingredients: [{ id: 'planks', count: 2 }, { id: 'stick', count: 2 }] },
  { id: 'ladder', category: 'basics', output: { id: 'ladder', count: 4 }, ingredients: [{ id: 'stick', count: 6 }] },
  { id: 'arrow', category: 'basics', output: { id: 'arrow', count: 6 }, ingredients: [{ id: 'stick', count: 2 }, { id: 'cobblestone', count: 1 }] },
  // Building
  { id: 'bricks', category: 'building', output: { id: 'bricks', count: 4 }, ingredients: [{ id: 'clay', count: 4 }, { id: 'sand', count: 1 }] },
  { id: 'window', category: 'building', output: { id: 'window', count: 4 }, ingredients: [{ id: 'glass', count: 2 }, { id: 'planks', count: 2 }] },
  { id: 'stairs', category: 'building', output: { id: 'stairs', count: 4 }, ingredients: [{ id: 'cobblestone', count: 4 }] },
  { id: 'tiles', category: 'building', output: { id: 'tiles', count: 4 }, ingredients: [{ id: 'cobblestone', count: 2 }, { id: 'sand', count: 2 }] },
  { id: 'concrete_white', category: 'building', output: { id: 'concrete_white', count: 4 }, ingredients: [{ id: 'sand', count: 2 }, { id: 'gravel', count: 2 }] },
  { id: 'concrete_teal', category: 'building', output: { id: 'concrete_teal', count: 4 }, ingredients: [{ id: 'concrete_white', count: 4 }, { id: 'flower_teal', count: 1 }] },
  { id: 'concrete_amber', category: 'building', output: { id: 'concrete_amber', count: 4 }, ingredients: [{ id: 'concrete_white', count: 4 }, { id: 'flower_gold', count: 1 }] },
  { id: 'lamp_off', category: 'building', output: { id: 'lamp_off', count: 2 }, ingredients: [{ id: 'glass', count: 2 }, { id: 'torch', count: 1 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'switch_off', category: 'building', output: { id: 'switch_off', count: 2 }, ingredients: [{ id: 'cobblestone', count: 2 }, { id: 'copper_ingot', count: 1 }] },
  { id: 'crystal_block', category: 'building', output: { id: 'crystal_block', count: 2 }, ingredients: [{ id: 'star_crystal', count: 2 }, { id: 'glass', count: 2 }] },
  // Tools & Weapons
  { id: 'wood_pickaxe', category: 'tools', output: { id: 'wood_pickaxe', count: 1 }, ingredients: [{ id: 'planks', count: 3 }, { id: 'stick', count: 2 }] },
  { id: 'wood_axe', category: 'tools', output: { id: 'wood_axe', count: 1 }, ingredients: [{ id: 'planks', count: 3 }, { id: 'stick', count: 2 }] },
  { id: 'wood_sword', category: 'tools', output: { id: 'wood_sword', count: 1 }, ingredients: [{ id: 'planks', count: 2 }, { id: 'stick', count: 1 }] },
  { id: 'stone_pickaxe', category: 'tools', output: { id: 'stone_pickaxe', count: 1 }, ingredients: [{ id: 'cobblestone', count: 3 }, { id: 'stick', count: 2 }] },
  { id: 'stone_axe', category: 'tools', output: { id: 'stone_axe', count: 1 }, ingredients: [{ id: 'cobblestone', count: 3 }, { id: 'stick', count: 2 }] },
  { id: 'stone_shovel', category: 'tools', output: { id: 'stone_shovel', count: 1 }, ingredients: [{ id: 'cobblestone', count: 1 }, { id: 'stick', count: 2 }] },
  { id: 'stone_sword', category: 'tools', output: { id: 'stone_sword', count: 1 }, ingredients: [{ id: 'cobblestone', count: 2 }, { id: 'stick', count: 1 }] },
  { id: 'iron_pickaxe', category: 'tools', output: { id: 'iron_pickaxe', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 3 }, { id: 'stick', count: 2 }], requiresBench: true },
  { id: 'iron_axe', category: 'tools', output: { id: 'iron_axe', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 3 }, { id: 'stick', count: 2 }], requiresBench: true },
  { id: 'iron_sword', category: 'tools', output: { id: 'iron_sword', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'stick', count: 1 }], requiresBench: true },
  { id: 'iron_hammer', category: 'tools', output: { id: 'iron_hammer', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 4 }, { id: 'stick', count: 2 }], requiresBench: true },
  { id: 'gold_pickaxe', category: 'tools', output: { id: 'gold_pickaxe', count: 1 }, ingredients: [{ id: 'gold_ingot', count: 3 }, { id: 'stick', count: 2 }], requiresBench: true },
  { id: 'aether_pickaxe', category: 'tools', output: { id: 'aether_pickaxe', count: 1 }, ingredients: [{ id: 'aether_diamond', count: 3 }, { id: 'stick', count: 2 }], requiresBench: true },
  { id: 'aether_sword', category: 'tools', output: { id: 'aether_sword', count: 1 }, ingredients: [{ id: 'aether_diamond', count: 2 }, { id: 'star_crystal', count: 1 }, { id: 'stick', count: 1 }], requiresBench: true },
  { id: 'scout_bow', category: 'tools', output: { id: 'scout_bow', count: 1 }, ingredients: [{ id: 'stick', count: 3 }, { id: 'string', count: 3 }] },
  // Armor
  { id: 'leather_helmet', category: 'armor', output: { id: 'leather_helmet', count: 1 }, ingredients: [{ id: 'leather', count: 4 }] },
  { id: 'leather_chest', category: 'armor', output: { id: 'leather_chest', count: 1 }, ingredients: [{ id: 'leather', count: 6 }] },
  { id: 'iron_helmet', category: 'armor', output: { id: 'iron_helmet', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 4 }], requiresBench: true },
  { id: 'iron_chest', category: 'armor', output: { id: 'iron_chest', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 6 }], requiresBench: true },
  { id: 'iron_legs', category: 'armor', output: { id: 'iron_legs', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 5 }], requiresBench: true },
  { id: 'iron_boots', category: 'armor', output: { id: 'iron_boots', count: 1 }, ingredients: [{ id: 'iron_ingot', count: 3 }], requiresBench: true },
  { id: 'aether_chest', category: 'armor', output: { id: 'aether_chest', count: 1 }, ingredients: [{ id: 'aether_diamond', count: 5 }, { id: 'star_crystal', count: 2 }], requiresBench: true },
  // Food / Potions
  { id: 'bread', category: 'food', output: { id: 'bread', count: 2 }, ingredients: [{ id: 'berry', count: 4 }] },
  { id: 'health_elixir', category: 'food', output: { id: 'health_elixir', count: 1 }, ingredients: [{ id: 'berry', count: 3 }, { id: 'star_crystal', count: 1 }] },
];

export const SMELT_RECIPES: SmeltRecipe[] = [
  { input: 'raw_iron', output: 'iron_ingot', duration: 6 },
  { input: 'raw_copper', output: 'copper_ingot', duration: 5 },
  { input: 'raw_gold', output: 'gold_ingot', duration: 7 },
  { input: 'sand', output: 'glass', duration: 4 },
  { input: 'cobblestone', output: 'stone', duration: 4 },
  { input: 'raw_meat', output: 'cooked_meat', duration: 4 },
  { input: 'wood_log', output: 'coal', duration: 5 },
];

export function canCraft(recipe: RecipeDef, inv: Inventory, hasBench: boolean): boolean {
  if (recipe.requiresBench && !hasBench) return false;
  for (const ing of recipe.ingredients) {
    if (!inv.hasItem(ing.id, ing.count)) return false;
  }
  return true;
}

/**
 * Validated atomic crafting transaction.
 * Never consumes ingredients if validation fails.
 */
export function craftRecipe(recipe: RecipeDef, inv: Inventory, hasBench: boolean): boolean {
  if (!canCraft(recipe, inv, hasBench)) return false;
  // Consume all ingredients atomically (already verified above)
  for (const ing of recipe.ingredients) {
    if (!inv.consumeItem(ing.id, ing.count)) return false;
  }
  inv.addItem(recipe.output.id, recipe.output.count);
  return true;
}

export function findSmeltRecipe(inputId: string): SmeltRecipe | undefined {
  return SMELT_RECIPES.find((r) => r.input === inputId);
}
