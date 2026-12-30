package com.example.ui.screens

import android.app.Activity
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Checkroom
import androidx.compose.material.icons.rounded.Hardware
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.engine.CameraViewMode
import com.example.engine.PlayerController
import com.example.engine.VoxelGameSurface
import com.example.engine.VoxelWorld
import com.example.model.AppScreen
import com.example.model.GameMode
import com.example.ui.GameUiState
import com.example.ui.components.CoinBadge
import com.example.ui.components.GamePillButton
import com.example.ui.theme.BerryViolet
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.MeadowEmeraldDark
import com.example.ui.theme.NunitoFontFamily
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import com.example.ui.theme.SunlitAmberDark

/**
 * Clean, fast, distraction-free 2-Universe Landscape Lobby.
 * Live 3D rotating world backdrop with the 2 hero modes front and center:
 * 1) Normal Universe — build & create your own 3D world freely
 * 2) Quiz Universe — answer live quizzes in 3D to level up & grow the universe
 */
@Composable
fun LobbyScreen(
    state: GameUiState,
    voxelWorld: VoxelWorld,
    player: PlayerController,
    onPlayNormal: (Boolean) -> Unit,
    onPlayQuiz: () -> Unit,
    onNavigate: (AppScreen) -> Unit
) {
    val context = LocalContext.current
    var lastBackMs by remember { mutableLongStateOf(0L) }
    BackHandler {
        val now = System.currentTimeMillis()
        if (now - lastBackMs < 2000L) {
            (context as? Activity)?.finish()
        } else {
            lastBackMs = now
            Toast.makeText(context, "Press back again to exit", Toast.LENGTH_SHORT).show()
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Full-bleed live 3D rotating universe backdrop
        VoxelGameSurface(
            world = voxelWorld,
            player = player,
            cameraMode = CameraViewMode.LOBBY_ORBIT,
            avatarConfig = state.avatar,
            activePet = state.activePet,
            timeOfDay = state.timeOfDay,
            graphicsQuality = state.settings.quality,
            gameMode = GameMode.PLAY,
            cameraSensitivity = state.settings.cameraSensitivity,
            invertY = state.settings.invertY,
            autoDayNight = state.settings.autoDayNight,
            onStarCollected = {},
            modifier = Modifier.fillMaxSize()
        )

        // Crisp cinematic vignette so both mode cards pop sharply over the 3D scene
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        0f to Color(0x88081A33),
                        0.32f to Color(0x33081A33),
                        0.72f to Color(0x66081A33),
                        1f to Color(0xCC09182E)
                    )
                )
        )

        Row(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.displayCutout)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                // Minimal Top Header: Avatar + Coins + Title + Settings
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = Color(0xD912233C),
                        modifier = Modifier
                            .border(1.5.dp, Color.White.copy(alpha = 0.35f), CircleShape)
                            .clickable { onNavigate(AppScreen.AVATAR) }
                            .testTag("lobby_avatar_chip")
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(start = 4.dp, end = 12.dp, top = 4.dp, bottom = 4.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .background(Color(state.avatar.shirtColor or (0xFF shl 24)))
                                    .border(1.5.dp, Color.White, CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = state.avatar.name.take(1).uppercase(),
                                    color = Color.White,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp
                                )
                            }
                            Spacer(Modifier.width(7.dp))
                            Text(
                                text = state.avatar.name,
                                color = Color.White,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp,
                                maxLines = 1
                            )
                        }
                    }

                    CoinBadge(coins = state.coins)

                    Spacer(Modifier.weight(1f))

                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "VSMART WORLD",
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 20.sp,
                            color = Color.White,
                            letterSpacing = 0.6.sp
                        )
                        Text(
                            text = "LVL ${state.missionLevel} • Unlimited Missions",
                            fontFamily = NunitoFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            color = Color(0xFFB7DCFF)
                        )
                    }

                    Surface(
                        shape = CircleShape,
                        color = Color(0xCC12233C),
                        modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.3f), CircleShape)
                    ) {
                        IconButton(
                            onClick = { onNavigate(AppScreen.SETTINGS) },
                            modifier = Modifier.testTag("lobby_settings_button")
                        ) {
                            Icon(Icons.Rounded.Settings, contentDescription = "Settings", tint = Color.White, modifier = Modifier.size(20.dp))
                        }
                    }
                }

                // HERO: Exactly 2 Focused Mode Cards Side-by-Side
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // MODE 1: NORMAL UNIVERSE
                    UniverseModeCard(
                        title = "Normal Universe",
                        subtitle = "Create & build your own unlimited 3D world",
                        badgeText = "FREE BUILD",
                        badgeColor = MeadowEmerald,
                        accentBorder = MeadowEmerald.copy(alpha = 0.72f),
                        thumbnailRes = R.drawable.img_world_home,
                        progressFraction = null,
                        progressLabel = null,
                        onCardClick = { onPlayNormal(false) },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("lobby_normal_universe_card"),
                        actions = {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                GamePillButton(
                                    text = "PLAY",
                                    icon = Icons.Rounded.PlayArrow,
                                    containerColor = MeadowEmerald,
                                    shadowColor = MeadowEmeraldDark,
                                    height = 48.dp,
                                    onClick = { onPlayNormal(false) },
                                    modifier = Modifier.weight(1.1f),
                                    testTag = "lobby_play_button"
                                )
                                GamePillButton(
                                    text = "BUILD",
                                    icon = Icons.Rounded.Build,
                                    containerColor = SunlitAmber,
                                    shadowColor = SunlitAmberDark,
                                    contentColor = Color(0xFF4A2E00),
                                    height = 48.dp,
                                    onClick = { onPlayNormal(true) },
                                    modifier = Modifier.weight(1f),
                                    testTag = "lobby_create_button"
                                )
                            }
                        }
                    )

                    // MODE 2: QUIZ UNIVERSE
                    UniverseModeCard(
                        title = "Quiz Universe",
                        subtitle = "Solve quizzes inside 3D to level up & build towers",
                        badgeText = "LVL ${state.quizStats.level}",
                        badgeColor = BerryViolet,
                        accentBorder = SunlitAmber.copy(alpha = 0.85f),
                        thumbnailRes = R.drawable.img_world_fantasy,
                        progressFraction = state.quizStats.xpProgress,
                        progressLabel = "XP ${state.quizStats.xpIntoLevel}/${com.example.model.QuizStats.XP_PER_LEVEL} • Next monument unlocks at LVL ${state.quizStats.level + 1}",
                        onCardClick = onPlayQuiz,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("lobby_quiz_universe_card"),
                        actions = {
                            GamePillButton(
                                text = "ENTER QUIZ WORLD",
                                icon = Icons.Rounded.Psychology,
                                containerColor = BerryViolet,
                                shadowColor = Color(0xFF4932B5),
                                height = 48.dp,
                                onClick = onPlayQuiz,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "lobby_quiz_play_button"
                            )
                        }
                    )
                }

                Spacer(Modifier.height(2.dp))
            }

            // Minimal Essential Side Rail (Craft, Blocks, Avatar only — zero clutter!)
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xD80F1E33),
                shadowElevation = 6.dp,
                modifier = Modifier
                    .fillMaxHeight()
                    .width(72.dp)
                    .border(1.5.dp, Color.White.copy(alpha = 0.22f), RoundedCornerShape(24.dp))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(vertical = 12.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceEvenly
                ) {
                    CompactRailItem(Icons.Rounded.Hardware, "Craft", SunlitAmber, { onNavigate(AppScreen.CRAFTING) }, "dock_craft")
                    CompactRailItem(Icons.Rounded.Inventory2, "Blocks", MeadowEmerald, { onNavigate(AppScreen.INVENTORY) }, "dock_inventory")
                    CompactRailItem(Icons.Rounded.Checkroom, "Avatar", SkyAzure, { onNavigate(AppScreen.AVATAR) }, "dock_avatar")
                }
            }
        }
    }
}

