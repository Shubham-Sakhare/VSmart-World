package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Redo
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material.icons.rounded.AutoFixHigh
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.CenterFocusStrong
import androidx.compose.material.icons.rounded.Cloud
import androidx.compose.material.icons.rounded.DirectionsCar
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Hardware
import androidx.compose.material.icons.rounded.HelpOutline
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LocalDrink
import androidx.compose.material.icons.rounded.LocalFlorist
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.rounded.MusicNote
import androidx.compose.material.icons.rounded.MusicOff
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.SentimentSatisfiedAlt
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.Videocam
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material.icons.rounded.ZoomIn
import androidx.compose.material.icons.rounded.ZoomOut
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.engine.BuildStamp
import com.example.engine.CameraViewMode
import com.example.engine.CheckpointGate
import com.example.engine.PlayerController
import com.example.engine.StarCollectible
import com.example.engine.VoxelGameSurface
import com.example.engine.VoxelWorld
import com.example.model.AppScreen
import com.example.model.BlockType
import com.example.model.GameMode
import com.example.model.ItemId
import com.example.model.SafeEmote
import androidx.compose.ui.graphics.drawscope.Stroke
import com.example.model.ShopItem
import com.example.model.ToolRole
import com.example.model.VehicleMode
import com.example.model.WaypointPin
import com.example.model.WeatherType
import com.example.model.WorldTheme
import com.example.ui.GameUiState
import com.example.ui.components.ActionPad
import com.example.ui.components.BlockHotbar
import com.example.ui.components.BuildStampPickerRow
import com.example.ui.components.CoinBadge
import com.example.ui.components.ControlsGuideOverlay
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.QuickQuizChestOverlay
import com.example.ui.components.SafeEmotePickerRow
import com.example.ui.components.StarCounterBadge
import com.example.ui.components.VirtualJoystick
import com.example.ui.components.WaypointsPanelOverlay
import com.example.ui.components.WeaponShopOverlay
import com.example.ui.components.WorldMinimap
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import kotlin.math.floor

/**
 * Full-bleed Horizontal (Landscape) Gaming HUD.
 * Maximizes the open 3D viewport center with a sleek single-row top bar, rotating compass ribbon,
 * FPS chip, compact left minimap + zoom controls, ergonomic right thumb action arc, and collapsible Stamps drawer.
 */
