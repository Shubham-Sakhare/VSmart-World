package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.GameSaveStore
import com.example.data.InventoryItemEntity
import com.example.data.ParentSecurity
import com.example.data.PetProgressEntity
import com.example.data.PlayerProfileEntity
import com.example.data.QuizProgressEntity
import com.example.data.VsmartDatabase
import com.example.data.VsmartRepository
import com.example.data.WaypointEntity
import com.example.data.WorldEditEntity
import com.example.data.WorldReportEntity
import com.example.data.toAvatarConfig
import com.example.engine.BuildStamp
import com.example.engine.CheckpointGate
import com.example.engine.PlayerController
import com.example.engine.QuizChest
import com.example.engine.SlimeBot
import com.example.engine.SoundManager
import com.example.engine.StarCollectible
import com.example.engine.TargetDrone
import com.example.engine.VoxelWorld
import com.example.engine.WorldShareCodec
import com.example.model.AccessoryStyle
import com.example.model.ActiveMission
import com.example.model.AppScreen
import com.example.model.AvatarConfig
import com.example.model.BlockType
import com.example.model.BodyStyle
import com.example.model.CraftCategory
import com.example.model.CraftRecipe
import com.example.model.CraftingCatalog
import com.example.model.DynamicMissionType
import com.example.model.FriendProfile
import com.example.model.GameMode
import com.example.model.GameSettings
import com.example.model.HairStyle
import com.example.model.HatStyle
import com.example.model.ItemId
import com.example.model.MissionGenerator
import com.example.model.MissionItem
import com.example.model.ModerationStatus
import com.example.model.ParentSettings
import com.example.model.PetState
import com.example.model.PetType
import com.example.model.QuizBank
import com.example.model.QuizCategory
import com.example.model.QuizDifficulty
import com.example.model.QuizEvaluator
import com.example.model.QuizFeedback
import com.example.model.QuizQuestion
import com.example.model.QuizStats
import com.example.model.SafeEmote
import com.example.model.ShopItem
import com.example.model.TimeOfDay
import com.example.model.ToolRole
import com.example.model.VehicleMode
import com.example.model.WaypointPin
import com.example.model.WeatherType
import com.example.model.WorldSummary
import com.example.model.WorldTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.floor

data class GameUiState(
    val screen: AppScreen = AppScreen.SPLASH,
    val activeWorld: WorldSummary = WorldSummary(
        id = "world_home",
        name = "Home World",
        theme = WorldTheme.HOME,
        creatorName = "Vsmart Studio",
        isCustom = false,
        moderationStatus = ModerationStatus.APPROVED,
        starsCollected = 0,
        totalStars = 5,
        blocksEdited = 0,
        lastPlayedAt = 0L,
        seed = 101
    ),
    val worlds: List<WorldSummary> = emptyList(),
    val coins: Int = 250,
    val dailyStreak: Int = 1,
    val dailyRewardAvailable: Boolean = true,
    val avatar: AvatarConfig = AvatarConfig(),
    val activePet: PetType = PetType.SUNNY_PUP,
    val pets: List<PetState> = emptyList(),
    val missions: List<MissionItem> = emptyList(),
    val friends: List<FriendProfile> = listOf(
        FriendProfile("f1", "MayaCraft", "Dream City", "Local Buddy", 0xFFFF6652.toInt()),
        FriendProfile("f2", "LeoBlocks", "Racing World", "Local Buddy", 0xFF1CB85A.toInt()),
        FriendProfile("f3", "ZoeSky", "Fantasy World", "Local Buddy", 0xFF7B61FF.toInt()),
        FriendProfile("f4", "SamFarm", "Farm World", "Local Buddy", 0xFFFFB71B.toInt())
    ),
    val parentSettings: ParentSettings = ParentSettings(),
    val reports: List<WorldReportEntity> = emptyList(),
    val settings: GameSettings = GameSettings(),
    val gameMode: GameMode = GameMode.PLAY,
    val timeOfDay: TimeOfDay = TimeOfDay.DAY,
    val hotbar: List<BlockType> = listOf(
        BlockType.GRASS,
        BlockType.WOOD_PLANKS,
        BlockType.CREAM_WALL,
        BlockType.ROOF_BLUE,
        BlockType.BRICK,
        BlockType.GLASS,
        BlockType.WATER,
        BlockType.GOLD_BLOCK,
        BlockType.CHERRY_LEAVES,
        BlockType.TRAMPOLINE
    ),
    val selectedBlockIndex: Int = 0,
    val activeStamp: BuildStamp? = null,
    val isFlying: Boolean = false,
    val canUndo: Boolean = false,
    val canRedo: Boolean = false,
    val starsCollectedInWorld: Int = 0,
    val totalStarsInWorld: Int = 5,
    val blocksEditedCount: Int = 0,
    val buildRotationDeg: Int = 0,
    val minimapTick: Int = 0,
    val nextCheckpointIdx: Int = 0,
    val raceLap: Int = 1,
    val raceTimerSec: Int = 0,
    val cropsHarvested: Int = 0,
    val bagItems: Map<ItemId, Int> = CraftingCatalog.starterBag,
    val toolDurability: Map<ItemId, Int> = emptyMap(),
    val equippedTool: ItemId? = null,
    val dronesPoppedCount: Int = 0,
    val weatherType: WeatherType = WeatherType.CLEAR,
    val vehicleMode: VehicleMode = VehicleMode.NONE,
    val adsZoomActive: Boolean = false,
    val health: Int = 100,
    val maxHealth: Int = 100,
    val shield: Int = 50,
    val maxShield: Int = 50,
    val botWave: Int = 0,
    val botsAlive: Int = 0,
    val hurtFlash: Boolean = false,
    val openedChestKeys: Set<String> = emptySet(),
    val fps: Int = 60,
    val shareCodeExport: String? = null,
    val activeEmoteBubble: String? = null,
    val toastMessage: String? = null,
    val visitedWorldIds: Set<String> = setOf("world_home"),
    val quizStats: QuizStats = QuizStats(),
    val quizCategory: QuizCategory = QuizCategory.MIXED,
    val currentQuizQuestion: QuizQuestion = QuizBank.nextQuestion(QuizCategory.MIXED, QuizDifficulty.EASY),
    val quizFeedback: QuizFeedback? = null,
    val waypoints: List<WaypointPin> = emptyList(),
    val isFirstPerson: Boolean = false,
    val nearbyQuizChestAvailable: Boolean = false,
    val activeChestQuestion: QuizQuestion? = null,
    val chestWrongHint: String? = null,
    val activeMission: ActiveMission? = null,
    val missionsCompleted: Int = 0,
    val missionLevel: Int = 1,
    val missionDistanceMeters: Int = 0,
    val shopOpen: Boolean = false,
    val missionBannerText: String? = null
) {
    val isQuizUniverse: Boolean get() = activeWorld.id == VsmartRepository.QUIZ_UNIVERSE_ID
}

class GameViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = VsmartRepository(VsmartDatabase.getInstance(app).vsmartDao())
    private val saveStore = GameSaveStore(app)

    val soundManager = SoundManager(app)
    val voxelWorld = VoxelWorld(chunksX = 8, chunksZ = 8)
    val playerController = PlayerController()

    private val _uiState = MutableStateFlow(GameUiState())
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    private var currentProfile: PlayerProfileEntity? = null
    private var previousScreen: AppScreen = AppScreen.LOBBY
    private var unsavedEdits: Boolean = false
    private var lastCheckpointTriggerMs: Long = 0L
    private var autosaveJob: Job? = null
    private var waypointJob: Job? = null
    private var activeChestRef: QuizChest? = null
    private val saveMutex = Mutex()
    private val isOpeningWorld = AtomicBoolean(false)
    private var playtimeSecondsAccum: Int = saveStore.loadPlaytimeSecondsAccum()
    private var lastCheckedPlaytimeEpochDay: Long = saveStore.loadPlaytimeEpochDay()

    init {
        val loadedSettings = saveStore.loadGameSettings()
        soundManager.soundEnabled = loadedSettings.soundEffects
        soundManager.hapticsEnabled = loadedSettings.hapticsEnabled
        soundManager.musicVolume = loadedSettings.musicVolume
        soundManager.musicEnabled = loadedSettings.musicEnabled
        _uiState.update { it.copy(settings = loadedSettings) }

        // Wire instant debounced autosave whenever ANY block changes (build, mine, stamp, undo, redo, or blaster!)
        voxelWorld.onEditsChanged = {
            unsavedEdits = true
            scheduleDebouncedAutosave()
        }

        viewModelScope.launch(Dispatchers.IO) {
            repo.ensureSeeded()
            val homeEdits = repo.loadWorldEdits("world_home")
                .map { Triple(Triple(it.x, it.y, it.z), it.blockId, true) }
            voxelWorld.loadTheme(WorldTheme.HOME, 101, "", homeEdits)
            playerController.resetToSpawn(voxelWorld)
            startObservingWaypoints("world_home")

            launch {
                repo.worlds.collect { list ->
                    _uiState.update { state ->
                        val active = list.firstOrNull { it.id == state.activeWorld.id } ?: state.activeWorld
                        state.copy(worlds = list, activeWorld = active)
                    }
                }
            }
            launch {
                repo.profile.collect { profile ->
                    if (profile != null) {
                        currentProfile = profile
                        val today = System.currentTimeMillis() / 86_400_000L
                        _uiState.update {
                            it.copy(
                                coins = profile.coins,
                                dailyStreak = profile.dailyStreak,
                                dailyRewardAvailable = profile.lastDailyClaimEpochDay < today,
                                avatar = profile.toAvatarConfig(),
                                activePet = PetType.entries.firstOrNull { p -> p.id == profile.activePetId } ?: PetType.SUNNY_PUP
                            )
                        }
                    }
                }
            }
            launch { repo.pets.collect { pets -> _uiState.update { it.copy(pets = pets) } } }
            launch { repo.missions.collect { missions -> _uiState.update { it.copy(missions = missions) } } }
            launch {
                repo.parentSettings.collect { ps ->
                    val today = System.currentTimeMillis() / 86_400_000L
                    if (lastCheckedPlaytimeEpochDay != today) {
                        lastCheckedPlaytimeEpochDay = today
                        saveStore.savePlaytimeEpochDay(today)
                        if (ps.minutesPlayedToday != 0) {
                            playtimeSecondsAccum = 0
                            saveStore.savePlaytimeSecondsAccum(0)
                            repo.saveParentSettings(ps.copy(minutesPlayedToday = 0))
                            return@collect
                        }
                    }
                    _uiState.update { it.copy(parentSettings = ps) }
                }
            }
            launch { repo.reports.collect { r -> _uiState.update { it.copy(reports = r) } } }
            launch {
                repo.quizProgress.collect { qp ->
                    if (qp != null) {
                        _uiState.update { state ->
                            state.copy(
                                quizStats = state.quizStats.copy(
                                    totalCorrect = qp.totalCorrect,
                                    totalAnswered = qp.totalAnswered,
                                    bestStreak = qp.bestStreak,
                                    brainXp = qp.brainXp,
                                    level = qp.level
                                )
                            )
                        }
                    }
                }
            }
            launch {
                repo.inventoryRows.collect { rows ->
                    val counts = mutableMapOf<ItemId, Int>()
                    val durs = mutableMapOf<ItemId, Int>()
                    for (row in rows) {
                        val id = runCatching { ItemId.valueOf(row.itemId) }.getOrNull() ?: continue
                        counts[id] = row.count
                        if (row.durability > 0) durs[id] = row.durability
                    }
                    _uiState.update { state ->
                        val curEq = state.equippedTool
                        val validEq = if (curEq != null && (counts[curEq] ?: 0) > 0) curEq else null
                        val maxSh = 50 + (if ((counts[ItemId.IRON_SHIELD] ?: 0) > 0) 50 else 0) +
                                (if ((counts[ItemId.CRYSTAL_ARMOR] ?: 0) > 0) 100 else 0)
                        state.copy(
                            bagItems = counts,
                            toolDurability = durs,
                            equippedTool = validEq,
                            maxShield = maxSh,
                            shield = state.shield.coerceAtMost(maxSh)
                        )
                    }
                }
            }
        }

        // Hook blaster projectile impacts, crystal drones, SlimeBots, and player damage
        voxelWorld.onBoltBlockHit = { _, _, _, block ->
            grantBlockDrops(block, fromBlaster = true)
        }
        voxelWorld.onDronePopped = { drone ->
            onDronePopped(drone)
        }
        voxelWorld.onBotPopped = { bot ->
            onBotPopped(bot)
        }
        voxelWorld.onPlayerDamaged = { dmg ->
            onPlayerDamaged(dmg)
        }

        // Start warm looping background music
        soundManager.setMusicTheme(WorldTheme.HOME, isNight = false)
        soundManager.startMusic()

        // Fast snappy splash -> live 3D 2-Universe lobby
        viewModelScope.launch {
            delay(950)
            _uiState.update { if (it.screen == AppScreen.SPLASH) it.copy(screen = AppScreen.LOBBY) else it }
        }

        // Fast 250ms detector for glowing 3D Quiz Chests + GTA-style Mission GPS distance & arrival!
        viewModelScope.launch {
            while (true) {
                delay(250)
                val s = _uiState.value
                if (s.screen == AppScreen.PLAY) {
                    val hasChest = playerController.nearbyQuizChest != null
                    if (s.nearbyQuizChestAvailable != hasChest) {
                        _uiState.update { it.copy(nearbyQuizChestAvailable = hasChest) }
                    }
                    val mission = s.activeMission
                    if (mission != null && mission.hasGpsTarget) {
                        val dx = mission.targetX - playerController.x
                        val dz = mission.targetZ - playerController.z
                        val dist = kotlin.math.sqrt(dx * dx + dz * dz)
                        val distMeters = dist.toInt().coerceAtLeast(0)
                        if (distMeters != s.missionDistanceMeters) {
                            _uiState.update { it.copy(missionDistanceMeters = distMeters) }
                        }
                        if (mission.type == DynamicMissionType.GO_TO_BEACON && dist <= 4.6f) {
                            advanceActiveMission(DynamicMissionType.GO_TO_BEACON, 1)
                        }
                    }
                }
            }
        }

        // 1-second tick for dynamic minimap refresh, Racing/Adventure timer, shield regen & alive bots sync
        viewModelScope.launch {
            while (true) {
                delay(1000)
                val s = _uiState.value
                if (s.screen == AppScreen.PLAY) {
                    voxelWorld.refreshMinimap(playerController.x, playerController.z)
                    val incTimer = s.activeWorld.theme == WorldTheme.RACING || s.activeWorld.theme == WorldTheme.ADVENTURE
                    val regenShield = if (playerController.hurtFlashTimer <= 0f && s.shield < s.maxShield) {
                        (s.shield + 4).coerceAtMost(s.maxShield)
                    } else s.shield
                    _uiState.update {
                        it.copy(
                            minimapTick = it.minimapTick + 1,
                            raceTimerSec = if (incTimer) it.raceTimerSec + 1 else it.raceTimerSec,
                            shield = regenShield,
                            botsAlive = voxelWorld.slimeBots.count { b -> !b.popped },
                            blocksEditedCount = voxelWorld.editedCount,
                            canUndo = voxelWorld.canUndo,
                            canRedo = voxelWorld.canRedo
                        )
                    }
                    playtimeSecondsAccum++
                    if (playtimeSecondsAccum >= 60) {
                        playtimeSecondsAccum = 0
                        saveStore.savePlaytimeSecondsAccum(0)
                        val updatedMinutes = s.parentSettings.minutesPlayedToday + 1
                        val nextPs = s.parentSettings.copy(minutesPlayedToday = updatedMinutes)
                        viewModelScope.launch(Dispatchers.IO) { repo.saveParentSettings(nextPs) }
                        if (ParentSecurity.isPlaytimeLimitReached(nextPs)) {
                            goHomeLobby()
                            showToast("Daily playtime limit reached (${nextPs.dailyLimitMinutes} min)!")
                        }
                    }
                }
            }
        }

        // Automatic periodic 60-second local autosave when unsaved edits exist
        viewModelScope.launch(Dispatchers.IO) {
            while (true) {
                delay(60_000)
                if (unsavedEdits && _uiState.value.screen == AppScreen.PLAY) {
                    persistCurrentWorldInternal(isAutoSave = true)
                }
            }
        }
    }

    fun updateFps(value: Int) {
        if (_uiState.value.fps != value) {
            _uiState.update { it.copy(fps = value) }
        }
    }

    fun navigateTo(screen: AppScreen) {
        val current = _uiState.value.screen
        if (current == AppScreen.PLAY || current == AppScreen.LOBBY) {
            previousScreen = current
        }
        _uiState.update { it.copy(screen = screen) }
    }

    fun navigateBack() {
        val current = _uiState.value.screen
        val target = if (
            (current == AppScreen.INVENTORY || current == AppScreen.CRAFTING || current == AppScreen.QUIZ) &&
            previousScreen == AppScreen.PLAY
        ) {
            AppScreen.PLAY
        } else {
            AppScreen.LOBBY
        }
        _uiState.update { it.copy(screen = target) }
    }

    fun goHomeLobby() {
        saveExactResumeSnapshot()
        if (unsavedEdits) {
            viewModelScope.launch(Dispatchers.IO) { persistCurrentWorldInternal(isAutoSave = true) }
        }
        previousScreen = AppScreen.LOBBY
        playerController.isFlying = false
        _uiState.update { it.copy(screen = AppScreen.LOBBY, isFlying = false, shopOpen = false) }
    }

    fun openNormalUniverse(startInBuildMode: Boolean = false) {
        val normal = _uiState.value.worlds.firstOrNull { it.id == VsmartRepository.NORMAL_UNIVERSE_ID }
            ?: WorldSummary(
                VsmartRepository.NORMAL_UNIVERSE_ID,
                "Normal Universe",
                WorldTheme.HOME,
                "Your World",
                false,
                ModerationStatus.APPROVED,
                0, 5, 0, System.currentTimeMillis(), 101, ""
            )
        openWorld(normal, startInBuildMode = startInBuildMode)
    }

    fun openQuizUniverse() {
        val quiz = _uiState.value.worlds.firstOrNull { it.id == VsmartRepository.QUIZ_UNIVERSE_ID }
            ?: WorldSummary(
                VsmartRepository.QUIZ_UNIVERSE_ID,
                "Quiz Universe",
                WorldTheme.FANTASY,
                "Brain Realm",
                false,
                ModerationStatus.APPROVED,
                0, 5, 0, System.currentTimeMillis(), 303, ""
            )
        openWorld(quiz, startInBuildMode = false)
    }

    fun openWorld(worldSummary: WorldSummary, startInBuildMode: Boolean = false) {
        val ps = _uiState.value.parentSettings
        if (ParentSecurity.isPlaytimeLimitReached(ps)) {
            soundManager.playError()
            showToast("Daily playtime limit reached (${ps.dailyLimitMinutes} min). Ask a parent in Parent Dashboard.")
            return
        }
        if (!isOpeningWorld.compareAndSet(false, true)) return
        viewModelScope.launch(Dispatchers.IO) {
            try {
                // Safely flush any pending edits from the previous world BEFORE loading the new one!
                if (unsavedEdits) {
                    persistCurrentWorldInternal(isAutoSave = true)
                }
                val dbEdits = repo.loadWorldEdits(worldSummary.id)
                    .map { Triple(Triple(it.x, it.y, it.z), it.blockId, true) }
                voxelWorld.loadTheme(worldSummary.theme, worldSummary.seed, worldSummary.editsDelta, dbEdits)
                if (worldSummary.id == VsmartRepository.QUIZ_UNIVERSE_ID) {
                    val qp = repo.getQuizProgress()
                    voxelWorld.applyQuizUniverseLevel(qp.level, animateBurst = false)
                }

                // Restore exact saved player position, camera facing angle, view mode & active mission!
                val savedPos = saveStore.loadPlayerState(worldSummary.id)
                val restoredMode: GameMode
                val restoredFirstPerson: Boolean
                val restoredVehicle: VehicleMode
                if (savedPos != null && !startInBuildMode) {
                    voxelWorld.ensureChunkAt(savedPos.x, savedPos.z)
                    playerController.teleportTo(voxelWorld, savedPos.x, savedPos.y, savedPos.z)
                    playerController.yaw = savedPos.yaw
                    playerController.pitch = savedPos.pitch.coerceIn(-0.14f, 1.06f)
                    playerController.isFirstPerson = savedPos.isFirstPerson
                    playerController.vehicleMode = savedPos.vehicleMode
                    restoredMode = savedPos.gameMode
                    restoredFirstPerson = savedPos.isFirstPerson
                    restoredVehicle = savedPos.vehicleMode
                } else {
                    playerController.resetToSpawn(voxelWorld)
                    restoredMode = if (startInBuildMode) GameMode.BUILD else GameMode.PLAY
                    restoredFirstPerson = false
                    restoredVehicle = VehicleMode.NONE
                }

                val savedMission = saveStore.loadMissionState(worldSummary.id)
                val completedCount = savedMission?.missionsCompleted ?: 0
                val chestPin = voxelWorld.quizChests.firstOrNull { !it.opened }
                val activeMission = savedMission?.mission ?: MissionGenerator.nextMission(
                    nextNumber = 1,
                    missionsCompleted = completedCount,
                    playerX = playerController.x,
                    playerZ = playerController.z,
                    isQuizUniverse = worldSummary.id == VsmartRepository.QUIZ_UNIVERSE_ID,
                    preferredChestX = chestPin?.x,
                    preferredChestZ = chestPin?.z
                ).also { saveStore.saveMissionState(worldSummary.id, it, completedCount) }

                val initDist = if (activeMission.hasGpsTarget) {
                    val dx = activeMission.targetX - playerController.x
                    val dz = activeMission.targetZ - playerController.z
                    kotlin.math.sqrt(dx * dx + dz * dz).toInt()
                } else 0

                startObservingWaypoints(worldSummary.id)
                saveStore.saveLastWorldId(worldSummary.id)
                unsavedEdits = false
                val isNight = _uiState.value.timeOfDay == TimeOfDay.NIGHT
                soundManager.setMusicTheme(worldSummary.theme, isNight)
                val visited = _uiState.value.visitedWorldIds + worldSummary.id
                if (visited.size >= 2) {
                    repo.incrementMission("m_worlds_2", 1)
                }
                _uiState.update {
                    it.copy(
                        activeWorld = worldSummary,
                        gameMode = restoredMode,
                        isFirstPerson = restoredFirstPerson,
                        isFlying = false,
                        vehicleMode = restoredVehicle,
                        adsZoomActive = false,
                        botWave = 0,
                        botsAlive = 0,
                        health = it.maxHealth,
                        shield = it.maxShield,
                        activeStamp = null,
                        activeChestQuestion = null,
                        chestWrongHint = null,
                        shopOpen = false,
                        activeMission = activeMission,
                        missionsCompleted = completedCount,
                        missionLevel = MissionGenerator.levelForCompleted(completedCount),
                        missionDistanceMeters = initDist,
                        starsCollectedInWorld = voxelWorld.collectibles.count { s -> s.collected },
                        totalStarsInWorld = voxelWorld.collectibles.size,
                        blocksEditedCount = voxelWorld.editedCount,
                        canUndo = voxelWorld.canUndo,
                        canRedo = voxelWorld.canRedo,
                        nextCheckpointIdx = 0,
                        raceLap = 1,
                        raceTimerSec = 0,
                        cropsHarvested = 0,
                        visitedWorldIds = visited,
                        screen = AppScreen.PLAY
                    )
                }
                if (savedPos != null && !startInBuildMode) {
                    showToast("Resumed where you left off!")
                }
            } finally {
                isOpeningWorld.set(false)
            }
        }
    }

    fun createNewWorld(name: String, theme: WorldTheme) {
        val cleanName = name.trim().ifBlank { "${theme.title} Build" }
        val newWorld = WorldSummary(
            id = "custom_${UUID.randomUUID().toString().take(8)}",
            name = cleanName,
            theme = theme,
            creatorName = _uiState.value.avatar.name,
            isCustom = true,
            moderationStatus = ModerationStatus.PRIVATE,
            starsCollected = 0,
            totalStars = 5,
            blocksEdited = 0,
            lastPlayedAt = System.currentTimeMillis(),
            seed = (1000..99999).random()
        )
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveWorld(newWorld)
            openWorld(newWorld, startInBuildMode = true)
        }
    }

    fun exportWorldShareCode(world: WorldSummary) {
        val delta = if (world.id == _uiState.value.activeWorld.id) voxelWorld.exportDeltaString() else world.editsDelta
        val code = WorldShareCodec.encode(world.name, world.theme, world.seed, delta)
        _uiState.update { it.copy(shareCodeExport = code) }
    }

    fun clearShareCodeExport() {
        _uiState.update { it.copy(shareCodeExport = null) }
    }

    fun importWorldShareCode(code: String) {
        val decoded = WorldShareCodec.decode(code)
        if (decoded == null) {
            soundManager.playError()
            showToast("Invalid share code format")
            return
        }
        val imported = WorldSummary(
            id = "shared_${UUID.randomUUID().toString().take(8)}",
            name = decoded.name,
            theme = decoded.theme,
            creatorName = "Imported",
            isCustom = true,
            moderationStatus = ModerationStatus.PRIVATE,
            starsCollected = 0,
            totalStars = 5,
            blocksEdited = if (decoded.delta.isBlank()) 0 else decoded.delta.split(";").size,
            lastPlayedAt = System.currentTimeMillis(),
            seed = decoded.seed,
            editsDelta = decoded.delta
        )
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveWorld(imported)
            soundManager.playSave()
            openWorld(imported, startInBuildMode = false)
            showToast("Imported ${imported.name}!")
        }
    }

    fun deleteWorld(worldId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteCustomWorld(worldId)
            showToast("Custom world removed")
        }
    }

    fun requestPublishWorld(world: WorldSummary) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveWorld(world.copy(moderationStatus = ModerationStatus.PENDING))
            showToast("Added to local Parent Review Queue!")
        }
    }

    fun approveWorldModeration(world: WorldSummary) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveWorld(world.copy(moderationStatus = ModerationStatus.APPROVED))
            showToast("${world.name} approved!")
        }
    }

    fun toggleGameMode() {
        _uiState.update {
            val next = if (it.gameMode == GameMode.PLAY) GameMode.BUILD else GameMode.PLAY
            it.copy(gameMode = next, activeStamp = null, toastMessage = if (next == GameMode.BUILD) "Build Mode" else "Play Mode")
        }
    }

    fun toggleFlyMode() {
        val next = !playerController.isFlying
        playerController.isFlying = next
        playerController.flyVerticalInput = 0f
        _uiState.update { it.copy(isFlying = next) }
        showToast(if (next) "Fly Mode ON" else "Fly Mode OFF")
    }

    fun selectHotbarIndex(idx: Int) {
        _uiState.update { it.copy(selectedBlockIndex = idx.coerceIn(0, it.hotbar.lastIndex), activeStamp = null) }
    }

    fun selectStamp(stamp: BuildStamp?) {
        _uiState.update {
            it.copy(activeStamp = if (it.activeStamp == stamp) null else stamp)
        }
    }

    fun equipBlockToHotbar(block: BlockType) {
        _uiState.update { state ->
            val existingIdx = state.hotbar.indexOf(block)
            if (existingIdx >= 0) {
                state.copy(selectedBlockIndex = existingIdx, activeStamp = null, toastMessage = "${block.displayName} selected")
            } else {
                val updated = state.hotbar.toMutableList()
                updated[state.selectedBlockIndex] = block
                state.copy(hotbar = updated, activeStamp = null, toastMessage = "${block.displayName} equipped")
            }
        }
    }

    fun rotateBuildSelection() {
        playerController.buildRotationSteps = (playerController.buildRotationSteps + 1) % 4
        _uiState.update {
            val next = (it.buildRotationDeg + 90) % 360
            it.copy(buildRotationDeg = next, toastMessage = "Rotation ${next}°")
        }
    }

    fun placeTargetedBlock() {
        val hit = playerController.currentTarget ?: run {
            showToast("Aim at a surface to build")
            return
        }
        val stamp = _uiState.value.activeStamp
        if (stamp != null) {
            val count = voxelWorld.placeStamp(hit.placeX, hit.placeY, hit.placeZ, stamp, playerController.buildRotationSteps)
            if (count > 0) {
                soundManager.playStampBuild()
                unsavedEdits = true
                syncEditState()
                showToast("Placed ${stamp.label} ($count blocks)")
                viewModelScope.launch(Dispatchers.IO) { repo.incrementMission("m_build_5", 5) }
                advanceActiveMission(DynamicMissionType.PLACE_BLOCKS, count.coerceAtLeast(1))
            }
            return
        }

        val block = _uiState.value.hotbar.getOrElse(_uiState.value.selectedBlockIndex) { BlockType.WOOD_PLANKS }
        if (voxelWorld.editBlock(hit.placeX, hit.placeY, hit.placeZ, block)) {
            soundManager.playPlaceBlock()
            unsavedEdits = true
            syncEditState()
            viewModelScope.launch(Dispatchers.IO) { repo.incrementMission("m_build_5", 1) }
            advanceActiveMission(DynamicMissionType.PLACE_BLOCKS, 1)
        }
    }

    fun breakTargetedBlock() {
        playerController.triggerToolSwing()
        val hit = playerController.currentTarget ?: run {
            showToast("Aim at a block or tree to mine")
            return
        }
        val block = hit.blockType
        val state = _uiState.value

        // Interactive Survival Blocks when tapped in Play Mode!
        if (state.gameMode == GameMode.PLAY) {
            when (block) {
                BlockType.CRAFT_TABLE, BlockType.FURNACE_BLOCK -> {
                    soundManager.playEquipTool()
                    navigateTo(AppScreen.CRAFTING)
                    return
                }
                BlockType.BED_BLOCK -> {
                    soundManager.playBedRest()
                    voxelWorld.clearMiningCrack()
                    soundManager.setMusicTheme(state.activeWorld.theme, isNight = false)
                    _uiState.update {
                        it.copy(timeOfDay = TimeOfDay.DAY, health = it.maxHealth, shield = it.maxShield)
                    }
                    showToast("Good morning! Health & Shield 100%!")
                    return
                }
                BlockType.CHEST_BLOCK -> {
                    val key = "${state.activeWorld.id}:${hit.x},${hit.y},${hit.z}"
                    if (!state.openedChestKeys.contains(key)) {
                        soundManager.playChestOpen()
                        val curBag = state.bagItems
                        val curDur = state.toolDurability
                        val loot = listOf(
                            ItemId.IRON_INGOT to 3,
                            ItemId.COPPER_INGOT to 3,
                            ItemId.GEAR_PART to 2,
                            ItemId.ENERGY_SNACK to 2,
                            ItemId.ENERGY_CELL to 8
                        ).map { (id, qty) ->
                            InventoryItemEntity(id.name, (curBag[id] ?: 0) + qty, curDur[id] ?: id.maxDurability)
                        }
                        viewModelScope.launch(Dispatchers.IO) {
                            repo.saveInventoryBatch(loot)
                            addCoins(40)
                        }
                        voxelWorld.spawnBurst(hit.x + 0.5f, hit.y + 1.0f, hit.z + 0.5f, 0xFFD23F, count = 16)
                        _uiState.update { it.copy(openedChestKeys = it.openedChestKeys + key) }
                        showToast("Treasure Chest! +40 Coins, Parts & Juice!")
                    } else {
                        showToast("Chest already looted!")
                    }
                    return
                }
                else -> {}
            }
        }

        // Progressive multi-tap mining with 3D crack overlay for stone & ore blocks
        val equipped = state.equippedTool
        val minTier = CraftingCatalog.minPickaxeTierFor(block)
        val curTier = if (equipped?.role == ToolRole.PICKAXE) equipped.tier else 0
        val damage = when {
            state.gameMode == GameMode.BUILD -> 1.0f
            block == BlockType.WHEAT || block == BlockType.OAK_LEAVES || block == BlockType.CHERRY_LEAVES -> 1.0f
            block == BlockType.OAK_LOG -> if (equipped?.role == ToolRole.AXE) 1.0f else 0.52f
            minTier > curTier && block != BlockType.METAL_CRATE -> 0.34f
            block == BlockType.STONE || block == BlockType.COAL_ORE || block == BlockType.COPPER_ORE ||
                    block == BlockType.IRON_ORE || block == BlockType.GOLD_ORE || block == BlockType.CRYSTAL_ORE ||
                    block == BlockType.GLOWSTONE || block == BlockType.LAVA_CRYSTAL -> {
                if (equipped?.role == ToolRole.PICKAXE) 0.5f + curTier * 0.25f else 0.48f
            }
            else -> 1.0f
        }
        val broke = voxelWorld.advanceMining(hit.x, hit.y, hit.z, damage)
        if (!broke) {
            soundManager.playMineStone()
            return
        }

        val wasWheat = block == BlockType.WHEAT
        if (voxelWorld.editBlock(hit.x, hit.y, hit.z, BlockType.AIR)) {
            unsavedEdits = true
            syncEditState()
            if (wasWheat) {
                soundManager.playHarvest()
                _uiState.update { it.copy(cropsHarvested = it.cropsHarvested + 1) }
                viewModelScope.launch(Dispatchers.IO) { addCoins(10) }
                grantBlockDrops(block, fromBlaster = false)
                showToast("Harvested Wheat! +10 Coins & Fiber")
            } else {
                when (block) {
                    BlockType.OAK_LOG, BlockType.WOOD_PLANKS, BlockType.WOOD_FENCE -> soundManager.playChopWood()
                    BlockType.COAL_ORE, BlockType.IRON_ORE, BlockType.COPPER_ORE,
                    BlockType.GOLD_ORE, BlockType.CRYSTAL_ORE, BlockType.METAL_CRATE,
                    BlockType.GLOWSTONE, BlockType.LAVA_CRYSTAL -> soundManager.playOreFound()
                    BlockType.STONE, BlockType.FLINT_STONE, BlockType.BRICK -> soundManager.playMineStone()
                    else -> soundManager.playBreakBlock()
                }
                grantBlockDrops(block, fromBlaster = false)
            }
            if (equipped != null && equipped.maxDurability > 0 && equipped.role != ToolRole.BLASTER) {
                consumeToolDurability(equipped)
            }
            viewModelScope.launch(Dispatchers.IO) { repo.incrementMission("m_break_3", 1) }
            advanceActiveMission(DynamicMissionType.MINE_BLOCKS, 1)
        }
    }

    private fun grantBlockDrops(block: BlockType, fromBlaster: Boolean) {
        val equipped = _uiState.value.equippedTool
        val minTier = CraftingCatalog.minPickaxeTierFor(block)
        val curTier = if (fromBlaster) 4 else if (equipped?.role == ToolRole.PICKAXE) equipped.tier else 0
        if (minTier > curTier && block != BlockType.METAL_CRATE) {
            showToast("Craft a Tier $minTier Pickaxe to harvest ${block.displayName}!")
        }

        val drop = CraftingCatalog.dropForBlock(block, equipped)
        val batch = mutableListOf<InventoryItemEntity>()
        val curBag = _uiState.value.bagItems
        val curDur = _uiState.value.toolDurability

        if (drop != null) {
            val (item, qty) = drop
            batch.add(InventoryItemEntity(item.name, (curBag[item] ?: 0) + qty, curDur[item] ?: item.maxDurability))
            if (!fromBlaster) {
                showToast("+${qty} ${item.shortName}")
            }
        }
        // Supply crates drop bonus mechanical parts for Blaster crafting!
        if (block == BlockType.METAL_CRATE) {
            val bonuses = listOf(ItemId.GEAR_PART to 2, ItemId.WIRE_COIL to 2, ItemId.FLINT to 2, ItemId.COPPER_INGOT to 2, ItemId.ENERGY_CELL to 5)
            bonuses.forEach { (bItem, bQty) ->
                batch.add(InventoryItemEntity(bItem.name, (curBag[bItem] ?: 0) + bQty, curDur[bItem] ?: bItem.maxDurability))
            }
            showToast("Supply Crate Loot! +Parts & Ammo!")
            viewModelScope.launch(Dispatchers.IO) { addCoins(25) }
        } else if (block == BlockType.CRYSTAL_ORE && curTier >= 3) {
            val bonusQty = (curBag[ItemId.ENERGY_CELL] ?: 0) + 2
            batch.add(InventoryItemEntity(ItemId.ENERGY_CELL.name, bonusQty, 0))
        }
        if (batch.isNotEmpty()) {
            viewModelScope.launch(Dispatchers.IO) { repo.saveInventoryBatch(batch) }
        }
    }

    private fun consumeToolDurability(tool: ItemId) {
        val curDur = _uiState.value.toolDurability[tool] ?: tool.maxDurability
        val curCount = _uiState.value.bagItems[tool] ?: 0
        if (curCount <= 0) return
        val nextDur = curDur - 1
        viewModelScope.launch(Dispatchers.IO) {
            if (nextDur <= 0) {
                val left = (curCount - 1).coerceAtLeast(0)
                repo.saveInventoryItem(tool, left, if (left > 0) tool.maxDurability else 0)
                soundManager.playError()
                showToast("${tool.label} broke! Craft another.")
            } else {
                repo.saveInventoryItem(tool, curCount, nextDur)
            }
        }
    }

    fun craftRecipe(recipe: CraftRecipe) {
        val curBag = _uiState.value.bagItems
        val curDur = _uiState.value.toolDurability
        val canCraft = recipe.ingredients.all { (item, needed) -> (curBag[item] ?: 0) >= needed }
        if (!canCraft) {
            soundManager.playError()
            showToast("Gather more materials first!")
            return
        }
        val updates = mutableListOf<InventoryItemEntity>()
        val tempCounts = curBag.toMutableMap()
        for ((item, needed) in recipe.ingredients) {
            val next = (tempCounts[item] ?: 0) - needed
            tempCounts[item] = next.coerceAtLeast(0)
            updates.add(InventoryItemEntity(item.name, tempCounts[item] ?: 0, curDur[item] ?: item.maxDurability))
        }
        val outNext = (tempCounts[recipe.output] ?: 0) + recipe.outputCount
        val outDur = if (recipe.output.maxDurability > 0) recipe.output.maxDurability else 0
        updates.add(InventoryItemEntity(recipe.output.name, outNext, outDur))

        viewModelScope.launch(Dispatchers.IO) {
            repo.saveInventoryBatch(updates)
            repo.incrementMission("m_craft_1", 1)
            if (recipe.category == CraftCategory.SMELT) soundManager.playSmelt() else soundManager.playCraftSuccess()
            if (recipe.output.isEquippable) {
                _uiState.update { it.copy(equippedTool = recipe.output) }
                showToast("Crafted & equipped ${recipe.output.label}!")
            } else {
                showToast("Crafted +${recipe.outputCount} ${recipe.output.label}!")
            }
        }
    }

    fun equipTool(item: ItemId?) {
        if (item == null) {
            _uiState.update { it.copy(equippedTool = null) }
            showToast("Bare hands equipped")
            return
        }
        if ((_uiState.value.bagItems[item] ?: 0) <= 0) {
            soundManager.playError()
            showToast("Craft ${item.label} first")
            return
        }
        soundManager.playEquipTool()
        _uiState.update { it.copy(equippedTool = item) }
        showToast("Equipped ${item.label}!")
    }

    fun fireEquippedBlaster() {
        val tool = _uiState.value.equippedTool
        if (tool == null || tool.role != ToolRole.BLASTER) {
            breakTargetedBlock()
            return
        }
        val ammo = _uiState.value.bagItems[ItemId.ENERGY_CELL] ?: 0
        if (ammo <= 0) {
            soundManager.playError()
            showToast("Out of Energy Cells! Craft Ammo in Workshop.")
            return
        }
        val (dx, dy, dz) = playerController.getAimDirection()
        val startX = playerController.x + dx * 0.9f
        val startY = playerController.y + 1.25f + dy * 0.4f
        val startZ = playerController.z + dz * 0.9f
        val color = CraftingCatalog.blasterBoltColor(tool)
        val power = CraftingCatalog.blasterPower(tool)

        playerController.triggerMuzzleFlash()
        soundManager.playBlasterFire(highPower = power >= 2)
        voxelWorld.fireBlasterBolt(startX, startY, startZ, dx, dy, dz, color, power)
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveInventoryItem(ItemId.ENERGY_CELL, ammo - 1, 0)
        }
    }

    private fun onDronePopped(drone: TargetDrone) {
        soundManager.playTargetPop()
        _uiState.update { it.copy(dronesPoppedCount = it.dronesPoppedCount + 1) }
        val curBag = _uiState.value.bagItems
        val curDur = _uiState.value.toolDurability
        val rewardItems = listOf(ItemId.GEAR_PART to 2, ItemId.WIRE_COIL to 2, ItemId.CRYSTAL_SHARD to 2, ItemId.RAW_GOLD to 1)
        val batch = rewardItems.map { (id, qty) ->
            InventoryItemEntity(id.name, (curBag[id] ?: 0) + qty, curDur[id] ?: id.maxDurability)
        }
        viewModelScope.launch(Dispatchers.IO) {
            addCoins(50)
            repo.saveInventoryBatch(batch)
            repo.incrementMission("m_drone_1", 1)
            showToast("Drone Popped! +50 Coins & Rare Parts!")
        }
        advanceActiveMission(DynamicMissionType.POP_TARGETS, 1)
    }

    private fun onBotPopped(bot: SlimeBot) {
        soundManager.playBotPop()
        val curBag = _uiState.value.bagItems
        val curDur = _uiState.value.toolDurability
        val coins = if (bot.kind == com.example.engine.BotKind.GOLEM) 65 else 25
        val loot = if (bot.kind == com.example.engine.BotKind.GOLEM) {
            listOf(ItemId.CRYSTAL_SHARD to 2, ItemId.STEEL_PLATE to 1, ItemId.ENERGY_CELL to 5)
        } else {
            listOf(ItemId.GEAR_PART to 1, ItemId.ENERGY_CELL to 3)
        }
        val batch = loot.map { (id, qty) ->
            InventoryItemEntity(id.name, (curBag[id] ?: 0) + qty, curDur[id] ?: id.maxDurability)
        }
        viewModelScope.launch(Dispatchers.IO) {
            addCoins(coins)
            repo.saveInventoryBatch(batch)
            showToast("${if (bot.kind == com.example.engine.BotKind.GOLEM) "Golem" else "SlimeBot"} Popped! +$coins Coins!")
        }
        _uiState.update { it.copy(botsAlive = voxelWorld.slimeBots.count { b -> !b.popped }) }
        advanceActiveMission(DynamicMissionType.POP_TARGETS, 1)
    }

    private fun onPlayerDamaged(damage: Int) {
        playerController.hurtFlashTimer = 0.45f
        val state = _uiState.value
        val shieldAbsorb = damage.coerceAtMost(state.shield)
        val remaining = damage - shieldAbsorb
        val nextShield = (state.shield - shieldAbsorb).coerceAtLeast(0)
        val nextHealth = (state.health - remaining).coerceAtLeast(0)
        if (shieldAbsorb > 0) soundManager.playShieldHit() else soundManager.playError()

        if (nextHealth <= 0) {
            // Kid-friendly safe respawn at home spawn pad with full Health & Shield!
            playerController.resetToSpawn(voxelWorld)
            _uiState.update {
                it.copy(health = it.maxHealth, shield = it.maxShield, vehicleMode = VehicleMode.NONE, hurtFlash = true)
            }
            showToast("Teleported to Spawn! Health restored!")
        } else {
            _uiState.update { it.copy(health = nextHealth, shield = nextShield, hurtFlash = true) }
        }
        viewModelScope.launch {
            delay(280)
            _uiState.update { it.copy(hurtFlash = false) }
        }
    }

    fun cycleWeather() {
        val next = _uiState.value.weatherType.next()
        voxelWorld.weather = next
        if (next == WeatherType.RAIN) soundManager.playThunder()
        _uiState.update { it.copy(weatherType = next) }
        showToast("Weather: ${next.label}")
    }

    fun cycleVehicle() {
        val next = when (playerController.vehicleMode) {
            VehicleMode.NONE -> VehicleMode.CAR
            VehicleMode.CAR -> VehicleMode.BOAT
            VehicleMode.BOAT -> VehicleMode.DRAGON
            VehicleMode.DRAGON -> VehicleMode.NONE
        }
        playerController.vehicleMode = next
        soundManager.playVehicleToggle()
        _uiState.update { it.copy(vehicleMode = next) }
        showToast(if (next == VehicleMode.NONE) "Walking on foot" else "Riding ${next.label}!")
    }

    fun toggleAdsZoom() {
        val next = !playerController.adsZoomActive
        playerController.adsZoomActive = next
        _uiState.update { it.copy(adsZoomActive = next) }
    }

    fun spawnBotWave() {
        val nextWave = _uiState.value.botWave + 1
        voxelWorld.spawnBotWave(playerController.x, playerController.z, nextWave)
        soundManager.playBlasterFire(highPower = true)
        _uiState.update {
            it.copy(botWave = nextWave, botsAlive = voxelWorld.slimeBots.count { b -> !b.popped })
        }
        showToast("Wave $nextWave Slime Bots! Blast them!")
    }

    fun useEnergySnack() {
        val count = _uiState.value.bagItems[ItemId.ENERGY_SNACK] ?: 0
        if (count <= 0) {
            showToast("Craft Berry Juice in Workshop!")
            return
        }
        soundManager.playHeal()
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveInventoryItem(ItemId.ENERGY_SNACK, count - 1, 0)
        }
        _uiState.update {
            it.copy(
                health = (it.health + 40).coerceAtMost(it.maxHealth),
                shield = (it.shield + 20).coerceAtMost(it.maxShield)
            )
        }
        showToast("Yum! +40 Health & +20 Shield!")
    }

    fun toggleMusic() {
        val next = !_uiState.value.settings.musicEnabled
        updateGameSettings { it.copy(musicEnabled = next) }
        showToast(if (next) "Music ON" else "Music OFF")
    }

    fun onAppPause() {
        soundManager.onAppPause()
        saveStore.savePlaytimeSecondsAccum(playtimeSecondsAccum)
        saveExactResumeSnapshot()
        // Immediately flush any unsaved voxel edits to Room SQLite so zero work is ever lost!
        if (unsavedEdits) {
            viewModelScope.launch(Dispatchers.IO + NonCancellable) {
                withContext(NonCancellable) {
                    persistCurrentWorldInternal(isAutoSave = true)
                }
            }
        }
    }

    fun saveExactResumeSnapshot() {
        val s = _uiState.value
        if (s.screen != AppScreen.PLAY) return
        saveStore.savePlayerState(
            worldId = s.activeWorld.id,
            x = playerController.x,
            y = playerController.y,
            z = playerController.z,
            yaw = playerController.yaw,
            pitch = playerController.pitch,
            isFirstPerson = playerController.isFirstPerson,
            gameMode = s.gameMode,
            vehicleMode = playerController.vehicleMode,
        )
        s.activeMission?.let { saveStore.saveMissionState(s.activeWorld.id, it, s.missionsCompleted) }
    }

    fun onAppResume() = soundManager.onAppResume()

    override fun onCleared() {
        autosaveJob?.cancel()
        soundManager.release()
        super.onCleared()
    }

    fun undoEdit() {
        if (voxelWorld.undo() != null) {
            unsavedEdits = true
            syncEditState()
            showToast("Undo")
        }
    }

    fun redoEdit() {
        if (voxelWorld.redo() != null) {
            unsavedEdits = true
            syncEditState()
            showToast("Redo")
        }
    }

    private fun syncEditState() {
        _uiState.update {
            it.copy(
                canUndo = voxelWorld.canUndo,
                canRedo = voxelWorld.canRedo,
                blocksEditedCount = voxelWorld.editedCount,
                minimapTick = it.minimapTick + 1
            )
        }
    }

    private fun scheduleDebouncedAutosave() {
        autosaveJob?.cancel()
        autosaveJob = viewModelScope.launch(Dispatchers.IO) {
            delay(1000)
            persistCurrentWorldInternal(isAutoSave = true)
        }
    }

    fun saveCurrentWorld() {
        viewModelScope.launch(Dispatchers.IO) {
            persistCurrentWorldInternal(isAutoSave = false)
        }
    }

    private suspend fun persistCurrentWorldInternal(isAutoSave: Boolean) {
        saveMutex.withLock {
            val active = _uiState.value.activeWorld
            val pending = voxelWorld.drainPendingSaveEdits()
            if (pending.isNotEmpty()) {
                val rows = pending.map { (pos, blockId) ->
                    WorldEditEntity(
                        worldId = active.id,
                        x = pos.first,
                        y = pos.second,
                        z = pos.third,
                        blockId = blockId
                    )
                }
                repo.saveWorldEdits(rows)
            }
            val updated = active.copy(
                editsDelta = voxelWorld.exportDeltaString(),
                blocksEdited = voxelWorld.editedCount,
                starsCollected = voxelWorld.collectibles.count { it.collected },
                totalStars = voxelWorld.collectibles.size,
                lastPlayedAt = System.currentTimeMillis()
            )
            repo.saveWorld(updated)
            unsavedEdits = false
            if (!isAutoSave) {
                soundManager.playSave()
                repo.incrementMission("m_save_1", 1)
                showToast("World saved! (${voxelWorld.editedCount} edits)")
            }
        }
    }

    fun onStarCollected(star: StarCollectible) {
        soundManager.playStarCollect()
        val collected = voxelWorld.collectibles.count { it.collected }
        _uiState.update { it.copy(starsCollectedInWorld = collected) }
        viewModelScope.launch(Dispatchers.IO) {
            addCoins(25)
            repo.incrementMission("m_stars_3", 1)
            showToast("+25 Coins! Golden Star collected")
        }
        advanceActiveMission(DynamicMissionType.COLLECT_STARS, 1)
    }

    fun onCheckpointHit(gate: CheckpointGate) {
        val now = System.currentTimeMillis()
        if (now - lastCheckpointTriggerMs < 900) return
        val s = _uiState.value
        val total = voxelWorld.checkpoints.size
        if (total == 0 || gate.index != s.nextCheckpointIdx) return
        lastCheckpointTriggerMs = now

        val nextIdx = (s.nextCheckpointIdx + 1) % total
        if (nextIdx == 0 && s.activeWorld.theme == WorldTheme.RACING) {
            soundManager.playLapComplete()
            val newLap = s.raceLap + 1
            viewModelScope.launch(Dispatchers.IO) { addCoins(40) }
            showToast("Lap ${s.raceLap} done! +40 Coins")
            _uiState.update { it.copy(nextCheckpointIdx = 0, raceLap = if (newLap > 3) 1 else newLap) }
        } else if (nextIdx == 0 && s.activeWorld.theme == WorldTheme.ADVENTURE) {
            soundManager.playLapComplete()
            viewModelScope.launch(Dispatchers.IO) { addCoins(60) }
            showToast("Parkour Summit Cleared! +60 Coins")
            _uiState.update { it.copy(nextCheckpointIdx = 0) }
        } else {
            soundManager.playCheckpoint()
            showToast("Checkpoint ${gate.index + 1}/$total!")
            _uiState.update { it.copy(nextCheckpointIdx = nextIdx) }
        }
    }

    fun cycleTimeOfDay() {
        val next = _uiState.value.timeOfDay.next()
        soundManager.setMusicTheme(_uiState.value.activeWorld.theme, isNight = next == TimeOfDay.NIGHT)
        _uiState.update { it.copy(timeOfDay = next) }
    }

    fun triggerSafeEmote(emote: SafeEmote) {
        soundManager.playEmote()
        playerController.triggerEmoteWave()
        _uiState.update { it.copy(activeEmoteBubble = emote.label) }
        viewModelScope.launch {
            delay(2800)
            _uiState.update { if (it.activeEmoteBubble == emote.label) it.copy(activeEmoteBubble = null) else it }
        }
    }

    fun claimDailyReward() {
        val p = currentProfile ?: return
        val today = System.currentTimeMillis() / 86_400_000L
        if (p.lastDailyClaimEpochDay >= today) return
        val reward = 50 + (p.dailyStreak.coerceAtMost(7) * 15)
        soundManager.playStarCollect()
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveProfile(
                p.copy(
                    coins = p.coins + reward,
                    dailyStreak = (p.dailyStreak % 7) + 1,
                    lastDailyClaimEpochDay = today
                )
            )
            showToast("Daily reward: +$reward Coins!")
        }
    }

    fun claimMissionReward(missionId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            val coins = repo.claimMission(missionId)
            if (coins > 0) {
                soundManager.playLapComplete()
                addCoins(coins)
                showToast("Mission complete! +$coins Coins")
            }
        }
    }

    // --- Avatar ---
    fun updateAvatar(transform: (AvatarConfig) -> AvatarConfig) {
        persistAvatar(transform(_uiState.value.avatar))
        viewModelScope.launch(Dispatchers.IO) { repo.incrementMission("m_avatar_1", 1) }
    }

    fun selectOrBuyHat(hat: HatStyle) {
        val av = _uiState.value.avatar
        if (av.unlockedHats.contains(hat.name)) {
            updateAvatar { it.copy(hatStyle = hat) }
        } else if (_uiState.value.coins >= hat.cost) {
            soundManager.playStarCollect()
            viewModelScope.launch(Dispatchers.IO) {
                spendCoins(hat.cost)
                updateAvatar { it.copy(hatStyle = hat, unlockedHats = it.unlockedHats + hat.name) }
                showToast("Unlocked ${hat.label}!")
            }
        } else {
            soundManager.playError()
            showToast("Need ${hat.cost} coins")
        }
    }

    fun selectOrBuyAccessory(acc: AccessoryStyle) {
        val av = _uiState.value.avatar
        if (av.unlockedAccessories.contains(acc.name)) {
            updateAvatar { it.copy(accessoryStyle = acc) }
        } else if (_uiState.value.coins >= acc.cost) {
            soundManager.playStarCollect()
            viewModelScope.launch(Dispatchers.IO) {
                spendCoins(acc.cost)
                updateAvatar { it.copy(accessoryStyle = acc, unlockedAccessories = it.unlockedAccessories + acc.name) }
                showToast("Unlocked ${acc.label}!")
            }
        } else {
            soundManager.playError()
            showToast("Need ${acc.cost} coins")
        }
    }

    fun updateBodyStyle(style: BodyStyle) = updateAvatar { it.copy(bodyStyle = style) }
    fun updateHairStyle(style: HairStyle) = updateAvatar { it.copy(hairStyle = style) }

    private fun persistAvatar(av: AvatarConfig) {
        val p = currentProfile ?: return
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveProfile(
                p.copy(
                    name = av.name.ifBlank { "SkyBuilder" },
                    bodyStyle = av.bodyStyle.name,
                    hairStyle = av.hairStyle.name,
                    hatStyle = av.hatStyle.name,
                    accessoryStyle = av.accessoryStyle.name,
                    skinColor = av.skinColor,
                    hairColor = av.hairColor,
                    shirtColor = av.shirtColor,
                    pantsColor = av.pantsColor,
                    shoeColor = av.shoeColor,
                    unlockedHatsCsv = av.unlockedHats.joinToString(","),
                    unlockedAccessoriesCsv = av.unlockedAccessories.joinToString(",")
                )
            )
        }
    }

    // --- Pets ---
    fun selectOrUnlockPet(pet: PetState) {
        val p = currentProfile ?: return
        if (pet.unlocked) {
            soundManager.playPlaceBlock()
            viewModelScope.launch(Dispatchers.IO) {
                repo.saveProfile(p.copy(activePetId = pet.type.id))
                showToast("${pet.type.displayName} is now following you!")
            }
        } else if (_uiState.value.coins >= pet.type.cost) {
            soundManager.playLapComplete()
            viewModelScope.launch(Dispatchers.IO) {
                spendCoins(pet.type.cost)
                repo.savePet(PetProgressEntity(pet.type.id, unlocked = true, happiness = 95, level = 1))
                repo.saveProfile(p.copy(activePetId = pet.type.id))
                showToast("Welcome ${pet.type.displayName}!")
            }
        } else {
            soundManager.playError()
            showToast("Earn ${pet.type.cost} coins to unlock")
        }
    }

    fun feedPet(pet: PetState) {
        if (!pet.unlocked) return
        soundManager.playHarvest()
        val newHappiness = (pet.happiness + 18).coerceAtMost(100)
        val newLevel = if (pet.happiness >= 90) pet.level + 1 else pet.level
        viewModelScope.launch(Dispatchers.IO) {
            repo.savePet(PetProgressEntity(pet.type.id, true, newHappiness, newLevel))
            repo.incrementMission("m_pet_1", 1)
            showToast("${pet.type.displayName} loved the snack!")
        }
    }

    // --- Safety, Friends, Parent Controls & Settings ---
    fun toggleBlockFriend(friendId: String) {
        _uiState.update { state ->
            state.copy(friends = state.friends.map { if (it.id == friendId) it.copy(blocked = !it.blocked) else it })
        }
    }

    fun reportWorld(worldId: String, worldName: String, reason: String) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.submitReport(worldId, worldName, reason)
            val ps = _uiState.value.parentSettings
            repo.saveParentSettings(ps.copy(reportsCount = ps.reportsCount + 1))
            showToast("Report logged for parent review")
        }
    }

    fun clearReports() {
        viewModelScope.launch(Dispatchers.IO) {
            repo.clearReports()
            repo.saveParentSettings(_uiState.value.parentSettings.copy(reportsCount = 0))
            showToast("Reports cleared")
        }
    }

    fun updateParentSettings(transform: (ParentSettings) -> ParentSettings) {
        val next = transform(_uiState.value.parentSettings)
        viewModelScope.launch(Dispatchers.IO) { repo.saveParentSettings(next) }
    }

    fun updateGameSettings(transform: (GameSettings) -> GameSettings) {
        val next = transform(_uiState.value.settings)
        soundManager.soundEnabled = next.soundEffects
        soundManager.hapticsEnabled = next.hapticsEnabled
        soundManager.musicVolume = next.musicVolume
        soundManager.musicEnabled = next.musicEnabled
        saveStore.saveGameSettings(next)
        _uiState.update { it.copy(settings = next) }
    }

    private suspend fun addCoins(amount: Int) {
        val p = currentProfile ?: return
        repo.saveProfile(p.copy(coins = p.coins + amount))
    }

    private suspend fun spendCoins(amount: Int) {
        val p = currentProfile ?: return
        repo.saveProfile(p.copy(coins = (p.coins - amount).coerceAtLeast(0)))
    }

    // --- Brain & Game Skill Quiz Mode ---
    fun selectQuizCategory(category: QuizCategory) {
        val stats = _uiState.value.quizStats
        val diff = QuizBank.pickDifficultyForLevel(stats.level, stats.currentStreak)
        val q = QuizBank.nextQuestion(category, diff, _uiState.value.currentQuizQuestion.id)
        _uiState.update {
            it.copy(
                quizCategory = category,
                currentQuizQuestion = q,
                quizFeedback = null
            )
        }
    }

    fun nextQuizQuestion() {
        val state = _uiState.value
        val diff = QuizBank.pickDifficultyForLevel(state.quizStats.level, state.quizStats.currentStreak)
        val q = QuizBank.nextQuestion(state.quizCategory, diff, state.currentQuizQuestion.id)
        _uiState.update { it.copy(currentQuizQuestion = q, quizFeedback = null) }
    }

    fun answerQuizQuestion(selectedIndex: Int, speedBonus: Boolean) {
        val state = _uiState.value
        if (state.quizFeedback != null) return
        val result = QuizEvaluator.evaluate(
            oldStats = state.quizStats,
            question = state.currentQuizQuestion,
            selectedIndex = selectedIndex,
            speedBonus = speedBonus
        )

        if (result.isThreeStreakBonus) {
            voxelWorld.spawnBonusStarsAround(playerController.x, playerController.y, playerController.z, count = 2)
            val curBag = state.bagItems
            val curDur = state.toolDurability
            val bonusLoot = listOf(
                InventoryItemEntity(ItemId.ENERGY_CELL.name, (curBag[ItemId.ENERGY_CELL] ?: 0) + 8, 0),
                InventoryItemEntity(ItemId.ENERGY_SNACK.name, (curBag[ItemId.ENERGY_SNACK] ?: 0) + 1, 0),
                InventoryItemEntity(ItemId.GEAR_PART.name, (curBag[ItemId.GEAR_PART] ?: 0) + 1, curDur[ItemId.GEAR_PART] ?: 0)
            )
            viewModelScope.launch(Dispatchers.IO) { repo.saveInventoryBatch(bonusLoot) }
        }

        if (result.feedback.isCorrect) {
            if (result.leveledUp || result.isThreeStreakBonus) soundManager.playLapComplete() else soundManager.playStarCollect()
        } else {
            soundManager.playError()
        }

        _uiState.update {
            it.copy(
                quizStats = result.updatedStats,
                quizFeedback = result.feedback,
                totalStarsInWorld = voxelWorld.collectibles.size
            )
        }

        viewModelScope.launch(Dispatchers.IO) {
            repo.saveQuizProgress(
                QuizProgressEntity(
                    id = 1,
                    totalCorrect = result.updatedStats.totalCorrect,
                    totalAnswered = result.updatedStats.totalAnswered,
                    bestStreak = result.updatedStats.bestStreak,
                    brainXp = result.updatedStats.brainXp,
                    level = result.updatedStats.level
                )
            )
            if (result.feedback.isCorrect) {
                addCoins(result.feedback.coinsEarned)
                repo.incrementMission("m_quiz_5", 1)
            }
        }
    }

    // --- Waypoints, Return Home, First-Person View & Live 3D Quiz Chests ---
    private fun startObservingWaypoints(worldId: String) {
        waypointJob?.cancel()
        waypointJob = viewModelScope.launch(Dispatchers.IO) {
            repo.observeWaypoints(worldId).collect { list ->
                val mapped = list.map {
                    WaypointPin(it.id, it.worldId, it.name, it.x, it.y, it.z, it.colorHex)
                }
                _uiState.update { it.copy(waypoints = mapped) }
            }
        }
    }

    fun saveCurrentWaypoint(name: String) {
        val activeWorldId = _uiState.value.activeWorld.id
        val palette = listOf(0x3DF5E0, 0xFFD23F, 0xFF6BB5, 0x42E67B, 0x9B6BFF)
        val color = palette[_uiState.value.waypoints.size % palette.size]
        val entity = WaypointEntity(
            id = "wp_${UUID.randomUUID().toString().take(8)}",
            worldId = activeWorldId,
            name = name.trim().ifBlank { "Pin" },
            x = playerController.x,
            y = playerController.y,
            z = playerController.z,
            colorHex = color
        )
        viewModelScope.launch(Dispatchers.IO) {
            repo.saveWaypoint(entity)
            soundManager.playPlaceBlock()
            showToast("Pinned \"${entity.name}\"!")
        }
    }

    fun deleteWaypoint(id: String) {
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteWaypoint(id)
            showToast("Waypoint removed")
        }
    }

    fun teleportToWaypoint(wp: WaypointPin) {
        playerController.teleportTo(voxelWorld, wp.x, wp.y, wp.z)
        voxelWorld.refreshMinimap(playerController.x, playerController.z)
        soundManager.playCheckpoint()
        _uiState.update { it.copy(minimapTick = it.minimapTick + 1) }
        showToast("Teleported to ${wp.name}!")
    }

    fun returnHomeSpawn() {
        playerController.teleportTo(voxelWorld, voxelWorld.spawnX, voxelWorld.spawnY, voxelWorld.spawnZ)
        voxelWorld.refreshMinimap(playerController.x, playerController.z)
        soundManager.playCheckpoint()
        _uiState.update { it.copy(minimapTick = it.minimapTick + 1) }
        showToast("Welcome back Home!")
    }

    fun toggleFirstPersonCamera() {
        val next = !playerController.isFirstPerson
        playerController.isFirstPerson = next
        _uiState.update { it.copy(isFirstPerson = next) }
        showToast(if (next) "First-Person View ON" else "Third-Person View ON")
    }

    fun startLiveQuizChallenge() {
        activeChestRef = null
        val stats = _uiState.value.quizStats
        val diff = QuizBank.pickDifficultyForLevel(stats.level, stats.currentStreak)
        val q = QuizBank.nextQuestion(QuizCategory.MIXED, diff, _uiState.value.activeChestQuestion?.id)
        soundManager.playEquipTool()
        _uiState.update { it.copy(activeChestQuestion = q, chestWrongHint = null) }
    }

    fun openNearbyQuizChest() {
        val chest = playerController.nearbyQuizChest ?: return
        if (chest.opened) return
        activeChestRef = chest
        val stats = _uiState.value.quizStats
        val diff = QuizBank.pickDifficultyForLevel(stats.level, stats.currentStreak)
        val q = QuizBank.nextQuestion(QuizCategory.MIXED, diff)
        soundManager.playEquipTool()
        _uiState.update { it.copy(activeChestQuestion = q, chestWrongHint = null) }
    }

    fun retryQuizChestQuestion() {
        val stats = _uiState.value.quizStats
        val diff = QuizBank.pickDifficultyForLevel(stats.level, stats.currentStreak)
        val q = QuizBank.nextQuestion(QuizCategory.MIXED, diff, _uiState.value.activeChestQuestion?.id)
        _uiState.update { it.copy(activeChestQuestion = q, chestWrongHint = null) }
    }

    fun closeQuizChestDialog() {
        activeChestRef = null
        _uiState.update { it.copy(activeChestQuestion = null, chestWrongHint = null) }
    }

    fun answerQuizChest(selectedIndex: Int) {
        val state = _uiState.value
        val q = state.activeChestQuestion ?: return
        val chest = activeChestRef
        if (selectedIndex == q.correctIndex) {
            val isChest = chest != null
            if (chest != null) {
                voxelWorld.markQuizChestOpened(chest)
                voxelWorld.spawnBonusStarsAround(chest.x, chest.y, chest.z, count = 1)
            } else {
                voxelWorld.spawnBurst(playerController.x, playerController.y + 1.4f, playerController.z, 0xFFD23F, count = 16)
            }
            val old = state.quizStats
            val xpGain = if (isChest) 45 else 40
            val coinGain = if (isChest) 60 else 35
            val newXp = old.brainXp + xpGain
            val newLevel = (newXp / QuizStats.XP_PER_LEVEL) + 1
            val leveledUp = newLevel > old.level

            if (leveledUp) {
                soundManager.playLapComplete()
                if (state.isQuizUniverse) {
                    voxelWorld.applyQuizUniverseLevel(newLevel, animateBurst = true)
                }
            } else if (isChest) {
                soundManager.playChestOpen()
            } else {
                soundManager.playStarCollect()
            }
            advanceActiveMission(DynamicMissionType.OPEN_QUIZ_CHEST, 1)

            val curBag = state.bagItems
            val curDur = state.toolDurability
            val loot = if (isChest) {
                listOf(
                    InventoryItemEntity(ItemId.ENERGY_CELL.name, (curBag[ItemId.ENERGY_CELL] ?: 0) + 12, 0),
                    InventoryItemEntity(ItemId.ENERGY_SNACK.name, (curBag[ItemId.ENERGY_SNACK] ?: 0) + 1, 0),
                    InventoryItemEntity(ItemId.GEAR_PART.name, (curBag[ItemId.GEAR_PART] ?: 0) + 1, curDur[ItemId.GEAR_PART] ?: 0),
                    InventoryItemEntity(ItemId.CRYSTAL_SHARD.name, (curBag[ItemId.CRYSTAL_SHARD] ?: 0) + 1, 0)
                )
            } else {
                listOf(
                    InventoryItemEntity(ItemId.ENERGY_CELL.name, (curBag[ItemId.ENERGY_CELL] ?: 0) + 6, 0),
                    InventoryItemEntity(ItemId.CRYSTAL_SHARD.name, (curBag[ItemId.CRYSTAL_SHARD] ?: 0) + 1, 0)
                )
            }
            val updatedStats = old.copy(
                totalCorrect = old.totalCorrect + 1,
                totalAnswered = old.totalAnswered + 1,
                currentStreak = old.currentStreak + 1,
                bestStreak = maxOf(old.bestStreak, old.currentStreak + 1),
                brainXp = newXp,
                level = newLevel
            )
            activeChestRef = null
            _uiState.update {
                it.copy(
                    activeChestQuestion = null,
                    chestWrongHint = null,
                    nearbyQuizChestAvailable = false,
                    quizStats = updatedStats,
                    totalStarsInWorld = voxelWorld.collectibles.size
                )
            }
            viewModelScope.launch(Dispatchers.IO) {
                addCoins(coinGain)
                repo.saveInventoryBatch(loot)
                repo.saveQuizProgress(
                    QuizProgressEntity(1, updatedStats.totalCorrect, updatedStats.totalAnswered, updatedStats.bestStreak, updatedStats.brainXp, updatedStats.level)
                )
                repo.incrementMission("m_quiz_5", 1)
                if (leveledUp && state.isQuizUniverse) {
                    showToast("UNIVERSE LEVEL $newLevel! New 3D Monument Built!")
                } else if (leveledUp) {
                    showToast("LEVEL $newLevel! +$coinGain Coins & Crystal!")
                } else if (isChest) {
                    showToast("Quiz Chest! +$coinGain Coins & +$xpGain XP!")
                } else {
                    showToast("Correct! +$coinGain Coins & +$xpGain XP!")
                }
            }
        } else {
            soundManager.playError()
            _uiState.update { it.copy(chestWrongHint = "Almost! Hint: ${q.hint}") }
        }
    }

    // --- Unlimited GTA-Style Missions + Weapon/Tool Shop ---
    fun toggleShop(open: Boolean? = null) {
        _uiState.update { it.copy(shopOpen = open ?: !it.shopOpen) }
    }

    fun buyShopItem(item: ShopItem) {
        val state = _uiState.value
        if (state.coins < item.priceCoins) {
            soundManager.playError()
            showToast("Need ${item.priceCoins} Coins! Complete Missions!")
            return
        }
        val curCount = state.bagItems[item.itemId] ?: 0
        val curDur = state.toolDurability[item.itemId] ?: item.itemId.maxDurability
        val nextCount = if (item.isConsumable) curCount + item.amount else curCount.coerceAtLeast(0) + item.amount
        val equipNow = item.itemId.role == ToolRole.BLASTER ||
            item.itemId.role == ToolRole.PICKAXE ||
            item.itemId.role == ToolRole.AXE ||
            item.itemId.role == ToolRole.SHOVEL

        soundManager.playStarCollect()
        viewModelScope.launch(Dispatchers.IO) {
            spendCoins(item.priceCoins)
            repo.saveInventoryItem(item.itemId, nextCount, curDur)
            // Automatically give starter ammo when buying a Blaster!
            if (item.itemId.role == ToolRole.BLASTER) {
                val curAmmo = state.bagItems[ItemId.ENERGY_CELL] ?: 0
                repo.saveInventoryItem(ItemId.ENERGY_CELL, curAmmo + 12, 0)
            }
        }
        if (equipNow) {
            _uiState.update { it.copy(equippedTool = item.itemId) }
        }
        showToast(if (equipNow) "Bought & Equipped ${item.name}!" else "Bought ${item.name}!")
    }

    fun equipShopItem(itemId: ItemId) {
        soundManager.playEquipTool()
        _uiState.update { it.copy(equippedTool = itemId) }
        showToast("Equipped ${itemId.shortName}!")
    }

    fun skipMission() {
        val s = _uiState.value
        val cur = s.activeMission ?: return
        val chestPin = voxelWorld.quizChests.firstOrNull { !it.opened }
        val next = MissionGenerator.nextMission(
            nextNumber = cur.number + 1,
            missionsCompleted = s.missionsCompleted,
            playerX = playerController.x,
            playerZ = playerController.z,
            avoidType = cur.type,
            isQuizUniverse = s.isQuizUniverse,
            preferredChestX = chestPin?.x,
            preferredChestZ = chestPin?.z
        )
        val dist = if (next.hasGpsTarget) {
            val dx = next.targetX - playerController.x
            val dz = next.targetZ - playerController.z
            kotlin.math.sqrt(dx * dx + dz * dz).toInt()
        } else 0
        saveStore.saveMissionState(s.activeWorld.id, next, s.missionsCompleted)
        _uiState.update { it.copy(activeMission = next, missionDistanceMeters = dist) }
        showToast("New Mission #${next.number}: ${next.title}")
    }

    private fun advanceActiveMission(type: DynamicMissionType, amount: Int) {
        val s = _uiState.value
        val cur = s.activeMission ?: return
        if (cur.type != type) return
        val nextProg = (cur.progress + amount).coerceAtMost(cur.goal)
        if (nextProg < cur.goal) {
            val updated = cur.copy(progress = nextProg)
            saveStore.saveMissionState(s.activeWorld.id, updated, s.missionsCompleted)
            _uiState.update { it.copy(activeMission = updated) }
            return
        }

        // Mission Complete! Reward Coins + XP + Level Up check + Auto-spawn next unlimited mission!
        val prevLevel = MissionGenerator.levelForCompleted(s.missionsCompleted)
        val newCompleted = s.missionsCompleted + 1
        val newLevel = MissionGenerator.levelForCompleted(newCompleted)
        val leveledUp = newLevel > prevLevel
        val levelBonus = if (leveledUp) 100 else 0
        val totalCoins = cur.rewardCoins + levelBonus

        soundManager.playLapComplete()
        voxelWorld.spawnBurst(playerController.x, playerController.y + 1.5f, playerController.z, 0xFFD23F, count = 20)

        val chestPin = voxelWorld.quizChests.firstOrNull { !it.opened }
        val nextMission = MissionGenerator.nextMission(
            nextNumber = cur.number + 1,
            missionsCompleted = newCompleted,
            playerX = playerController.x,
            playerZ = playerController.z,
            avoidType = cur.type,
            isQuizUniverse = s.isQuizUniverse,
            preferredChestX = chestPin?.x,
            preferredChestZ = chestPin?.z
        )
        val nextDist = if (nextMission.hasGpsTarget) {
            val dx = nextMission.targetX - playerController.x
            val dz = nextMission.targetZ - playerController.z
            kotlin.math.sqrt(dx * dx + dz * dz).toInt()
        } else 0
        saveStore.saveMissionState(s.activeWorld.id, nextMission, newCompleted)
        saveExactResumeSnapshot()

        val banner = if (leveledUp) {
            "LEVEL UP $newLevel! +$totalCoins Coins"
        } else {
            "MISSION #${cur.number} DONE! +$totalCoins Coins"
        }

        _uiState.update {
            it.copy(
                activeMission = nextMission,
                missionsCompleted = newCompleted,
                missionLevel = newLevel,
                missionDistanceMeters = nextDist,
                missionBannerText = banner
            )
        }
        viewModelScope.launch(Dispatchers.IO) {
            addCoins(totalCoins)
            val old = _uiState.value.quizStats
            val newXp = old.brainXp + cur.rewardXp
            val quizLvl = (newXp / QuizStats.XP_PER_LEVEL) + 1
            repo.saveQuizProgress(
                QuizProgressEntity(1, old.totalCorrect, old.totalAnswered, old.bestStreak, newXp, quizLvl)
            )
            if (quizLvl > old.level && _uiState.value.isQuizUniverse) {
                voxelWorld.applyQuizUniverseLevel(quizLvl, animateBurst = true)
            }
        }
        viewModelScope.launch {
            delay(2800)
            _uiState.update { if (it.missionBannerText == banner) it.copy(missionBannerText = null) else it }
        }
    }

    fun showToast(message: String) {
        _uiState.update { it.copy(toastMessage = message) }
        viewModelScope.launch {
            delay(2200)
            _uiState.update { if (it.toastMessage == message) it.copy(toastMessage = null) else it }
        }
    }
}
