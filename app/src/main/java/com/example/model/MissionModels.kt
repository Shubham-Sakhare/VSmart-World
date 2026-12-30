package com.example.model

import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/**
 * Unlimited GTA-style rotating open-world mission types.
 * Each completed mission awards Coins + XP, levels up the player every 3 missions,
 * and seamlessly generates the next mission across the unlimited map.
 */
enum class DynamicMissionType(val label: String, val accentHex: Long) {
    GO_TO_BEACON("GPS DRIVE", 0xFF00E5FF),
    MINE_BLOCKS("COLLECT", 0xFFFFB300),
    PLACE_BLOCKS("BUILD", 0xFF69F0AE),
    OPEN_QUIZ_CHEST("BRAIN CHEST", 0xFFD500F9),
    COLLECT_STARS("STAR RUN", 0xFFFFD54F),
    POP_TARGETS("TARGET OP", 0xFFFF5252),
}

data class ActiveMission(
    val number: Int,
    val type: DynamicMissionType,
    val title: String,
    val subtitle: String,
    val progress: Int,
    val goal: Int,
    val rewardCoins: Int,
    val rewardXp: Int,
    val targetX: Float,
    val targetZ: Float,
    val hasGpsTarget: Boolean,
) {
    val isComplete: Boolean get() = progress >= goal
    val fraction: Float get() = if (goal <= 0) 0f else (progress.toFloat() / goal).coerceIn(0f, 1f)
}

object MissionGenerator {

    private val rotation = listOf(
        DynamicMissionType.GO_TO_BEACON,
        DynamicMissionType.MINE_BLOCKS,
        DynamicMissionType.COLLECT_STARS,
        DynamicMissionType.GO_TO_BEACON,
        DynamicMissionType.OPEN_QUIZ_CHEST,
        DynamicMissionType.PLACE_BLOCKS,
        DynamicMissionType.POP_TARGETS,
    )

    private val beaconTitles = listOf(
        "Reach Sky Signal",
        "Check Outpost Zone",
        "Scout Ridge Point",
        "Reach Harbor Drop",
        "Visit Horizon Gate",
        "Signal Tower Run",
    )

    fun levelForCompleted(missionsCompleted: Int): Int = (missionsCompleted / 3) + 1

    fun nextMission(
        nextNumber: Int,
        missionsCompleted: Int,
        playerX: Float,
        playerZ: Float,
        avoidType: DynamicMissionType? = null,
        isQuizUniverse: Boolean = false,
        preferredChestX: Float? = null,
        preferredChestZ: Float? = null,
    ): ActiveMission {
        val level = levelForCompleted(missionsCompleted)
        val rng = Random(System.nanoTime() xor (nextNumber.toLong() * 31337L))

        var type = if (isQuizUniverse && nextNumber % 3 == 0) {
            DynamicMissionType.OPEN_QUIZ_CHEST
        } else {
            rotation[(nextNumber - 1).coerceAtLeast(0) % rotation.size]
        }
        if (avoidType != null && type == avoidType) {
            type = rotation[(rotation.indexOf(type) + 1) % rotation.size]
        }

        val angle = rng.nextFloat() * (Math.PI.toFloat() * 2f)
        val radius = 26f + rng.nextFloat() * 34f
        var tx = playerX + cos(angle) * radius
        var tz = playerZ + sin(angle) * radius

        val rewardCoins = 60 + level * 20 + (nextNumber % 3) * 15
        val rewardXp = 45 + level * 15

        return when (type) {
            DynamicMissionType.GO_TO_BEACON -> {
                val title = beaconTitles[nextNumber % beaconTitles.size]
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = title,
                    subtitle = "Follow the GPS beam & minimap line",
                    progress = 0,
                    goal = 1,
                    rewardCoins = rewardCoins,
                    rewardXp = rewardXp,
                    targetX = tx,
                    targetZ = tz,
                    hasGpsTarget = true,
                )
            }
            DynamicMissionType.MINE_BLOCKS -> {
                val goal = (5 + level).coerceAtMost(14)
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = "Gather $goal Blocks",
                    subtitle = "Tap & hold blocks near the zone",
                    progress = 0,
                    goal = goal,
                    rewardCoins = rewardCoins,
                    rewardXp = rewardXp,
                    targetX = tx,
                    targetZ = tz,
                    hasGpsTarget = true,
                )
            }
            DynamicMissionType.PLACE_BLOCKS -> {
                val goal = (4 + level).coerceAtMost(12)
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = "Build $goal Blocks",
                    subtitle = "Place blocks to expand your universe",
                    progress = 0,
                    goal = goal,
                    rewardCoins = rewardCoins - 10,
                    rewardXp = rewardXp,
                    targetX = playerX,
                    targetZ = playerZ,
                    hasGpsTarget = false,
                )
            }
            DynamicMissionType.OPEN_QUIZ_CHEST -> {
                if (preferredChestX != null && preferredChestZ != null) {
                    tx = preferredChestX
                    tz = preferredChestZ
                }
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = "Solve Quiz Chest",
                    subtitle = "Answer correctly to unlock reward",
                    progress = 0,
                    goal = 1,
                    rewardCoins = rewardCoins + 25,
                    rewardXp = rewardXp + 35,
                    targetX = tx,
                    targetZ = tz,
                    hasGpsTarget = preferredChestX != null,
                )
            }
            DynamicMissionType.COLLECT_STARS -> {
                val goal = (2 + (level / 2)).coerceAtMost(5)
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = "Collect $goal Stars",
                    subtitle = "Grab glowing stars across the map",
                    progress = 0,
                    goal = goal,
                    rewardCoins = rewardCoins + 10,
                    rewardXp = rewardXp + 10,
                    targetX = tx,
                    targetZ = tz,
                    hasGpsTarget = true,
                )
            }
            DynamicMissionType.POP_TARGETS -> {
                val goal = (2 + (level / 2)).coerceAtMost(6)
                ActiveMission(
                    number = nextNumber,
                    type = type,
                    title = "Pop $goal Sky Targets",
                    subtitle = "Use a Blaster from Shop or Dash in",
                    progress = 0,
                    goal = goal,
                    rewardCoins = rewardCoins + 20,
                    rewardXp = rewardXp + 20,
                    targetX = tx,
                    targetZ = tz,
                    hasGpsTarget = true,
                )
            }
        }
    }
}