@Composable
fun GamePlayScreen(
    state: GameUiState,
    voxelWorld: VoxelWorld,
    player: PlayerController,
    onBackHome: () -> Unit,
    onNavigate: (AppScreen) -> Unit,
    onToggleMode: () -> Unit,
    onToggleFly: () -> Unit,
    onCycleTime: () -> Unit,
    onUndo: () -> Unit,
    onRedo: () -> Unit,
    onSave: () -> Unit,
    onSelectHotbar: (Int) -> Unit,
    onSelectStamp: (BuildStamp?) -> Unit,
    onPlaceBlock: () -> Unit,
    onBreakBlock: () -> Unit,
    onRotateBlock: () -> Unit,
    onPrimaryAction: () -> Unit,
    onEquipTool: (ItemId?) -> Unit,
    onToggleMusic: () -> Unit,
    onEmote: (SafeEmote) -> Unit,
    onStarCollected: (StarCollectible) -> Unit,
    onFpsSample: (Int) -> Unit,
    onJumpSound: () -> Unit,
    onBounceSound: () -> Unit,
    onFootstepSound: () -> Unit = {},
    onSplashSound: () -> Unit = {},
    onThunderSound: () -> Unit = {},
    onCycleWeather: () -> Unit = {},
    onCycleVehicle: () -> Unit = {},
    onToggleAds: () -> Unit = {},
    onSpawnBotWave: () -> Unit = {},
    onUseSnack: () -> Unit = {},
    onToggleFirstPerson: () -> Unit = {},
    onReturnHome: () -> Unit = {},
    onSaveWaypoint: (String) -> Unit = {},
    onTeleportWaypoint: (WaypointPin) -> Unit = {},
    onDeleteWaypoint: (String) -> Unit = {},
    onOpenQuizChest: () -> Unit = {},
    onStartLiveQuiz: () -> Unit = {},
    onAnswerQuizChest: (Int) -> Unit = {},
    onRetryQuizChest: () -> Unit = {},
    onCloseQuizChest: () -> Unit = {},
    onToggleShop: (Boolean?) -> Unit = {},
    onBuyShopItem: (ShopItem) -> Unit = {},
    onEquipShopItem: (ItemId) -> Unit = {},
    onSkipMission: () -> Unit = {},
    onCheckpointHit: (CheckpointGate) -> Unit
) {
    BackHandler { onBackHome() }

    var showEmotes by remember { mutableStateOf(false) }
    var showStamps by remember { mutableStateOf(false) }
    var showWaypoints by remember { mutableStateOf(false) }
    var showControls by remember { mutableStateOf(false) }
    var isCrouching by remember { mutableStateOf(false) }
    var isSprinting by remember { mutableStateOf(false) }

    val selectedBlock = state.hotbar.getOrElse(state.selectedBlockIndex) { BlockType.WOOD_PLANKS }
    val headingDeg = (((-Math.toDegrees(player.yaw.toDouble()).toInt()) % 360) + 360) % 360
    val cardinal = when (((headingDeg + 22) / 45) % 8) {
        0 -> "N"
        1 -> "NE"
        2 -> "E"
        3 -> "SE"
        4 -> "S"
        5 -> "SW"
        6 -> "W"
        else -> "NW"
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Real hardware-accelerated 3D OpenGL ES Voxel World (100% fullscreen landscape!)
        VoxelGameSurface(
            world = voxelWorld,
            player = player,
            cameraMode = CameraViewMode.GAMEPLAY,
            avatarConfig = state.avatar,
            activePet = state.activePet,
            timeOfDay = state.timeOfDay,
            graphicsQuality = state.settings.quality,
            gameMode = state.gameMode,
            cameraSensitivity = state.settings.cameraSensitivity,
            invertY = state.settings.invertY,
            selectedBlock = selectedBlock,
            activeStamp = state.activeStamp,
            activeCheckpointIndex = state.nextCheckpointIdx,
            autoDayNight = state.settings.autoDayNight,
            equippedTool = state.equippedTool,
            waypoints = state.waypoints,
            activeMission = state.activeMission,
            onFpsSample = onFpsSample,
            onStarCollected = onStarCollected,
            onJumpSound = onJumpSound,
            onBounceSound = onBounceSound,
            onFootstepSound = onFootstepSound,
            onSplashSound = onSplashSound,
            onThunderSound = onThunderSound,
            onCheckpointHit = onCheckpointHit,
            onTapWorld = {
                if (state.gameMode == GameMode.BUILD) onPlaceBlock()
                else if (state.equippedTool?.role == ToolRole.BLASTER) onPrimaryAction()
            },
            modifier = Modifier.fillMaxSize()
        )

        // Subtle hurt flash border feedback (kid-friendly soft coral pulse)
        AnimatedVisibility(
            visible = state.hurtFlash,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier.fillMaxSize()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .border(8.dp, Color(0x99FF5C75))
            )
        }

        // Center Reticle OR Glowing Blaster ADS Scope Overlay
        val scoping = state.adsZoomActive && state.equippedTool?.role == ToolRole.BLASTER && state.gameMode == GameMode.PLAY
        if (scoping) {
            Canvas(modifier = Modifier.size(164.dp).align(Alignment.Center)) {
                val c = Offset(size.width / 2f, size.height / 2f)
                val r = size.minDimension * 0.44f
                val scopeCol = Color(0xFF40F7FF)
                drawCircle(scopeCol.copy(alpha = 0.88f), radius = r, center = c, style = Stroke(width = 3.dp.toPx()))
                drawCircle(scopeCol.copy(alpha = 0.4f), radius = r * 0.52f, center = c, style = Stroke(width = 1.5.dp.toPx()))
                drawLine(scopeCol, Offset(c.x - r - 10.dp.toPx(), c.y), Offset(c.x - 10.dp.toPx(), c.y), 2.dp.toPx())
                drawLine(scopeCol, Offset(c.x + 10.dp.toPx(), c.y), Offset(c.x + r + 10.dp.toPx(), c.y), 2.dp.toPx())
                drawLine(scopeCol, Offset(c.x, c.y - r - 10.dp.toPx()), Offset(c.x, c.y - 10.dp.toPx()), 2.dp.toPx())
                drawLine(scopeCol, Offset(c.x, c.y + 10.dp.toPx()), Offset(c.x, c.y + r + 10.dp.toPx()), 2.dp.toPx())
                drawCircle(Color(0xFFFFD23F), radius = 3.dp.toPx(), center = c)
            }
        } else {
            Canvas(
                modifier = Modifier
                    .size(20.dp)
                    .align(Alignment.Center)
            ) {
                val c = Offset(size.width / 2f, size.height / 2f)
                val col = if (state.gameMode == GameMode.BUILD) Color(0xFFFFD23F) else Color.White.copy(alpha = 0.85f)
                drawLine(col, Offset(c.x - 7.dp.toPx(), c.y), Offset(c.x - 2.dp.toPx(), c.y), 2.5f)
                drawLine(col, Offset(c.x + 2.dp.toPx(), c.y), Offset(c.x + 7.dp.toPx(), c.y), 2.5f)
                drawLine(col, Offset(c.x, c.y - 7.dp.toPx()), Offset(c.x, c.y - 2.dp.toPx()), 2.5f)
                drawLine(col, Offset(c.x, c.y + 2.dp.toPx()), Offset(c.x, c.y + 7.dp.toPx()), 2.5f)
            }
        }

        // TOP SINGLE-ROW WIDE GAMING BAR
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .windowInsetsPadding(WindowInsets.displayCutout)
                .padding(horizontal = 12.dp, vertical = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                // Home Lobby
                Surface(
                    shape = CircleShape,
                    color = Color(0xCC162235),
                    modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.3f), CircleShape)
                ) {
                    IconButton(onClick = onBackHome, modifier = Modifier.testTag("hud_home_button")) {
                        Icon(Icons.Rounded.Home, contentDescription = "Back to lobby", tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                }

                // World Name + Stars + FPS chip
                Surface(
                    shape = CircleShape,
                    color = Color(0xB8162235),
                    modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.22f), CircleShape)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = state.activeWorld.name,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            maxLines = 1
                        )
                        StarCounterBadge(state.starsCollectedInWorld, state.totalStarsInWorld)
                        Text(
                            text = "${state.fps} FPS",
                            color = if (state.fps >= 45) Color(0xFF42E67B) else SunlitAmber,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp
                        )
                    }
                }

                Spacer(Modifier.width(4.dp))

                // Center Compass + Optional Mini-Game Timer
                Surface(
                    shape = CircleShape,
                    color = Color(0xB8162235),
                    modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.25f), CircleShape)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        val _tick = state.minimapTick
                        if (_tick < -1) Spacer(Modifier.width(0.dp))
                        Text(
                            text = "$cardinal ${headingDeg}°  X:${floor(player.x).toInt()} Z:${floor(player.z).toInt()}",
                            color = Color(0xFF9CD0FF),
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                        val miniGameText = when (state.activeWorld.theme) {
                            WorldTheme.RACING -> "LAP ${state.raceLap}/3 • CP ${state.nextCheckpointIdx + 1}/4 • ${state.raceTimerSec / 60}:${"%02d".format(state.raceTimerSec % 60)}"
                            WorldTheme.ADVENTURE -> "CP ${state.nextCheckpointIdx + 1}/3 • ${state.raceTimerSec / 60}:${"%02d".format(state.raceTimerSec % 60)}"
                            WorldTheme.FARM -> "CROPS ${state.cropsHarvested}"
                            else -> null
                        }
                        if (miniGameText != null) {
                            Text(
                                text = "• $miniGameText",
                                color = SunlitAmber,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                    }
                }

                Spacer(Modifier.width(4.dp))

                CoinBadge(coins = state.coins)

                // Compact Health + Energy Shield bar
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color(0xC4162235),
                    modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.24f), RoundedCornerShape(12.dp))
                ) {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(2.dp),
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 5.dp)
                    ) {
                        val hpFrac = (state.health.toFloat() / state.maxHealth.coerceAtLeast(1)).coerceIn(0f, 1f)
                        val shFrac = (state.shield.toFloat() / state.maxShield.coerceAtLeast(1)).coerceIn(0f, 1f)
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                            Icon(Icons.Rounded.Favorite, contentDescription = "Health", tint = Color(0xFFFF6B8B), modifier = Modifier.size(10.dp))
                            Box(modifier = Modifier.width(42.dp).height(5.dp).background(Color.White.copy(alpha = 0.18f), CircleShape)) {
                                Box(modifier = Modifier.fillMaxWidth(hpFrac).height(5.dp).background(if (hpFrac > 0.35f) Color(0xFF42E67B) else Color(0xFFFF5C75), CircleShape))
                            }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                            Icon(Icons.Rounded.Shield, contentDescription = "Shield", tint = Color(0xFF40F7FF), modifier = Modifier.size(10.dp))
                            Box(modifier = Modifier.width(42.dp).height(4.dp).background(Color.White.copy(alpha = 0.18f), CircleShape)) {
                                Box(modifier = Modifier.fillMaxWidth(shFrac).height(4.dp).background(Color(0xFF40F7FF), CircleShape))
                            }
                        }
                    }
                }

                if (state.gameMode == GameMode.BUILD) {
                    HudCircleIcon(Icons.AutoMirrored.Rounded.Undo, "Undo", state.canUndo, onClick = onUndo)
                    HudCircleIcon(Icons.AutoMirrored.Rounded.Redo, "Redo", state.canRedo, onClick = onRedo)
                    HudCircleIcon(Icons.Rounded.Save, "Save", true, MeadowEmerald, onSave)
                }

                if (state.isQuizUniverse) {
                    Surface(
                        shape = CircleShape,
                        color = Color(0xD8312169),
                        modifier = Modifier
                            .border(1.5.dp, SunlitAmber.copy(alpha = 0.78f), CircleShape)
                            .clickable(onClick = onStartLiveQuiz)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Rounded.Psychology, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(14.dp))
                            Text(
                                text = "LVL ${state.quizStats.level}",
                                color = Color.White,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                            Box(
                                modifier = Modifier
                                    .width(42.dp)
                                    .height(5.dp)
                                    .background(Color.White.copy(alpha = 0.22f), CircleShape)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth(state.quizStats.xpProgress.coerceIn(0.05f, 1f))
                                        .height(5.dp)
                                        .background(SunlitAmber, CircleShape)
                                )
                            }
                        }
                    }
                }

                HudCircleIcon(
                    icon = Icons.Rounded.LocationOn,
                    contentDescription = "Waypoints and Return Home Teleport",
                    enabled = true,
                    tint = SkyAzure,
                    onClick = { showWaypoints = !showWaypoints }
                )
                HudCircleIcon(
                    icon = if (state.isFirstPerson) Icons.Rounded.Visibility else Icons.Rounded.Videocam,
                    contentDescription = if (state.isFirstPerson) "First-Person View Active" else "Switch to First-Person View",
                    enabled = true,
                    tint = if (state.isFirstPerson) SunlitAmber else Color.White,
                    onClick = onToggleFirstPerson
                )
                HudCircleIcon(
                    icon = Icons.Rounded.ShoppingBag,
                    contentDescription = "Open Weapon and Tool Shop",
                    enabled = true,
                    tint = SunlitAmber,
                    onClick = { onToggleShop(true) }
                )
                HudCircleIcon(
                    icon = Icons.Rounded.Hardware,
                    contentDescription = "Open Crafting Workshop",
                    enabled = true,
                    tint = Color(0xFFFFD97D),
                    onClick = { onNavigate(AppScreen.CRAFTING) }
                )
                HudCircleIcon(
                    icon = if (state.settings.musicEnabled) Icons.Rounded.MusicNote else Icons.Rounded.MusicOff,
                    contentDescription = "Toggle Background Music",
                    enabled = true,
                    tint = if (state.settings.musicEnabled) Color(0xFF42E67B) else Color.White.copy(alpha = 0.55f),
                    onClick = onToggleMusic
                )
                HudCircleIcon(Icons.Rounded.WbSunny, state.timeOfDay.label, true, SunlitAmber, onCycleTime)
                HudCircleIcon(Icons.Rounded.HelpOutline, "Controls Guide", true, Color(0xFF9CD0FF)) {
                    showControls = !showControls
                }

                // Mode Switch Play / Build
                Surface(
                    shape = CircleShape,
                    color = if (state.gameMode == GameMode.BUILD) SunlitAmber else MeadowEmerald,
                    shadowElevation = 3.dp,
                    modifier = Modifier
                        .border(1.5.dp, Color.White.copy(alpha = 0.55f), CircleShape)
                        .clickable(onClick = onToggleMode)
                        .testTag("hud_mode_toggle")
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 13.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = if (state.gameMode == GameMode.BUILD) Icons.Rounded.Build else Icons.Rounded.SportsEsports,
                            contentDescription = "Toggle Build and Play Mode",
                            tint = if (state.gameMode == GameMode.BUILD) Color(0xFF4A2E00) else Color.White,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(5.dp))
                        Text(
                            text = if (state.gameMode == GameMode.BUILD) "BUILD" else "PLAY",
                            color = if (state.gameMode == GameMode.BUILD) Color(0xFF4A2E00) else Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp
                        )
                    }
                }
            }

            Spacer(Modifier.height(4.dp))
            SafeEmotePickerRow(visible = showEmotes, onSelectEmote = {
                showEmotes = false
                onEmote(it)
            })
            AnimatedVisibility(visible = state.activeEmoteBubble != null, enter = fadeIn(), exit = fadeOut()) {
                state.activeEmoteBubble?.let { msg ->
                    Surface(
                        shape = CircleShape,
                        color = SkyAzure,
                        shadowElevation = 4.dp,
                        modifier = Modifier
                            .padding(top = 4.dp)
                            .border(1.5.dp, Color.White, CircleShape)
                    ) {
                        Text(
                            text = "${state.avatar.name}: \"$msg\"",
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp)
                        )
                    }
                }
            }
            FloatingGameToast(message = state.toastMessage, modifier = Modifier.padding(top = 4.dp))
            AnimatedVisibility(visible = state.missionBannerText != null, enter = fadeIn(), exit = fadeOut()) {
                state.missionBannerText?.let { banner ->
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = Color(0xF0113328),
                        shadowElevation = 8.dp,
                        modifier = Modifier
                            .padding(top = 6.dp)
                            .border(2.dp, SunlitAmber, RoundedCornerShape(16.dp))
                    ) {
                        Text(
                            text = banner,
                            color = SunlitAmber,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            modifier = Modifier.padding(horizontal = 18.dp, vertical = 8.dp)
                        )
                    }
                }
            }
        }

        // LEFT SIDE: Compact GPS Minimap + GTA-style Unlimited Mission Tracker Card!
        Row(
            modifier = Modifier
                .align(Alignment.TopStart)
                .windowInsetsPadding(WindowInsets.displayCutout)
                .padding(start = 12.dp, top = 66.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Top
        ) {
            Column(
                verticalArrangement = Arrangement.spacedBy(4.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                WorldMinimap(
                    world = voxelWorld,
                    player = player,
                    refreshTick = state.minimapTick,
                    waypoints = state.waypoints,
                    activeMission = state.activeMission
                )
                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .clickable { player.adjustZoom(0.84f) }
                    ) {
                        Surface(
                            shape = CircleShape,
                            color = Color(0xBA162235),
                            modifier = Modifier.size(34.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.ZoomIn, contentDescription = "Zoom In", tint = Color.White, modifier = Modifier.size(18.dp))
                            }
                        }
                    }
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .clickable { player.adjustZoom(1.18f) }
                    ) {
                        Surface(
                            shape = CircleShape,
                            color = Color(0xBA162235),
                            modifier = Modifier.size(34.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.ZoomOut, contentDescription = "Zoom Out", tint = Color.White, modifier = Modifier.size(18.dp))
                            }
                        }
                    }
                }
            }

            // Compact GTA-Style Mission Card right next to GPS Minimap
            state.activeMission?.let { mission ->
                val accent = Color(mission.type.accentHex)
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xCC0D1B2E),
                    modifier = Modifier
                        .widthIn(min = 148.dp, max = 188.dp)
                        .border(1.4.dp, accent.copy(alpha = 0.78f), RoundedCornerShape(14.dp))
                ) {
                    Column(
                        modifier = Modifier.padding(start = 10.dp, end = 4.dp, top = 7.dp, bottom = 7.dp),
                        verticalArrangement = Arrangement.spacedBy(3.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "M#${mission.number} • LVL ${state.missionLevel}",
                                color = accent,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp
                            )
                            Text(
                                text = "+${mission.rewardCoins}c",
                                color = SunlitAmber,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 10.sp,
                                modifier = Modifier.padding(end = 6.dp)
                            )
                        }
                        Text(
                            text = mission.title,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            maxLines = 1,
                            modifier = Modifier.padding(end = 6.dp)
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(5.dp)
                                        .background(Color.White.copy(alpha = 0.18f), CircleShape)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth(mission.fraction.coerceIn(0.06f, 1f))
                                            .height(5.dp)
                                            .background(accent, CircleShape)
                                    )
                                }
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = if (mission.hasGpsTarget) {
                                        if (mission.goal > 1) "${mission.progress}/${mission.goal} • ${state.missionDistanceMeters}m"
                                        else "GPS ${state.missionDistanceMeters}m →"
                                    } else {
                                        "${mission.progress} / ${mission.goal}"
                                    },
                                    color = Color.White.copy(alpha = 0.85f),
                                    fontFamily = FredokaFontFamily,
                                    fontSize = 10.sp
                                )
                            }
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .clickable(onClick = onSkipMission)
                                    .testTag("hud_skip_mission")
                            ) {
                                Icon(
                                    Icons.Rounded.SkipNext,
                                    contentDescription = "Change Mission",
                                    tint = Color.White.copy(alpha = 0.82f),
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        // BOTTOM ERGONOMIC DUAL-THUMB ZONE: Joystick Left | Compact Hotbar Center | Action Arc Right
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .windowInsetsPadding(WindowInsets.displayCutout)
                .padding(horizontal = 16.dp, vertical = 10.dp)
        ) {
            val joystick = @Composable {
                VirtualJoystick(
                    onMove = { mx, my ->
                        player.moveInputX = mx
                        player.moveInputY = my
                    }
                )
            }
            val actionPad = @Composable {
                ActionPad(
                    gameMode = state.gameMode,
                    isCrouching = isCrouching,
                    isSprinting = isSprinting,
                    isFlying = state.isFlying,
                    equippedIsBlaster = state.equippedTool?.role == ToolRole.BLASTER,
                    onJump = { player.triggerJump() },
                    onToggleCrouch = {
                        isCrouching = !isCrouching
                        player.isCrouching = isCrouching
                    },
                    onToggleSprint = {
                        isSprinting = !isSprinting
                        player.isSprinting = isSprinting
                    },
                    onToggleFly = onToggleFly,
                    onFlyVertical = { dir ->
                        player.y = (player.y + dir * 1.4f).coerceIn(2f, voxelWorld.worldSizeY - 2f)
                        player.vy = 0f
                    },
                    onPlaceBlock = onPlaceBlock,
                    onBreakBlock = onBreakBlock,
                    onRotateBlock = onRotateBlock,
                    onPrimaryAction = onPrimaryAction
                )
            }

            Box(modifier = Modifier.align(if (state.settings.leftHandedControls) Alignment.BottomEnd else Alignment.BottomStart)) {
                joystick()
            }

            // Center slim Build Hotbar & Collapsible Stamps Drawer
            if (state.gameMode == GameMode.BUILD) {
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .widthIn(max = 430.dp)
                        .padding(horizontal = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    AnimatedVisibility(visible = showStamps) {
                        BuildStampPickerRow(
                            activeStamp = state.activeStamp,
                            onSelectStamp = onSelectStamp
                        )
                    }
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (showStamps || state.activeStamp != null) SunlitAmber else Color(0xCE162235),
                            modifier = Modifier
                                .border(1.2.dp, Color.White.copy(alpha = 0.35f), RoundedCornerShape(16.dp))
                                .clickable { showStamps = !showStamps }
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 12.dp)
                            ) {
                                Icon(
                                    Icons.Rounded.AutoFixHigh,
                                    contentDescription = "Quick Build Stamps",
                                    tint = if (showStamps || state.activeStamp != null) Color(0xFF4A2E00) else Color.White,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                        BlockHotbar(
                            hotbar = state.hotbar,
                            selectedIndex = state.selectedBlockIndex,
                            onSelectIndex = onSelectHotbar,
                            onOpenInventory = { onNavigate(AppScreen.INVENTORY) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            } else {
                // Play Mode: Tool/Blaster switcher + Vehicle Ride + Scope Zoom + Berry Juice + Craft!
                val ownedGear = ItemId.entries.filter { it.isEquippable && (state.bagItems[it] ?: 0) > 0 }
                val ammo = state.bagItems[ItemId.ENERGY_CELL] ?: 0
                val snacks = state.bagItems[ItemId.ENERGY_SNACK] ?: 0
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = Color(0xCC162235),
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .widthIn(max = 500.dp)
                        .border(1.2.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(18.dp))
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp)
                    ) {
                        LazyRow(
                            modifier = Modifier.weight(1f, fill = false),
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            item {
                                GearQuickChip(
                                    label = "Hand",
                                    accent = Color(0xFF9CD0FF),
                                    selected = state.equippedTool == null,
                                    onClick = { onEquipTool(null) }
                                )
                            }
                            items(ownedGear, key = { it.name }) { tool ->
                                GearQuickChip(
                                    label = if (tool.role == ToolRole.BLASTER) "${tool.shortName} ($ammo)" else tool.shortName,
                                    accent = Color(tool.accentColor or (0xFF shl 24)),
                                    selected = state.equippedTool == tool,
                                    isBlaster = tool.role == ToolRole.BLASTER,
                                    onClick = { onEquipTool(tool) }
                                )
                            }
                        }

                        // Rideable 3D Vehicle Cycle Chip (Foot -> Kart -> Boat -> Dragon)
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (state.vehicleMode != VehicleMode.NONE) Color(0xFF28B8FF) else Color.White.copy(alpha = 0.14f),
                            modifier = Modifier
                                .border(1.dp, Color.White.copy(alpha = 0.28f), RoundedCornerShape(12.dp))
                                .clickable(onClick = onCycleVehicle)
                                .testTag("hud_vehicle_toggle")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Rounded.DirectionsCar, contentDescription = "Switch Vehicle", tint = Color.White, modifier = Modifier.size(13.dp))
                                Spacer(Modifier.width(3.dp))
                                Text(state.vehicleMode.label, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = Color.White)
                            }
                        }

                        // Blaster Scope Zoom toggle
                        if (state.equippedTool?.role == ToolRole.BLASTER) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (state.adsZoomActive) Color(0xFF40F7FF) else Color.White.copy(alpha = 0.14f),
                                modifier = Modifier
                                    .border(1.dp, Color(0xFF40F7FF).copy(alpha = 0.65f), RoundedCornerShape(12.dp))
                                    .clickable(onClick = onToggleAds)
                                    .testTag("hud_scope_toggle")
                            ) {
                                Box(modifier = Modifier.padding(horizontal = 7.dp, vertical = 7.dp)) {
                                    Icon(
                                        Icons.Rounded.CenterFocusStrong,
                                        contentDescription = "Scope Zoom",
                                        tint = if (state.adsZoomActive) Color(0xFF0A1D2C) else Color(0xFF40F7FF),
                                        modifier = Modifier.size(15.dp)
                                    )
                                }
                            }
                        }

                        // Berry Juice Heal Chip when owned
                        if (snacks > 0) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color(0xFFFF6F8F),
                                modifier = Modifier.clickable(onClick = onUseSnack)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(horizontal = 7.dp, vertical = 7.dp)
                                ) {
                                    Icon(Icons.Rounded.LocalDrink, contentDescription = "Drink Berry Juice", tint = Color.White, modifier = Modifier.size(13.dp))
                                    Spacer(Modifier.width(2.dp))
                                    Text("$snacks", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = Color.White)
                                }
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0xFF00C2E0),
                            modifier = Modifier
                                .clickable { onToggleShop(true) }
                                .testTag("hud_shop_quick")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Rounded.ShoppingBag, contentDescription = "Open Shop", tint = Color(0xFF05202B), modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(3.dp))
                                Text("SHOP", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = Color(0xFF05202B))
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = SunlitAmber,
                            modifier = Modifier
                                .clickable { onNavigate(AppScreen.CRAFTING) }
                                .testTag("hud_craft_quick")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Rounded.Hardware, contentDescription = "Craft Tools", tint = Color(0xFF4A2E00), modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(3.dp))
                                Text("CRAFT", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = Color(0xFF4A2E00))
                            }
                        }
                    }
                }
            }

            Box(modifier = Modifier.align(if (state.settings.leftHandedControls) Alignment.BottomStart else Alignment.BottomEnd)) {
                actionPad()
            }
        }

        // Live In-World Quiz Prompt: pops up near a 3D Quiz Chest OR anytime inside Quiz Universe!
        AnimatedVisibility(
            visible = (state.nearbyQuizChestAvailable || state.isQuizUniverse) && state.activeChestQuestion == null && !showWaypoints && !showControls && !state.shopOpen,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 78.dp)
        ) {
            Surface(
                shape = CircleShape,
                color = if (state.nearbyQuizChestAvailable) Color(0xFF7B61FF) else Color(0xE84B32B8),
                shadowElevation = 8.dp,
                modifier = Modifier
                    .border(2.dp, SunlitAmber, CircleShape)
                    .clickable(onClick = {
                        if (state.nearbyQuizChestAvailable) onOpenQuizChest() else onStartLiveQuiz()
                    })
                    .testTag("hud_open_quiz_chest")
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                ) {
                    Icon(Icons.Rounded.Psychology, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        text = if (state.nearbyQuizChestAvailable) "OPEN QUIZ CHEST!" else "QUIZ • LVL ${state.quizStats.level} → ${state.quizStats.level + 1}",
                        color = Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }
            }
        }

        // Floating Waypoints & Return Home Teleport Overlay
        WaypointsPanelOverlay(
            visible = showWaypoints,
            playerX = player.x,
            playerY = player.y,
            playerZ = player.z,
            waypoints = state.waypoints,
            onClose = { showWaypoints = false },
            onReturnHome = onReturnHome,
            onSaveWaypoint = onSaveWaypoint,
            onTeleportWaypoint = onTeleportWaypoint,
            onDeleteWaypoint = onDeleteWaypoint
        )

        // Floating Live 3D Quiz Chest Challenge Dialog
        QuickQuizChestOverlay(
            question = state.activeChestQuestion,
            onAnswer = onAnswerQuizChest,
            onRetryNewQuestion = onRetryQuizChest,
            wrongHint = state.chestWrongHint,
            onClose = onCloseQuizChest
        )

        // Floating Quick Controls Guide Overlay
        ControlsGuideOverlay(
            visible = showControls,
            onClose = { showControls = false }
        )

        // Direct Coin Weapon, Tool & Gear Shop Overlay
        WeaponShopOverlay(
            visible = state.shopOpen,
            coins = state.coins,
            inventory = state.bagItems,
            equippedTool = state.equippedTool,
            onClose = { onToggleShop(false) },
            onBuyItem = onBuyShopItem,
            onEquipItem = onEquipShopItem
        )
    }
}