@Composable
private fun UniverseModeCard(
    title: String,
    subtitle: String,
    badgeText: String,
    badgeColor: Color,
    accentBorder: Color,
    thumbnailRes: Int,
    progressFraction: Float?,
    progressLabel: String?,
    onCardClick: () -> Unit,
    modifier: Modifier = Modifier,
    actions: @Composable () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(24.dp),
        color = Color(0xE6102138),
        shadowElevation = 10.dp,
        modifier = modifier
            .border(2.dp, accentBorder, RoundedCornerShape(24.dp))
            .clickable(onClick = onCardClick)
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(126.dp)
                    .clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
            ) {
                Image(
                    painter = painterResource(id = thumbnailRes),
                    contentDescription = title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                0f to Color.Transparent,
                                0.55f to Color(0x440D1B2E),
                                1f to Color(0xCC102138)
                            )
                        )
                )
                Surface(
                    shape = CircleShape,
                    color = badgeColor,
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(10.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = Color.White, modifier = Modifier.size(12.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(badgeText, color = Color.White, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                    }
                }
                Text(
                    text = title,
                    color = Color.White,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 21.sp,
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(horizontal = 14.dp, vertical = 8.dp)
                )
            }

            Column(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = subtitle,
                    color = Color.White.copy(alpha = 0.88f),
                    fontFamily = NunitoFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp,
                    maxLines = 2
                )
                if (progressFraction != null && progressLabel != null) {
                    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(6.dp)
                                .clip(CircleShape)
                                .background(Color.White.copy(alpha = 0.16f))
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth(progressFraction.coerceIn(0.04f, 1f))
                                    .height(6.dp)
                                    .clip(CircleShape)
                                    .background(Brush.horizontalGradient(listOf(BerryViolet, SunlitAmber)))
                            )
                        }
                        Text(
                            text = progressLabel,
                            color = SunlitAmber,
                            fontFamily = NunitoFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            maxLines = 1
                        )
                    }
                }
                actions()
            }
        }
    }
}

@Composable
private fun CompactRailItem(
    icon: ImageVector,
    label: String,
    accent: Color,
    onClick: () -> Unit,
    testTag: String
) {
    Column(
        modifier = Modifier
            .widthIn(min = 52.dp)
            .heightIn(min = 52.dp)
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 6.dp, vertical = 6.dp)
            .testTag(testTag),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(34.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(accent.copy(alpha = 0.24f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, contentDescription = label, tint = accent, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.height(3.dp))
        Text(
            text = label,
            color = Color.White,
            fontFamily = NunitoFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 10.sp,
            maxLines = 1
        )
    }
}