enum class ShopCategory(val label: String) {
    WEAPONS("Weapons"),
    TOOLS("Tools"),
    GEAR("Gear"),
}

data class ShopItem(
    val itemId: ItemId,
    val name: String,
    val category: ShopCategory,
    val priceCoins: Int,
    val amount: Int = 1,
    val statBadge: String,
    val isConsumable: Boolean = false,
)

object ShopCatalog {
    val items: List<ShopItem> = listOf(
        // Weapons
        ShopItem(ItemId.PULSE_BLASTER, "Pulse Blaster", ShopCategory.WEAPONS, 100, 1, "Fast Energy"),
        ShopItem(ItemId.HYPER_BLASTER, "Hyper Blaster", ShopCategory.WEAPONS, 240, 1, "Twin Bolt"),
        ShopItem(ItemId.STAR_CANNON, "Star Cannon", ShopCategory.WEAPONS, 480, 1, "Heavy Burst"),
        ShopItem(ItemId.ENERGY_CELL, "Energy Cells", ShopCategory.WEAPONS, 35, 16, "x16 Ammo", isConsumable = true),

        // Tools
        ShopItem(ItemId.STONE_PICKAXE, "Stone Pickaxe", ShopCategory.TOOLS, 55, 1, "Mine x2"),
        ShopItem(ItemId.IRON_PICKAXE, "Iron Pickaxe", ShopCategory.TOOLS, 130, 1, "Mine x3"),
        ShopItem(ItemId.CRYSTAL_PICKAXE, "Crystal Pickaxe", ShopCategory.TOOLS, 250, 1, "Mine x4"),
        ShopItem(ItemId.IRON_AXE, "Iron Axe", ShopCategory.TOOLS, 110, 1, "Fast Chop"),
        ShopItem(ItemId.STONE_SHOVEL, "Stone Shovel", ShopCategory.TOOLS, 45, 1, "Fast Dig"),

        // Gear / Survival
        ShopItem(ItemId.ENERGY_SNACK, "Berry Juice", ShopCategory.GEAR, 30, 2, "+Heal x2", isConsumable = true),
        ShopItem(ItemId.IRON_SHIELD, "Alloy Shield", ShopCategory.GEAR, 150, 1, "+Armor"),
        ShopItem(ItemId.CRYSTAL_ARMOR, "Star Armor", ShopCategory.GEAR, 320, 1, "Max Def"),
    )
}
