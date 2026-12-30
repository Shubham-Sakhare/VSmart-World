package com.example.model

import androidx.annotation.DrawableRes
import com.example.R

enum class BlockCategory(val label: String) {
    TERRAIN("Terrain"),
    BUILDING("Build"),
    NATURE("Nature"),
    DECOR("Decor"),
    SPECIAL("Special")
}

/**
 * Original stylized voxel block catalog for VSMART WORLD.
 * Color ints are packed 0xRRGGBB; top/side/bottom allow natural multi-tone shading.
 */
enum class BlockType(
    val id: Byte,
    val displayName: String,
    val category: BlockCategory,
    val topColor: Int,
    val sideColor: Int,
    val bottomColor: Int,
    val isSolid: Boolean = true,
    val isTransparent: Boolean = false,
    val isLiquid: Boolean = false,
    val isEmissive: Boolean = false,
    val isBouncy: Boolean = false
) {
    AIR(0, "Air", BlockCategory.TERRAIN, 0x000000, 0x000000, 0x000000, false, true),
    GRASS(1, "Meadow Grass", BlockCategory.TERRAIN, 0x4BD457, 0x8F643E, 0x7A5130),
    DIRT(2, "Warm Soil", BlockCategory.TERRAIN, 0x996B43, 0x855A36, 0x6E482A),
    STONE(3, "Cobble Stone", BlockCategory.TERRAIN, 0x98A2B0, 0x828D9C, 0x6E7886),
    SAND(4, "Sunny Sand", BlockCategory.TERRAIN, 0xF5D98E, 0xE6C675, 0xD1AF5E),
    WATER(5, "Crystal Water", BlockCategory.TERRAIN, 0x2AB8FF, 0x1D9EE6, 0x1787C7, false, true, isLiquid = true),
    OAK_LOG(6, "Timber Log", BlockCategory.NATURE, 0xB8895A, 0x7D5232, 0xA4774B),
    OAK_LEAVES(7, "Oak Canopy", BlockCategory.NATURE, 0x3AC24B, 0x2EA83E, 0x248A32),
    CHERRY_LEAVES(8, "Blossom Leaf", BlockCategory.NATURE, 0xFF9AC6, 0xF27EB2, 0xDB659B),
    WOOD_PLANKS(9, "Honey Planks", BlockCategory.BUILDING, 0xD9A162, 0xC48B4E, 0xAD7840),
    BRICK(10, "Clay Brick", BlockCategory.BUILDING, 0xC95C4B, 0xB84E3E, 0x9C3E30),
    CREAM_WALL(11, "Cream Stucco", BlockCategory.BUILDING, 0xFFF3DC, 0xF2E2C4, 0xDECBA8),
    ROOF_BLUE(12, "Sky Roof", BlockCategory.BUILDING, 0x2C88E8, 0x2373C7, 0x1B5CA3),
    ROOF_CORAL(13, "Coral Roof", BlockCategory.BUILDING, 0xFF6B57, 0xE65441, 0xC74332),
    GLASS(14, "Clear Glass", BlockCategory.BUILDING, 0xBEEBFF, 0xA2DDF7, 0x8ACBE8, true, true),
    GOLD_BLOCK(15, "Star Gold", BlockCategory.SPECIAL, 0xFFD23F, 0xF2B91D, 0xD69D0B, isEmissive = true),
    CRYSTAL_TEAL(16, "Magic Crystal", BlockCategory.SPECIAL, 0x3DF5E0, 0x22D6C5, 0x14B0A2, isEmissive = true),
    PATH_STONE(17, "Garden Path", BlockCategory.TERRAIN, 0xD9D4C7, 0xBDB6A6, 0xA69F8F),
    ASPHALT(18, "City Road", BlockCategory.BUILDING, 0x424B59, 0x363E4A, 0x2C333D),
    ROAD_STRIPE(19, "Road Line", BlockCategory.BUILDING, 0xFFD447, 0x424B59, 0x363E4A),
    LANTERN(20, "Glow Lantern", BlockCategory.DECOR, 0xFFF099, 0xFFC845, 0xD99614, isEmissive = true),
    FLOWER_CORAL(21, "Coral Bloom", BlockCategory.DECOR, 0xFF6F8F, 0x47C955, 0x37A643),
    FLOWER_SUN(22, "Sun Daisy", BlockCategory.DECOR, 0xFFE14D, 0x47C955, 0x37A643),
    SNOW(23, "Frost Snow", BlockCategory.TERRAIN, 0xF7FBFF, 0xDFEBFA, 0xC7D8EE),
    BARN_RED(24, "Barn Red", BlockCategory.BUILDING, 0xD9453B, 0xC2382F, 0xA12921),
    LAVENDER_CASTLE(25, "Castle Stone", BlockCategory.BUILDING, 0xD9C8F5, 0xC4AFE8, 0xA890D1),
    RAINBOW_MINT(26, "Rainbow Mint", BlockCategory.SPECIAL, 0x5CE6B8, 0x42CF9E, 0x2EB385),
    WHEAT(27, "Golden Wheat", BlockCategory.NATURE, 0xF0C94A, 0xCFA42D, 0x996B43),
    TRAMPOLINE(28, "Bounce Pad", BlockCategory.SPECIAL, 0xFF4FB8, 0x7A49FF, 0x4B2CC7, isBouncy = true),
    CHECKER(29, "Race Checker", BlockCategory.SPECIAL, 0xF5F7FA, 0x252D3A, 0x1D2430),
    WHITE_WOOL(30, "Cloud Block", BlockCategory.DECOR, 0xFFFFFF, 0xECF2FA, 0xD7E2F0),
    WOOD_FENCE(31, "Cozy Fence", BlockCategory.DECOR, 0xC79256, 0xA87640, 0x8F6132),
    TURBO_ORANGE(32, "Boost Tile", BlockCategory.SPECIAL, 0xFF9329, 0xE67712, 0xBF5E08, isEmissive = true),
    COAL_ORE(33, "Coal Ore", BlockCategory.TERRAIN, 0x4E5663, 0x3A414C, 0x2A3038),
    IRON_ORE(34, "Iron Ore", BlockCategory.TERRAIN, 0xB89A82, 0x8E8B8A, 0x706D6C),
    COPPER_ORE(35, "Copper Ore", BlockCategory.TERRAIN, 0xD97D45, 0x8E8782, 0x726A65),
    GOLD_ORE(36, "Gold Ore", BlockCategory.SPECIAL, 0xFFD23F, 0x8F8A7C, 0x736E62, isEmissive = true),
    CRYSTAL_ORE(37, "Crystal Ore", BlockCategory.SPECIAL, 0x40F7FF, 0x348E9E, 0x266B78, isEmissive = true),
    FLINT_STONE(38, "Flint Rock", BlockCategory.TERRAIN, 0x5C626E, 0x4B515C, 0x3C414A),
    METAL_CRATE(39, "Supply Crate", BlockCategory.SPECIAL, 0xFFB71B, 0xD9722E, 0xA14E1A, isEmissive = true),
    CRAFT_TABLE(40, "Craft Bench", BlockCategory.BUILDING, 0xC98D52, 0x8F5A30, 0x6E4320),
    FURNACE_BLOCK(41, "Smelt Forge", BlockCategory.BUILDING, 0x7D8694, 0x5A616E, 0x434954, isEmissive = true),
    CHEST_BLOCK(42, "Loot Chest", BlockCategory.DECOR, 0xE6A145, 0xB87328, 0x8A5218),
    BED_BLOCK(43, "Cozy Bed", BlockCategory.DECOR, 0xFF6B6B, 0xFFF3E2, 0xA87640),
    GLOWSTONE(44, "Sun Glow", BlockCategory.SPECIAL, 0xFFF099, 0xFFD24D, 0xE6A825, isEmissive = true),
    LAVA_CRYSTAL(45, "Ember Rock", BlockCategory.SPECIAL, 0xFF6E29, 0xE04416, 0xA3290B, isEmissive = true);

    companion object {
        private val byId = entries.associateBy { it.id }
        fun fromId(id: Byte): BlockType = byId[id] ?: AIR
        val placeableBlocks: List<BlockType> = entries.filter { it != AIR }
    }
}

