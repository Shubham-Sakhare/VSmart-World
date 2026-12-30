package com.example.data

import com.example.model.AccessoryStyle
import com.example.model.AvatarConfig
import com.example.model.BodyStyle
import com.example.model.CraftingCatalog
import com.example.model.HairStyle
import com.example.model.HatStyle
import com.example.model.ItemId
import com.example.model.MissionItem
import com.example.model.ModerationStatus
import com.example.model.ParentSettings
import com.example.model.PetState
import com.example.model.PetType
import com.example.model.WorldSummary
import com.example.model.WorldTheme
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class VsmartRepository(private val dao: VsmartDao) {

    val worlds: Flow<List<WorldSummary>> = dao.observeWorlds().map { list ->
        val pinned = list
            .filter { it.id == NORMAL_UNIVERSE_ID || it.id == QUIZ_UNIVERSE_ID }
            .sortedBy { if (it.id == NORMAL_UNIVERSE_ID) 0 else 1 }
        val custom = list
            .filter { it.id != NORMAL_UNIVERSE_ID && it.id != QUIZ_UNIVERSE_ID }
            .sortedByDescending { it.lastPlayedAt }
        (pinned + custom).map { it.toModel() }
    }

    val profile: Flow<PlayerProfileEntity?> = dao.observeProfile()

    val pets: Flow<List<PetState>> = dao.observePets().map { rows ->
        val map = rows.associateBy { it.petId }
        PetType.entries.map { type ->
            val r = map[type.id]
            PetState(
                type = type,
                unlocked = r?.unlocked ?: (type == PetType.SUNNY_PUP),
                happiness = r?.happiness ?: 82,
                level = r?.level ?: 1
            )
        }
    }

    val missions: Flow<List<MissionItem>> = dao.observeMissions().map { rows ->
        rows.map {
            MissionItem(
                id = it.id,
                title = it.title,
                description = it.description,
                rewardCoins = it.rewardCoins,
                progress = it.progress,
                goal = it.goal,
                claimed = it.claimed,
                category = it.category
            )
        }
    }

    val parentSettings: Flow<ParentSettings> = dao.observeParentSettings().map { p ->
        p?.let {
            ParentSettings(
                pinCode = it.pinCode,
                dailyLimitMinutes = it.dailyLimitMinutes,
                safeEmotesOnly = it.safeEmotesOnly,
                allowWorldDiscovery = it.allowWorldDiscovery,
                allowUserPublishing = it.allowUserPublishing,
                minutesPlayedToday = it.minutesPlayedToday,
                reportsCount = it.reportsCount
            )
        } ?: ParentSettings()
    }

    val reports: Flow<List<WorldReportEntity>> = dao.observeReports()

    val inventoryRows: Flow<List<InventoryItemEntity>> = dao.observeInventory()

    val quizProgress: Flow<QuizProgressEntity?> = dao.observeQuizProgress()

    suspend fun ensureSeeded() {
        val isFirstSeed = dao.getProfile() == null
        if (isFirstSeed) {
            dao.upsertProfile(
                PlayerProfileEntity(
                    name = "SkyBuilder",
                    coins = 250,
                    dailyStreak = 1,
                    lastDailyClaimEpochDay = 0L,
                    bodyStyle = BodyStyle.CLASSIC.name,
                    hairStyle = HairStyle.SPIKY.name,
                    hatStyle = HatStyle.CAP.name,
                    accessoryStyle = AccessoryStyle.BACKPACK.name,
                    skinColor = 0xFFF2C29B.toInt(),
                    hairColor = 0xFF4A3122.toInt(),
                    shirtColor = 0xFF1A8FFF.toInt(),
                    pantsColor = 0xFF2B4162.toInt(),
                    shoeColor = 0xFFFF6652.toInt(),
                    unlockedHatsCsv = "NONE,CAP",
                    unlockedAccessoriesCsv = "NONE,BACKPACK",
                    activePetId = PetType.SUNNY_PUP.id,
                    unlockedPetsCsv = PetType.SUNNY_PUP.id
                )
            )
            dao.upsertPets(
                PetType.entries.map {
                    PetProgressEntity(it.id, unlocked = it == PetType.SUNNY_PUP, happiness = 82, level = 1)
                }
            )
            dao.upsertParentSettings(
                ParentSettingsEntity(
                    pinCode = "",
                    dailyLimitMinutes = 60,
                    safeEmotesOnly = true,
                    allowWorldDiscovery = true,
                    allowUserPublishing = false,
                    minutesPlayedToday = 0,
                    reportsCount = 0
                )
            )
        }

        val now = System.currentTimeMillis()
        if (dao.getWorldById(NORMAL_UNIVERSE_ID) == null) {
            dao.upsertWorld(
                SavedWorldEntity(
                    NORMAL_UNIVERSE_ID,
                    "Normal Universe",
                    WorldTheme.HOME.id,
                    "Your World",
                    false,
                    ModerationStatus.APPROVED.name,
                    0, 5, 0, now, 101, ""
                )
            )
        }
        if (dao.getWorldById(QUIZ_UNIVERSE_ID) == null) {
            dao.upsertWorld(
                SavedWorldEntity(
                    QUIZ_UNIVERSE_ID,
                    "Quiz Universe",
                    WorldTheme.FANTASY.id,
                    "Brain Realm",
                    false,
                    ModerationStatus.APPROVED.name,
                    0, 5, 0, now - 1000, 303, ""
                )
            )
        }

        if (dao.getMission("m_build_5") == null) {
            dao.upsertMissions(
                listOf(
                    MissionProgressEntity("m_build_5", "First Builder", "Place 5 blocks in Build Mode", 50, 0, 5, false, "Build"),
                    MissionProgressEntity("m_break_3", "Sculpt Terrain", "Break 3 blocks to shape your island", 35, 0, 3, false, "Build"),
                    MissionProgressEntity("m_stars_3", "Star Seeker", "Collect 3 floating golden stars", 80, 0, 3, false, "Explore"),
                    MissionProgressEntity("m_save_1", "World Keeper", "Save your world edits to device", 40, 0, 1, false, "Create"),
                    MissionProgressEntity("m_pet_1", "Happy Buddy", "Feed your active pet companion", 45, 0, 1, false, "Pets"),
                    MissionProgressEntity("m_avatar_1", "Fresh Style", "Customize your 3D avatar", 40, 0, 1, false, "Style"),
                    MissionProgressEntity("m_worlds_2", "Island Hopper", "Explore 2 different worlds", 60, 1, 2, false, "Explore"),
                    MissionProgressEntity("m_craft_1", "Master Crafter", "Craft a tool or blaster part", 65, 0, 1, false, "Craft"),
                    MissionProgressEntity("m_drone_1", "Target Popper", "Pop a floating drone with a Blaster", 90, 0, 1, false, "Action")
                )
            )
        }

        if (dao.getInventoryRowCount() == 0) {
            val starterRows = CraftingCatalog.starterBag.map { (item, qty) ->
                InventoryItemEntity(item.name, qty, item.maxDurability)
            }
            dao.upsertInventoryItems(starterRows)
        }

        if (dao.getQuizProgress() == null) {
            dao.upsertQuizProgress(QuizProgressEntity(id = 1))
        }

        if (dao.getMission("m_quiz_5") == null) {
            dao.upsertMission(
                MissionProgressEntity("m_quiz_5", "Brain Builder", "Answer 5 Quiz Mode questions right", 95, 0, 5, false, "Brain")
            )
        }
    }

    suspend fun saveWorld(world: WorldSummary) {
        dao.upsertWorld(
            SavedWorldEntity(
                id = world.id,
                name = world.name,
                themeId = world.theme.id,
                creatorName = world.creatorName,
                isCustom = world.isCustom,
                moderationStatus = world.moderationStatus.name,
                starsCollected = world.starsCollected,
                totalStars = world.totalStars,
                blocksEdited = world.blocksEdited,
                lastPlayedAt = System.currentTimeMillis(),
                seed = world.seed,
                editsDelta = world.editsDelta
            )
        )
    }

    suspend fun deleteCustomWorld(id: String) {
        dao.deleteWorldEdits(id)
        dao.deleteWorldWaypoints(id)
        dao.deleteCustomWorld(id)
    }

    fun observeWaypoints(worldId: String): Flow<List<WaypointEntity>> = dao.observeWaypoints(worldId)

    suspend fun saveWaypoint(waypoint: WaypointEntity) = dao.upsertWaypoint(waypoint)

    suspend fun deleteWaypoint(id: String) = dao.deleteWaypoint(id)

    suspend fun loadWorldEdits(worldId: String): List<WorldEditEntity> = dao.getWorldEdits(worldId)

    suspend fun saveWorldEdits(edits: List<WorldEditEntity>) {
        if (edits.isNotEmpty()) {
            edits.chunked(250).forEach { batch -> dao.upsertWorldEdits(batch) }
        }
    }

    suspend fun saveQuizProgress(progress: QuizProgressEntity) = dao.upsertQuizProgress(progress)

    suspend fun getQuizProgress(): QuizProgressEntity = dao.getQuizProgress() ?: QuizProgressEntity(id = 1)

    suspend fun saveProfile(entity: PlayerProfileEntity) = dao.upsertProfile(entity)

    suspend fun savePet(pet: PetProgressEntity) = dao.upsertPet(pet)

    suspend fun incrementMission(missionId: String, amount: Int = 1) {
        val existing = dao.getMission(missionId) ?: return
        if (existing.claimed) return
        val next = (existing.progress + amount).coerceAtMost(existing.goal)
        if (next != existing.progress) {
            dao.upsertMission(existing.copy(progress = next))
        }
    }

    suspend fun claimMission(missionId: String): Int {
        val existing = dao.getMission(missionId) ?: return 0
        if (existing.claimed || existing.progress < existing.goal) return 0
        dao.upsertMission(existing.copy(claimed = true))
        return existing.rewardCoins
    }

    suspend fun saveParentSettings(settings: ParentSettings) {
        dao.upsertParentSettings(
            ParentSettingsEntity(
                pinCode = settings.pinCode,
                dailyLimitMinutes = settings.dailyLimitMinutes,
                safeEmotesOnly = settings.safeEmotesOnly,
                allowWorldDiscovery = settings.allowWorldDiscovery,
                allowUserPublishing = settings.allowUserPublishing,
                minutesPlayedToday = settings.minutesPlayedToday,
                reportsCount = settings.reportsCount
            )
        )
    }

    suspend fun submitReport(worldId: String, worldName: String, reason: String) {
        dao.insertReport(
            WorldReportEntity(
                worldId = worldId,
                worldName = worldName,
                reason = reason,
                createdAt = System.currentTimeMillis()
            )
        )
    }

    suspend fun clearReports() = dao.clearReports()

    suspend fun saveInventoryItem(item: ItemId, count: Int, durability: Int = item.maxDurability) {
        dao.upsertInventoryItem(InventoryItemEntity(item.name, count.coerceAtLeast(0), durability.coerceAtLeast(0)))
    }

    suspend fun saveInventoryBatch(rows: List<InventoryItemEntity>) {
        if (rows.isNotEmpty()) dao.upsertInventoryItems(rows)
    }

    private fun SavedWorldEntity.toModel(): WorldSummary = WorldSummary(
        id = id,
        name = when (id) {
            NORMAL_UNIVERSE_ID -> "Normal Universe"
            QUIZ_UNIVERSE_ID -> "Quiz Universe"
            else -> name
        },
        theme = WorldTheme.fromId(themeId),
        creatorName = creatorName,
        isCustom = isCustom,
        moderationStatus = runCatching { ModerationStatus.valueOf(moderationStatus) }.getOrDefault(ModerationStatus.APPROVED),
        starsCollected = starsCollected,
        totalStars = totalStars,
        blocksEdited = blocksEdited,
        lastPlayedAt = lastPlayedAt,
        seed = seed,
        editsDelta = editsDelta
    )

    companion object {
        const val NORMAL_UNIVERSE_ID = "world_home"
        const val QUIZ_UNIVERSE_ID = "world_quiz"
    }
}

fun PlayerProfileEntity.toAvatarConfig(): AvatarConfig = AvatarConfig(
    name = name,
    bodyStyle = runCatching { BodyStyle.valueOf(bodyStyle) }.getOrDefault(BodyStyle.CLASSIC),
    hairStyle = runCatching { HairStyle.valueOf(hairStyle) }.getOrDefault(HairStyle.SPIKY),
    hatStyle = runCatching { HatStyle.valueOf(hatStyle) }.getOrDefault(HatStyle.CAP),
    accessoryStyle = runCatching { AccessoryStyle.valueOf(accessoryStyle) }.getOrDefault(AccessoryStyle.BACKPACK),
    skinColor = skinColor,
    hairColor = hairColor,
    shirtColor = shirtColor,
    pantsColor = pantsColor,
    shoeColor = shoeColor,
    unlockedHats = unlockedHatsCsv.split(",").filter { it.isNotBlank() }.toSet(),
    unlockedAccessories = unlockedAccessoriesCsv.split(",").filter { it.isNotBlank() }.toSet()
)
