package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "saved_worlds")
data class SavedWorldEntity(
    @PrimaryKey val id: String,
    val name: String,
    val themeId: String,
    val creatorName: String,
    val isCustom: Boolean,
    val moderationStatus: String,
    val starsCollected: Int,
    val totalStars: Int,
    val blocksEdited: Int,
    val lastPlayedAt: Long,
    val seed: Int,
    val editsDelta: String
)

@Entity(tableName = "player_profile")
data class PlayerProfileEntity(
    @PrimaryKey val id: Int = 1,
    val name: String,
    val coins: Int,
    val dailyStreak: Int,
    val lastDailyClaimEpochDay: Long,
    val bodyStyle: String,
    val hairStyle: String,
    val hatStyle: String,
    val accessoryStyle: String,
    val skinColor: Int,
    val hairColor: Int,
    val shirtColor: Int,
    val pantsColor: Int,
    val shoeColor: Int,
    val unlockedHatsCsv: String,
    val unlockedAccessoriesCsv: String,
    val activePetId: String,
    val unlockedPetsCsv: String
)

@Entity(tableName = "pet_progress")
data class PetProgressEntity(
    @PrimaryKey val petId: String,
    val unlocked: Boolean,
    val happiness: Int,
    val level: Int
)

@Entity(tableName = "mission_progress")
data class MissionProgressEntity(
    @PrimaryKey val id: String,
    val title: String,
    val description: String,
    val rewardCoins: Int,
    val progress: Int,
    val goal: Int,
    val claimed: Boolean,
    val category: String
)

@Entity(tableName = "parent_settings")
data class ParentSettingsEntity(
    @PrimaryKey val id: Int = 1,
    val pinCode: String,
    val dailyLimitMinutes: Int,
    val safeEmotesOnly: Boolean,
    val allowWorldDiscovery: Boolean,
    val allowUserPublishing: Boolean,
    val minutesPlayedToday: Int,
    val reportsCount: Int
)

@Entity(tableName = "world_reports")
data class WorldReportEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val worldId: String,
    val worldName: String,
    val reason: String,
    val createdAt: Long
)

@Entity(tableName = "player_inventory")
data class InventoryItemEntity(
    @PrimaryKey val itemId: String,
    val count: Int,
    val durability: Int = 0
)

/**
 * Per-block persistent edit row for unlimited world building.
 * Every placed/broken voxel anywhere in the infinite world is saved atomically.
 */
@Entity(
    tableName = "world_edits",
    primaryKeys = ["worldId", "x", "y", "z"]
)
data class WorldEditEntity(
    val worldId: String,
    val x: Int,
    val y: Int,
    val z: Int,
    val blockId: Byte
)

/**
 * Persistent Brain & Skill Quiz Mode progression.
 */
@Entity(tableName = "quiz_progress")
data class QuizProgressEntity(
    @PrimaryKey val id: Int = 1,
    val totalCorrect: Int = 0,
    val totalAnswered: Int = 0,
    val bestStreak: Int = 0,
    val brainXp: Int = 0,
    val level: Int = 1
)

/**
 * Saved Waypoint / Bookmark Pin inside an unlimited world for instant teleport & minimap beacon.
 */
@Entity(tableName = "waypoints")
data class WaypointEntity(
    @PrimaryKey val id: String,
    val worldId: String,
    val name: String,
    val x: Float,
    val y: Float,
    val z: Float,
    val colorHex: Int,
    val createdAt: Long = System.currentTimeMillis()
)
