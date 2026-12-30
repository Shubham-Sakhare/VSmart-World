package com.example.model

/**
 * Full Minecraft-style resource gathering, smelting, tool progression, and
 * multi-stage kid-safe sci-fi Blaster equipment crafting system for Vsmart World.
 */
enum class CraftCategory(val label: String) {
    BASICS("Basics"),
    SMELT("Smelt"),
    TOOLS("Tools"),
    PARTS("Parts"),
    BLASTERS("Blasters"),
    AMMO("Ammo")
}

enum class ItemKind {
    MATERIAL,
    COMPONENT,
    TOOL,
    BLASTER,
    AMMO
}

enum class ToolRole {
    NONE,
    PICKAXE,
    AXE,
    SHOVEL,
    BLASTER
}

enum class ItemId(
    val label: String,
    val shortName: String,
    val kind: ItemKind,
    val accentColor: Int,
    val description: String,
    val role: ToolRole = ToolRole.NONE,
    val tier: Int = 0,
    val maxDurability: Int = 0,
    val handleColor: Int = 0x8F5A30,
    val headColor: Int = 0x9AA5B4
) {
    // Raw gathered materials
    WOOD_LOG("Timber Log", "Wood", ItemKind.MATERIAL, 0x8F5A30, "Chop trees to collect logs"),
    STONE("Cobble Stone", "Stone", ItemKind.MATERIAL, 0x8E98A6, "Mine stone hills & cliffs"),
    DIRT("Warm Soil", "Soil", ItemKind.MATERIAL, 0x996B43, "Dig ground for soil"),
    SAND("Sunny Sand", "Sand", ItemKind.MATERIAL, 0xF5D98E, "Dig beaches & ponds"),
    COAL("Fuel Coal", "Coal", ItemKind.MATERIAL, 0x3A414C, "Smelting fuel & energy"),
    RAW_IRON("Raw Iron Ore", "Iron Ore", ItemKind.MATERIAL, 0xB89A82, "Needs Stone+ Pickaxe"),
    RAW_COPPER("Raw Copper", "Copper", ItemKind.MATERIAL, 0xD97D45, "Mine orange ore veins"),
    RAW_GOLD("Raw Gold Ore", "Gold Ore", ItemKind.MATERIAL, 0xFFD23F, "Rare yellow ore veins"),
    CRYSTAL_SHARD("Magic Crystal", "Crystal", ItemKind.MATERIAL, 0x40F7FF, "Mine glowing teal veins"),
    FIBER("Leaf Fiber", "Fiber", ItemKind.MATERIAL, 0x47C955, "Harvest leaves & wheat"),
    FLINT("Sharp Flint", "Flint", ItemKind.MATERIAL, 0x5C626E, "Found in dark flint rock"),

    // Basics & Smelted Intermediates
    PLANKS("Honey Planks", "Planks", ItemKind.COMPONENT, 0xD9A162, "Refined building wood"),
    STICK("Wood Stick", "Stick", ItemKind.COMPONENT, 0xB8844F, "Handle for all tools"),
    IRON_INGOT("Iron Ingot", "Iron", ItemKind.COMPONENT, 0xD8E0EB, "Smelted strong metal"),
    COPPER_INGOT("Copper Ingot", "Copper+", ItemKind.COMPONENT, 0xE68A4E, "Conductive tube metal"),
    GOLD_INGOT("Gold Ingot", "Gold", ItemKind.COMPONENT, 0xFFD94A, "High-power conductor"),
    GLASS_PANE("Crystal Glass", "Glass", ItemKind.COMPONENT, 0xA8ECFF, "Smelted clear lens glass"),
    STEEL_PLATE("Alloy Plate", "Plate", ItemKind.COMPONENT, 0x8BA0B8, "Reinforced blaster armor"),
    WIRE_COIL("Copper Coil", "Coil", ItemKind.COMPONENT, 0xFF9642, "Energy circuit wiring"),
    GEAR_PART("Machined Gear", "Gear", ItemKind.COMPONENT, 0xB0BAC7, "Precision mechanical gear"),

    // Multi-stage Blaster Equipment Parts (collect lots & assemble!)
    BARREL_TUBE("Barrel Tube", "Barrel", ItemKind.COMPONENT, 0x627D98, "Alloy tube for energy bolts"),
    TRIGGER_SPRING("Trigger Spring", "Spring", ItemKind.COMPONENT, 0xFF7A45, "Precision firing mechanism"),
    POWER_BATTERY("Power Battery", "Battery", ItemKind.COMPONENT, 0x3DF5E0, "High-capacity energy pack"),
    OPTICAL_SCOPE("Optical Scope", "Scope", ItemKind.COMPONENT, 0x57B8FF, "Zoom crystal sight lens"),
    ENERGY_GRIP("Stabilizer Grip", "Grip", ItemKind.COMPONENT, 0xA36841, "Balanced non-slip handle"),
    PLASMA_CORE("Plasma Core", "Core", ItemKind.COMPONENT, 0xC65BFF, "Mythic star-energy reactor"),

    // Craftable Ammo
    ENERGY_CELL("Energy Cell", "Ammo", ItemKind.AMMO, 0x3DF5E0, "Recharge ammo for Blasters"),

    // Minecraft-style Tools (Wood -> Stone -> Iron -> Crystal)
    WOOD_PICKAXE("Wood Pickaxe", "W.Pick", ItemKind.TOOL, 0xC9955B, "Fast starter stone miner", ToolRole.PICKAXE, 1, 45, 0x8F5A30, 0xC9955B),
    STONE_PICKAXE("Stone Pickaxe", "S.Pick", ItemKind.TOOL, 0x929CAB, "Mines Iron & Copper Ore!", ToolRole.PICKAXE, 2, 85, 0x8F5A30, 0x929CAB),
    IRON_PICKAXE("Iron Pickaxe", "I.Pick", ItemKind.TOOL, 0xE2EAF2, "Mines Gold & Crystal Ore!", ToolRole.PICKAXE, 3, 150, 0x7A4B28, 0xE2EAF2),
    CRYSTAL_PICKAXE("Crystal Pick", "C.Pick", ItemKind.TOOL, 0x40F7FF, "Ultra-fast mega miner!", ToolRole.PICKAXE, 4, 280, 0x3D4C63, 0x40F7FF),

    WOOD_AXE("Wood Axe", "W.Axe", ItemKind.TOOL, 0xC9955B, "Chops timber faster", ToolRole.AXE, 1, 45, 0x8F5A30, 0xC9955B),
    STONE_AXE("Stone Axe", "S.Axe", ItemKind.TOOL, 0x929CAB, "Double log chance on chop!", ToolRole.AXE, 2, 90, 0x8F5A30, 0x929CAB),
    IRON_AXE("Iron Axe", "I.Axe", ItemKind.TOOL, 0xE2EAF2, "Master lumberjack axe!", ToolRole.AXE, 3, 160, 0x7A4B28, 0xE2EAF2),

    WOOD_SHOVEL("Wood Shovel", "W.Shov", ItemKind.TOOL, 0xC9955B, "Digs soil & sand fast", ToolRole.SHOVEL, 1, 45, 0x8F5A30, 0xC9955B),
    STONE_SHOVEL("Stone Shovel", "S.Shov", ItemKind.TOOL, 0x929CAB, "Bonus flint & sand drops!", ToolRole.SHOVEL, 2, 90, 0x8F5A30, 0x929CAB),

    // Kid-Safe High-Level Sci-Fi Blasters (requires assembling ALL equipment parts!)
    PULSE_BLASTER(
        "Pulse Blaster", "Blaster", ItemKind.BLASTER, 0x2CE6FF,
        "Fires sky-energy bolts to pop drones & mine rocks!",
        ToolRole.BLASTER, 2, 999, 0x2C3B52, 0x2CE6FF
    ),
    HYPER_BLASTER(
        "Hyper Blaster", "Hyper", ItemKind.BLASTER, 0xFF6B57,
        "Rapid solar bolts + wider block shatter power!",
        ToolRole.BLASTER, 3, 999, 0x253042, 0xFF6B57
    ),
    STAR_CANNON(
        "Star Cannon", "Cannon", ItemKind.BLASTER, 0xC65BFF,
        "Ultimate cosmic launcher! Huge blast + double loot!",
        ToolRole.BLASTER, 4, 999, 0x1E2238, 0xC65BFF
    ),

    // Survival Gear, Shields & Vehicle Packs
    ENERGY_SNACK("Berry Juice", "Juice", ItemKind.COMPONENT, 0xFF6F8F, "Restores +40 Health instantly"),
    IRON_SHIELD("Alloy Shield", "Shield", ItemKind.COMPONENT, 0x57B8FF, "Adds +50 Max Energy Shield"),
    CRYSTAL_ARMOR("Star Armor", "Armor", ItemKind.COMPONENT, 0x40F7FF, "Adds +100 Max Energy Shield"),
    TURBO_KART("Turbo Kart", "Kart", ItemKind.COMPONENT, 0xFF9329, "Unlock fast 3D Driving Kart!"),
    WAVE_BOAT("Wave Boat", "Boat", ItemKind.COMPONENT, 0x2AB8FF, "Unlock water gliding Boat!");

    val isEquippable: Boolean get() = kind == ItemKind.TOOL || kind == ItemKind.BLASTER
}

