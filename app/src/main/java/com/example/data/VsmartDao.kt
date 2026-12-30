package com.example.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface VsmartDao {
    @Query("SELECT * FROM saved_worlds ORDER BY lastPlayedAt DESC")
    fun observeWorlds(): Flow<List<SavedWorldEntity>>

    @Query("SELECT * FROM saved_worlds WHERE id = :id LIMIT 1")
    suspend fun getWorldById(id: String): SavedWorldEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWorld(world: SavedWorldEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWorlds(worlds: List<SavedWorldEntity>)

    @Query("DELETE FROM saved_worlds WHERE id = :id AND isCustom = 1")
    suspend fun deleteCustomWorld(id: String)

    @Query("SELECT * FROM player_profile WHERE id = 1")
    fun observeProfile(): Flow<PlayerProfileEntity?>

    @Query("SELECT * FROM player_profile WHERE id = 1")
    suspend fun getProfile(): PlayerProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProfile(profile: PlayerProfileEntity)

    @Query("SELECT * FROM pet_progress")
    fun observePets(): Flow<List<PetProgressEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPet(pet: PetProgressEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPets(pets: List<PetProgressEntity>)

    @Query("SELECT * FROM mission_progress")
    fun observeMissions(): Flow<List<MissionProgressEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMission(mission: MissionProgressEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMissions(missions: List<MissionProgressEntity>)

    @Query("SELECT * FROM mission_progress WHERE id = :id LIMIT 1")
    suspend fun getMission(id: String): MissionProgressEntity?

    @Query("SELECT * FROM parent_settings WHERE id = 1")
    fun observeParentSettings(): Flow<ParentSettingsEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertParentSettings(settings: ParentSettingsEntity)

    @Query("SELECT * FROM world_reports ORDER BY createdAt DESC")
    fun observeReports(): Flow<List<WorldReportEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReport(report: WorldReportEntity)

    @Query("DELETE FROM world_reports")
    suspend fun clearReports()

    @Query("SELECT * FROM player_inventory")
    fun observeInventory(): Flow<List<InventoryItemEntity>>

    @Query("SELECT COUNT(*) FROM player_inventory")
    suspend fun getInventoryRowCount(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertInventoryItem(item: InventoryItemEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertInventoryItems(items: List<InventoryItemEntity>)

    // Unlimited per-block edits persistence
    @Query("SELECT * FROM world_edits WHERE worldId = :worldId")
    suspend fun getWorldEdits(worldId: String): List<WorldEditEntity>

    @Query("SELECT COUNT(*) FROM world_edits WHERE worldId = :worldId")
    suspend fun getWorldEditCount(worldId: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWorldEdits(edits: List<WorldEditEntity>)

    @Query("DELETE FROM world_edits WHERE worldId = :worldId")
    suspend fun deleteWorldEdits(worldId: String)

    // Quiz Mode progression
    @Query("SELECT * FROM quiz_progress WHERE id = 1")
    fun observeQuizProgress(): Flow<QuizProgressEntity?>

    @Query("SELECT * FROM quiz_progress WHERE id = 1")
    suspend fun getQuizProgress(): QuizProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertQuizProgress(progress: QuizProgressEntity)

    // Saved Waypoints per world
    @Query("SELECT * FROM waypoints WHERE worldId = :worldId ORDER BY createdAt DESC")
    fun observeWaypoints(worldId: String): Flow<List<WaypointEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWaypoint(waypoint: WaypointEntity)

    @Query("DELETE FROM waypoints WHERE id = :id")
    suspend fun deleteWaypoint(id: String)

    @Query("DELETE FROM waypoints WHERE worldId = :worldId")
    suspend fun deleteWorldWaypoints(worldId: String)
}