enum class WorldTheme(
    val id: String,
    val title: String,
    val subtitle: String,
    val category: String,
    val skyTopDay: Int,
    val skyHorizonDay: Int,
    val badgeColor: Int,
    @param:DrawableRes val thumbnailRes: Int
) {
    HOME(
        "home",
        "Home World",
        "Cozy island, cottage & pond",
        "Featured",
        0x2D9BFF, 0xA8E4FF, 0x1A8FFF,
        R.drawable.img_world_home
    ),
    DREAM_CITY(
        "city",
        "Dream City",
        "Shops, park fountain & roads",
        "Creative",
        0x36A2FF, 0xC4EEFF, 0xFF6652,
        R.drawable.img_world_city
    ),
    FANTASY(
        "fantasy",
        "Fantasy World",
        "Floating castle & rainbow bridges",
        "Featured",
        0x6B68FF, 0xFFD1E8, 0x7B61FF,
        R.drawable.img_world_fantasy
    ),
    PET_WORLD(
        "pets",
        "Pet World",
        "Meadow sanctuary & pet homes",
        "Creative",
        0x38B9FF, 0xCCF5E4, 0x1CB85A,
        R.drawable.img_world_adventure
    ),
    ADVENTURE(
        "adventure",
        "Adventure World",
        "Sky parkour & hidden stars",
        "Adventure",
        0x24A0FF, 0xB8F0FF, 0xFFB71B,
        R.drawable.img_world_adventure
    ),
    RACING(
        "racing",
        "Racing World",
        "Checkered tracks & boost pads",
        "Racing",
        0x2F95FF, 0xFFE5B4, 0xFF8A2B,
        R.drawable.img_world_city
    ),
    FARM(
        "farm",
        "Farm World",
        "Red barn, wheat & irrigation",
        "Creative",
        0x40AEFF, 0xDCF5D2, 0x1CB85A,
        R.drawable.img_world_home
    );

    companion object {
        fun fromId(id: String): WorldTheme = entries.firstOrNull { it.id == id } ?: HOME
    }
}