data class CraftRecipe(
    val id: String,
    val output: ItemId,
    val outputCount: Int,
    val category: CraftCategory,
    val ingredients: List<Pair<ItemId, Int>>
)

object CraftingCatalog {

    val recipes: List<CraftRecipe> = listOf(
        // BASICS
        CraftRecipe("r_planks", ItemId.PLANKS, 4, CraftCategory.BASICS, listOf(ItemId.WOOD_LOG to 1)),
        CraftRecipe("r_sticks", ItemId.STICK, 4, CraftCategory.BASICS, listOf(ItemId.PLANKS to 2)),
        CraftRecipe("r_wire_coil", ItemId.WIRE_COIL, 2, CraftCategory.BASICS, listOf(ItemId.COPPER_INGOT to 2, ItemId.FIBER to 2)),
        CraftRecipe("r_steel_plate", ItemId.STEEL_PLATE, 1, CraftCategory.BASICS, listOf(ItemId.IRON_INGOT to 3, ItemId.COAL to 1)),
        CraftRecipe("r_gear_part", ItemId.GEAR_PART, 2, CraftCategory.BASICS, listOf(ItemId.IRON_INGOT to 2, ItemId.FLINT to 1)),

        // SMELT (Furnace recipes using Coal/Wood fuel)
        CraftRecipe("s_iron", ItemId.IRON_INGOT, 2, CraftCategory.SMELT, listOf(ItemId.RAW_IRON to 2, ItemId.COAL to 1)),
        CraftRecipe("s_copper", ItemId.COPPER_INGOT, 2, CraftCategory.SMELT, listOf(ItemId.RAW_COPPER to 2, ItemId.COAL to 1)),
        CraftRecipe("s_gold", ItemId.GOLD_INGOT, 1, CraftCategory.SMELT, listOf(ItemId.RAW_GOLD to 2, ItemId.COAL to 2)),
        CraftRecipe("s_glass", ItemId.GLASS_PANE, 2, CraftCategory.SMELT, listOf(ItemId.SAND to 2, ItemId.WOOD_LOG to 1)),

        // MINECRAFT-STYLE TOOLS
        CraftRecipe("t_wood_pick", ItemId.WOOD_PICKAXE, 1, CraftCategory.TOOLS, listOf(ItemId.PLANKS to 3, ItemId.STICK to 2)),
        CraftRecipe("t_stone_pick", ItemId.STONE_PICKAXE, 1, CraftCategory.TOOLS, listOf(ItemId.STONE to 3, ItemId.STICK to 2)),
        CraftRecipe("t_iron_pick", ItemId.IRON_PICKAXE, 1, CraftCategory.TOOLS, listOf(ItemId.IRON_INGOT to 3, ItemId.STICK to 2)),
        CraftRecipe("t_crystal_pick", ItemId.CRYSTAL_PICKAXE, 1, CraftCategory.TOOLS, listOf(ItemId.CRYSTAL_SHARD to 3, ItemId.GOLD_INGOT to 2, ItemId.STICK to 2)),

        CraftRecipe("t_wood_axe", ItemId.WOOD_AXE, 1, CraftCategory.TOOLS, listOf(ItemId.PLANKS to 3, ItemId.STICK to 2)),
        CraftRecipe("t_stone_axe", ItemId.STONE_AXE, 1, CraftCategory.TOOLS, listOf(ItemId.STONE to 3, ItemId.STICK to 2)),
        CraftRecipe("t_iron_axe", ItemId.IRON_AXE, 1, CraftCategory.TOOLS, listOf(ItemId.IRON_INGOT to 3, ItemId.STICK to 2)),

        CraftRecipe("t_wood_shov", ItemId.WOOD_SHOVEL, 1, CraftCategory.TOOLS, listOf(ItemId.PLANKS to 1, ItemId.STICK to 2)),
        CraftRecipe("t_stone_shov", ItemId.STONE_SHOVEL, 1, CraftCategory.TOOLS, listOf(ItemId.STONE to 1, ItemId.STICK to 2)),

        // BLASTER EQUIPMENT PARTS (Complex multi-stage assembly!)
        CraftRecipe(
            "p_barrel", ItemId.BARREL_TUBE, 1, CraftCategory.PARTS,
            listOf(ItemId.STEEL_PLATE to 2, ItemId.COPPER_INGOT to 3, ItemId.GEAR_PART to 2)
        ),
        CraftRecipe(
            "p_trigger", ItemId.TRIGGER_SPRING, 1, CraftCategory.PARTS,
            listOf(ItemId.IRON_INGOT to 2, ItemId.WIRE_COIL to 2, ItemId.FLINT to 2, ItemId.STICK to 2)
        ),
        CraftRecipe(
            "p_battery", ItemId.POWER_BATTERY, 1, CraftCategory.PARTS,
            listOf(ItemId.CRYSTAL_SHARD to 3, ItemId.GOLD_INGOT to 2, ItemId.WIRE_COIL to 2, ItemId.COAL to 3)
        ),
        CraftRecipe(
            "p_scope", ItemId.OPTICAL_SCOPE, 1, CraftCategory.PARTS,
            listOf(ItemId.GLASS_PANE to 3, ItemId.COPPER_INGOT to 2, ItemId.CRYSTAL_SHARD to 1)
        ),
        CraftRecipe(
            "p_grip", ItemId.ENERGY_GRIP, 1, CraftCategory.PARTS,
            listOf(ItemId.PLANKS to 4, ItemId.STEEL_PLATE to 1, ItemId.FIBER to 4, ItemId.GEAR_PART to 1)
        ),
        CraftRecipe(
            "p_core", ItemId.PLASMA_CORE, 1, CraftCategory.PARTS,
            listOf(ItemId.POWER_BATTERY to 1, ItemId.CRYSTAL_SHARD to 5, ItemId.GOLD_INGOT to 3, ItemId.WIRE_COIL to 3)
        ),

        // FINAL HIGH-LEVEL BLASTERS (Needs all gathered equipment!)
        CraftRecipe(
            "b_pulse", ItemId.PULSE_BLASTER, 1, CraftCategory.BLASTERS,
            listOf(
                ItemId.BARREL_TUBE to 1,
                ItemId.TRIGGER_SPRING to 1,
                ItemId.POWER_BATTERY to 1,
                ItemId.ENERGY_GRIP to 1,
                ItemId.STEEL_PLATE to 1
            )
        ),
        CraftRecipe(
            "b_hyper", ItemId.HYPER_BLASTER, 1, CraftCategory.BLASTERS,
            listOf(
                ItemId.PULSE_BLASTER to 1,
                ItemId.OPTICAL_SCOPE to 1,
                ItemId.BARREL_TUBE to 1,
                ItemId.GEAR_PART to 3,
                ItemId.GOLD_INGOT to 2
            )
        ),
        CraftRecipe(
            "b_star_cannon", ItemId.STAR_CANNON, 1, CraftCategory.BLASTERS,
            listOf(
                ItemId.HYPER_BLASTER to 1,
                ItemId.PLASMA_CORE to 1,
                ItemId.OPTICAL_SCOPE to 1,
                ItemId.STEEL_PLATE to 3,
                ItemId.CRYSTAL_SHARD to 4
            )
        ),

        // AMMO & SURVIVAL GEAR
        CraftRecipe("a_cells_pack", ItemId.ENERGY_CELL, 8, CraftCategory.AMMO, listOf(ItemId.COPPER_INGOT to 1, ItemId.COAL to 2, ItemId.FIBER to 1)),
        CraftRecipe("a_cells_mega", ItemId.ENERGY_CELL, 20, CraftCategory.AMMO, listOf(ItemId.CRYSTAL_SHARD to 1, ItemId.COPPER_INGOT to 2, ItemId.COAL to 2)),
        CraftRecipe("g_snack", ItemId.ENERGY_SNACK, 2, CraftCategory.BASICS, listOf(ItemId.FIBER to 3, ItemId.WOOD_LOG to 1)),
        CraftRecipe("g_shield", ItemId.IRON_SHIELD, 1, CraftCategory.TOOLS, listOf(ItemId.IRON_INGOT to 4, ItemId.STEEL_PLATE to 1, ItemId.PLANKS to 2)),
        CraftRecipe("g_armor", ItemId.CRYSTAL_ARMOR, 1, CraftCategory.TOOLS, listOf(ItemId.CRYSTAL_SHARD to 4, ItemId.GOLD_INGOT to 2, ItemId.STEEL_PLATE to 2)),
        CraftRecipe("g_kart", ItemId.TURBO_KART, 1, CraftCategory.PARTS, listOf(ItemId.STEEL_PLATE to 2, ItemId.GEAR_PART to 3, ItemId.COPPER_INGOT to 2)),
        CraftRecipe("g_boat", ItemId.WAVE_BOAT, 1, CraftCategory.PARTS, listOf(ItemId.PLANKS to 6, ItemId.IRON_INGOT to 2, ItemId.FIBER to 2))
    )