@Composable
private fun HudCircleIcon(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    contentDescription: String,
    enabled: Boolean = true,
    tint: Color = Color.White,
    onClick: () -> Unit
) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .minimumInteractiveComponentSize()
            .clickable(enabled = enabled, onClick = onClick)
    ) {
        Surface(
            shape = CircleShape,
            color = Color(0xBA162235),
            modifier = Modifier
                .border(1.dp, Color.White.copy(alpha = 0.25f), CircleShape)
                .size(38.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = icon,
                    contentDescription = contentDescription,
                    tint = if (enabled) tint else tint.copy(alpha = 0.35f),
                    modifier = Modifier.size(19.dp)
                )
            }
        }
    }
}

@Composable
private fun GearQuickChip(
    label: String,
    accent: Color,
    selected: Boolean,
    isBlaster: Boolean = false,
    onClick: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = if (selected) accent.copy(alpha = 0.38f) else Color.White.copy(alpha = 0.09f),
        modifier = Modifier
            .border(if (selected) 2.dp else 1.dp, if (selected) accent else Color.White.copy(alpha = 0.22f), RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp)
        ) {
            if (isBlaster) {
                Icon(Icons.Rounded.Bolt, contentDescription = null, tint = accent, modifier = Modifier.size(13.dp))
                Spacer(Modifier.width(3.dp))
            }
            Text(
                text = label,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 11.sp,
                color = Color.White,
                maxLines = 1
            )
        }
    }
}

