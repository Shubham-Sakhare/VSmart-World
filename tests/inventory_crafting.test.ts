import { describe, expect, it } from 'vitest';
import { canCraft, craftRecipe, findSmeltRecipe, RECIPES } from '../src/gameplay/CraftingSystem';
import { Inventory } from '../src/gameplay/Inventory';

describe('Inventory & Crafting Validation', () => {
  it('stacks items up to maxStack without exceeding limits or duplicating', () => {
    const inv = new Inventory();
    const left1 = inv.addItem('planks', 50);
    const left2 = inv.addItem('planks', 30);
    expect(left1).toBe(0);
    expect(left2).toBe(0);
    expect(inv.countItem('planks')).toBe(80);
    expect(inv.hotbar[0]?.count).toBe(64);
    expect(inv.hotbar[1]?.count).toBe(16);
  });

  it('prevents negative quantities and partial consumption', () => {
    const inv = new Inventory();
    inv.addItem('iron_ingot', 2);
    expect(inv.consumeItem('iron_ingot', 5)).toBe(false);
    expect(inv.countItem('iron_ingot')).toBe(2);
    expect(inv.consumeItem('iron_ingot', -3)).toBe(false);
    expect(inv.consumeItem('iron_ingot', 2)).toBe(true);
    expect(inv.countItem('iron_ingot')).toBe(0);
  });

  it('splits stacks and sorts main inventory cleanly', () => {
    const inv = new Inventory();
    inv.setSlot({ group: 'main', index: 0 }, { id: 'stone', count: 10 });
    expect(inv.splitHalf({ group: 'main', index: 0 })).toBe(true);
    expect(inv.countItem('stone')).toBe(10);
    inv.sortMain();
    expect(inv.main[0]?.id).toBe('stone');
    expect(inv.main[0]?.count).toBe(10);
    expect(inv.main[1]).toBeNull();
  });

  it('validates crafting recipes and bench requirements atomically', () => {
    const inv = new Inventory();
    const planksRec = RECIPES.find((r) => r.id === 'planks_from_wood')!;
    const ironPickRec = RECIPES.find((r) => r.id === 'iron_pickaxe')!;

    inv.addItem('wood_log', 1);
    expect(canCraft(planksRec, inv, false)).toBe(true);
    expect(craftRecipe(planksRec, inv, false)).toBe(true);
    expect(inv.countItem('wood_log')).toBe(0);
    expect(inv.countItem('planks')).toBe(4);

    inv.addItem('iron_ingot', 3);
    inv.addItem('stick', 2);
    expect(canCraft(ironPickRec, inv, false)).toBe(false);
    expect(canCraft(ironPickRec, inv, true)).toBe(true);
    expect(craftRecipe(ironPickRec, inv, true)).toBe(true);
    expect(inv.countItem('iron_pickaxe')).toBe(1);
    expect(inv.countItem('iron_ingot')).toBe(0);
  });

  it('finds valid furnace smelting recipes', () => {
    expect(findSmeltRecipe('raw_iron')?.output).toBe('iron_ingot');
    expect(findSmeltRecipe('sand')?.output).toBe('glass');
    expect(findSmeltRecipe('cobblestone')?.output).toBe('stone');
  });
});
