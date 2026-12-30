package com.example

import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.runtime.getValue
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.model.AppScreen
import com.example.ui.GameViewModel
import com.example.ui.screens.AvatarScreen
import com.example.ui.screens.CraftingScreen
import com.example.ui.screens.FriendsScreen
import com.example.ui.screens.GamePlayScreen
import com.example.ui.screens.InventoryScreen
import com.example.ui.screens.LobbyScreen
import com.example.ui.screens.MissionsScreen
import com.example.ui.screens.ParentDashboardScreen
import com.example.ui.screens.PetsScreen
import com.example.ui.screens.QuizScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.SplashScreen
import com.example.ui.screens.WorldsScreen
import com.example.ui.theme.VsmartWorldTheme

class MainActivity : ComponentActivity() {
    private var activeVm: GameViewModel? = null

    private fun hideSystemBars() {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    override fun onPause() {
        super.onPause()
        activeVm?.onAppPause()
    }

    override fun onResume() {
        super.onResume()
        hideSystemBars()
        activeVm?.onAppResume()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemBars()
        setContent {
            val viewModel: GameViewModel = viewModel()
            activeVm = viewModel
            val state by viewModel.uiState.collectAsStateWithLifecycle()

            VsmartWorldTheme(darkTheme = state.settings.darkUiMode) {
                Crossfade(
                    targetState = state.screen,
                    animationSpec = tween(220),
                    label = "screen_crossfade"
                ) { screen ->
                    when (screen) {
                        AppScreen.SPLASH -> SplashScreen()

                        AppScreen.LOBBY -> LobbyScreen(
                            state = state,
                            voxelWorld = viewModel.voxelWorld,
                            player = viewModel.playerController,
                            onPlayNormal = { buildMode -> viewModel.openNormalUniverse(buildMode) },
                            onPlayQuiz = { viewModel.openQuizUniverse() },
                            onNavigate = { viewModel.navigateTo(it) }
                        )

                        AppScreen.PLAY -> GamePlayScreen(
                            state = state,
                            voxelWorld = viewModel.voxelWorld,
                            player = viewModel.playerController,
                            onBackHome = { viewModel.goHomeLobby() },
                            onNavigate = { viewModel.navigateTo(it) },
                            onToggleMode = { viewModel.toggleGameMode() },
                            onToggleFly = { viewModel.toggleFlyMode() },
                            onCycleTime = { viewModel.cycleTimeOfDay() },
                            onUndo = { viewModel.undoEdit() },
                            onRedo = { viewModel.redoEdit() },
                            onSave = { viewModel.saveCurrentWorld() },
                            onSelectHotbar = { viewModel.selectHotbarIndex(it) },
                            onSelectStamp = { viewModel.selectStamp(it) },
                            onPlaceBlock = { viewModel.placeTargetedBlock() },
                            onBreakBlock = { viewModel.breakTargetedBlock() },
                            onRotateBlock = { viewModel.rotateBuildSelection() },
                            onPrimaryAction = { viewModel.fireEquippedBlaster() },
                            onEquipTool = { viewModel.equipTool(it) },
                            onToggleMusic = { viewModel.toggleMusic() },
                            onEmote = { viewModel.triggerSafeEmote(it) },
                            onStarCollected = { viewModel.onStarCollected(it) },
                            onFpsSample = { viewModel.updateFps(it) },
                            onJumpSound = { viewModel.soundManager.playJump() },
                            onBounceSound = { viewModel.soundManager.playBounce() },
                            onFootstepSound = { viewModel.soundManager.playFootstep() },
                            onSplashSound = { viewModel.soundManager.playSplash() },
                            onThunderSound = { viewModel.soundManager.playThunder() },
                            onCycleWeather = { viewModel.cycleWeather() },
                            onCycleVehicle = { viewModel.cycleVehicle() },
                            onToggleAds = { viewModel.toggleAdsZoom() },
                            onSpawnBotWave = { viewModel.spawnBotWave() },
                            onUseSnack = { viewModel.useEnergySnack() },
                            onToggleFirstPerson = { viewModel.toggleFirstPersonCamera() },
                            onReturnHome = { viewModel.returnHomeSpawn() },
                            onSaveWaypoint = { name -> viewModel.saveCurrentWaypoint(name) },
                            onTeleportWaypoint = { wp -> viewModel.teleportToWaypoint(wp) },
                            onDeleteWaypoint = { id -> viewModel.deleteWaypoint(id) },
                            onOpenQuizChest = { viewModel.openNearbyQuizChest() },
                            onStartLiveQuiz = { viewModel.startLiveQuizChallenge() },
                            onAnswerQuizChest = { idx -> viewModel.answerQuizChest(idx) },
                            onRetryQuizChest = { viewModel.retryQuizChestQuestion() },
                            onCloseQuizChest = { viewModel.closeQuizChestDialog() },
                            onToggleShop = { open -> viewModel.toggleShop(open) },
                            onBuyShopItem = { item -> viewModel.buyShopItem(item) },
                            onEquipShopItem = { id -> viewModel.equipShopItem(id) },
                            onSkipMission = { viewModel.skipMission() },
                            onCheckpointHit = { viewModel.onCheckpointHit(it) }
                        )

                        AppScreen.WORLDS -> WorldsScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onOpenWorld = { w, build -> viewModel.openWorld(w, build) },
                            onCreateWorld = { name, theme -> viewModel.createNewWorld(name, theme) },
                            onDeleteWorld = { viewModel.deleteWorld(it) },
                            onSubmitPublish = { viewModel.requestPublishWorld(it) },
                            onReportWorld = { id, name, reason -> viewModel.reportWorld(id, name, reason) },
                            onExportShareCode = { viewModel.exportWorldShareCode(it) },
                            onClearShareCode = { viewModel.clearShareCodeExport() },
                            onImportShareCode = { viewModel.importWorldShareCode(it) }
                        )

                        AppScreen.AVATAR -> AvatarScreen(
                            state = state,
                            voxelWorld = viewModel.voxelWorld,
                            player = viewModel.playerController,
                            onBack = { viewModel.goHomeLobby() },
                            onUpdateAvatar = { viewModel.updateAvatar(it) },
                            onSelectBody = { viewModel.updateBodyStyle(it) },
                            onSelectHair = { viewModel.updateHairStyle(it) },
                            onSelectHat = { viewModel.selectOrBuyHat(it) },
                            onSelectAccessory = { viewModel.selectOrBuyAccessory(it) }
                        )

                        AppScreen.PETS -> PetsScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onSelectOrUnlockPet = { viewModel.selectOrUnlockPet(it) },
                            onFeedPet = { viewModel.feedPet(it) }
                        )

                        AppScreen.MISSIONS -> MissionsScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onClaimDaily = { viewModel.claimDailyReward() },
                            onClaimMission = { viewModel.claimMissionReward(it) }
                        )

                        AppScreen.FRIENDS -> FriendsScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onToggleBlock = { viewModel.toggleBlockFriend(it) },
                            onSendEmote = { name, emote -> viewModel.showToast("Sent \"${emote.label}\" to $name") }
                        )

                        AppScreen.INVENTORY -> InventoryScreen(
                            state = state,
                            onBack = { viewModel.navigateBack() },
                            onEquipBlock = { block -> viewModel.equipBlockToHotbar(block) }
                        )

                        AppScreen.CRAFTING -> CraftingScreen(
                            state = state,
                            onBack = { viewModel.navigateBack() },
                            onCraft = { recipe -> viewModel.craftRecipe(recipe) },
                            onEquipTool = { item -> viewModel.equipTool(item) }
                        )

                        AppScreen.QUIZ -> QuizScreen(
                            state = state,
                            onBack = { viewModel.navigateBack() },
                            onSelectCategory = { cat -> viewModel.selectQuizCategory(cat) },
                            onAnswer = { idx, speedBonus -> viewModel.answerQuizQuestion(idx, speedBonus) },
                            onNextQuestion = { viewModel.nextQuizQuestion() }
                        )

                        AppScreen.PARENTS -> ParentDashboardScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onUpdateParentSettings = { viewModel.updateParentSettings(it) },
                            onApproveWorld = { viewModel.approveWorldModeration(it) },
                            onClearReports = { viewModel.clearReports() }
                        )

                        AppScreen.SETTINGS -> SettingsScreen(
                            state = state,
                            onBack = { viewModel.goHomeLobby() },
                            onUpdateSettings = { viewModel.updateGameSettings(it) }
                        )
                    }
                }
            }
        }
    }
}