    val starterBag: Map<ItemId, Int> = mapOf(
        ItemId.WOOD_LOG to 4,
        ItemId.STONE to 4,
        ItemId.FIBER to 2,
        ItemId.ENERGY_CELL to 6
    )

    /** Determine which raw material drops when mining a voxel block, plus optional bonus loot. */
    fun dropForBlock(block: BlockType, equippedTool: ItemId?): Pair<ItemId, Int>? {
        val role = equippedTool?.role ?: ToolRole.NONE
        val tier = equippedTool?.tier ?: 0
        val bonus = if (role == ToolRole.PICKAXE || role == ToolRole.AXE || role == ToolRole.SHOVEL) (tier / 2) else 0

        return when (block) {
            BlockType.OAK_LOG, BlockType.WOOD_PLANKS, BlockType.WOOD_FENCE ->
                ItemId.WOOD_LOG to (1 + if (role == ToolRole.AXE) 1 + bonus else 0)
            BlockType.OAK_LEAVES, BlockType.CHERRY_LEAVES, BlockType.WHEAT,
            BlockType.FLOWER_CORAL, BlockType.FLOWER_SUN ->
                ItemId.FIBER to (1 + if (role == ToolRole.AXE) 1 else 0)
            BlockType.GRASS, BlockType.DIRT ->
                ItemId.DIRT to (1 + if (role == ToolRole.SHOVEL) 1 else 0)
            BlockType.SAND ->
                ItemId.SAND to (1 + if (role == ToolRole.SHOVEL) 1 else 0)
            BlockType.STONE, BlockType.PATH_STONE, BlockType.CREAM_WALL,
            BlockType.LAVENDER_CASTLE, BlockType.BRICK ->
                ItemId.STONE to (1 + if (role == ToolRole.PICKAXE) 1 else 0)
            BlockType.FLINT_STONE ->
                ItemId.FLINT to (1 + if (role == ToolRole.PICKAXE || role == ToolRole.SHOVEL) 1 else 0)
            BlockType.COAL_ORE ->
                ItemId.COAL to (2 + if (role == ToolRole.PICKAXE) 1 else 0)
            BlockType.IRON_ORE ->
                if (tier >= 2 || role == ToolRole.BLASTER) ItemId.RAW_IRON to (1 + bonus) else ItemId.STONE to 1
            BlockType.COPPER_ORE ->
                if (tier >= 1 || role == ToolRole.BLASTER) ItemId.RAW_COPPER to (1 + bonus) else ItemId.STONE to 1
            BlockType.GOLD_ORE, BlockType.GOLD_BLOCK ->
                if (tier >= 2 || role == ToolRole.BLASTER) ItemId.RAW_GOLD to (1 + bonus) else ItemId.STONE to 1
            BlockType.CRYSTAL_ORE, BlockType.CRYSTAL_TEAL ->
                if (tier >= 3 || role == ToolRole.BLASTER) ItemId.CRYSTAL_SHARD to (1 + bonus) else ItemId.STONE to 1
            BlockType.GLASS -> ItemId.GLASS_PANE to 1
            BlockType.METAL_CRATE -> ItemId.GEAR_PART to 2
            else -> ItemId.STONE to 1
        }
    }

    fun blasterBoltColor(blaster: ItemId): Int = when (blaster) {
        ItemId.STAR_CANNON -> 0xD06BFF
        ItemId.HYPER_BLASTER -> 0xFF6B57
        else -> 0x3DF5E0
    }

    fun blasterPower(blaster: ItemId): Int = when (blaster) {
        ItemId.STAR_CANNON -> 3
        ItemId.HYPER_BLASTER -> 2
        else -> 1
    }

    fun minPickaxeTierFor(block: BlockType): Int = when (block) {
        BlockType.CRYSTAL_ORE, BlockType.CRYSTAL_TEAL -> 3
        BlockType.IRON_ORE, BlockType.GOLD_ORE, BlockType.GOLD_BLOCK -> 2
        BlockType.COPPER_ORE -> 1
        else -> 0
    }
}
