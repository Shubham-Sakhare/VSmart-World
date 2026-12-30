package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.engine.CameraViewMode
import com.example.engine.PlayerController
import com.example.engine.VoxelGameSurface
import com.example.engine.VoxelWorld
import com.example.model.AccessoryStyle
import com.example.model.AvatarConfig
import com.example.model.BodyStyle
import com.example.model.GameMode
import com.example.model.HairStyle
import com.example.model.HatStyle
import com.example.ui.GameUiState
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber

/**
 * Side-by-Side Horizontal (Landscape) 3D Avatar Customization Studio.
 */
@Composable
fun AvatarScreen(
    state: GameUiState,
    voxelWorld: VoxelWorld,
    player: PlayerController,
    onBack: () -> Unit,
    onUpdateAvatar: ((AvatarConfig) -> AvatarConfig) -> Unit,
    onSelectBody: (BodyStyle) -> Unit,
    onSelectHair: (HairStyle) -> Unit,
    onSelectHat: (HatStyle) -> Unit,
    onSelectAccessory: (AccessoryStyle) -> Unit
) {
    BackHandler { onBack() }

    val tabs = listOf("Style", "Hats", "Gear", "Colors")
    var selectedTab by remember { mutableIntStateOf(0) }
    var nameDraft by remember(state.avatar.name) { mutableStateOf(state.avatar.name) }

    val skinSwatches = listOf(0xFFFCE0C8, 0xFFF2C29B, 0xFFD99E73, 0xFFA66B46, 0xFF6B4229)
    val outfitSwatches = listOf(0xFF1A8FFF, 0xFF1CB85A, 0xFFFF6652, 0xFF7B61FF, 0xFFFFB71B, 0xFF12C4C4, 0xFF2B4162, 0xFFFF7EB6)
    val hairSwatches = listOf(0xFF4A3122, 0xFF1F2430, 0xFFD99A3B, 0xFFB84C35, 0xFF7B61FF, 0xFFFF6FA5)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        VsmartScreenHeader(
            title = "Avatar Studio",
            subtitle = "Drag your 3D hero to spin • Changes save instantly",
            coins = state.coins,
            onBack = onBack
        )

        Row(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // LEFT 44%: Full-height live 3D Character + Pet Pedestal
            Box(
                modifier = Modifier
                    .weight(0.44f)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(26.dp))
                    .border(2.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(26.dp))
            ) {
                VoxelGameSurface(
                    world = voxelWorld,
                    player = player,
                    cameraMode = CameraViewMode.AVATAR_PREVIEW,
                    avatarConfig = state.avatar,
                    activePet = state.activePet,
                    timeOfDay = state.timeOfDay,
                    graphicsQuality = state.settings.quality,
                    gameMode = GameMode.PLAY,
                    cameraSensitivity = 1f,
                    invertY = false,
                    onStarCollected = {},
                    modifier = Modifier.fillMaxSize()
                )
                FloatingGameToast(
                    message = state.toastMessage,
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = 10.dp)
                )
                Surface(
                    shape = CircleShape,
                    color = Color(0xCC162235),
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(bottom = 10.dp)
                ) {
                    Text(
                        text = "${state.avatar.name} • ${state.activePet.displayName}",
                        color = Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp)
                    )
                }
            }

            // RIGHT 56%: Clean Tabbed Controls Panel
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier
                    .weight(0.56f)
                    .fillMaxHeight()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(24.dp))
            ) {
                Column(modifier = Modifier.fillMaxSize()) {
                    TabRow(selectedTabIndex = selectedTab) {
                        tabs.forEachIndexed { idx, title ->
                            Tab(
                                selected = selectedTab == idx,
                                onClick = { selectedTab = idx },
                                text = { Text(title, fontFamily = FredokaFontFamily, fontWeight = FontWeight.SemiBold) }
                            )
                        }
                    }

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .verticalScroll(rememberScrollState())
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        when (selectedTab) {
                            0 -> {
                                OutlinedTextField(
                                    value = nameDraft,
                                    onValueChange = {
                                        if (it.length <= 14) {
                                            nameDraft = it
                                            onUpdateAvatar { av -> av.copy(name = it) }
                                        }
                                    },
                                    label = { Text("Display Name (Kid-safe alias)") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(16.dp),
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Text("Body Style", style = MaterialTheme.typography.titleMedium)
                                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    items(BodyStyle.entries) { body ->
                                        FilterChip(
                                            selected = state.avatar.bodyStyle == body,
                                            onClick = { onSelectBody(body) },
                                            label = { Text(body.label, fontWeight = FontWeight.Bold) }
                                        )
                                    }
                                }
                                Text("Hairstyle", style = MaterialTheme.typography.titleMedium)
                                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    items(HairStyle.entries) { hair ->
                                        FilterChip(
                                            selected = state.avatar.hairStyle == hair,
                                            onClick = { onSelectHair(hair) },
                                            label = { Text(hair.label, fontWeight = FontWeight.Bold) }
                                        )
                                    }
                                }
                            }
                            1 -> {
                                HatStyle.entries.forEach { hat ->
                                    val unlocked = state.avatar.unlockedHats.contains(hat.name)
                                    val equipped = state.avatar.hatStyle == hat
                                    AvatarOptionRow(
                                        label = hat.label,
                                        status = if (equipped) "Equipped" else if (unlocked) "Owned" else "${hat.cost} Coins",
                                        highlight = equipped,
                                        locked = !unlocked,
                                        onClick = { onSelectHat(hat) }
                                    )
                                }
                            }
                            2 -> {
                                AccessoryStyle.entries.forEach { acc ->
                                    val unlocked = state.avatar.unlockedAccessories.contains(acc.name)
                                    val equipped = state.avatar.accessoryStyle == acc
                                    AvatarOptionRow(
                                        label = acc.label,
                                        status = if (equipped) "Equipped" else if (unlocked) "Owned" else "${acc.cost} Coins",
                                        highlight = equipped,
                                        locked = !unlocked,
                                        onClick = { onSelectAccessory(acc) }
                                    )
                                }
                            }
                            3 -> {
                                AvatarSwatchRow("Skin Tone", skinSwatches.map { it.toInt() }, state.avatar.skinColor) { c ->
                                    onUpdateAvatar { it.copy(skinColor = c) }
                                }
                                AvatarSwatchRow("Hair Color", hairSwatches.map { it.toInt() }, state.avatar.hairColor) { c ->
                                    onUpdateAvatar { it.copy(hairColor = c) }
                                }
                                AvatarSwatchRow("Shirt Color", outfitSwatches.map { it.toInt() }, state.avatar.shirtColor) { c ->
                                    onUpdateAvatar { it.copy(shirtColor = c) }
                                }
                                AvatarSwatchRow("Pants Color", outfitSwatches.map { it.toInt() }, state.avatar.pantsColor) { c ->
                                    onUpdateAvatar { it.copy(pantsColor = c) }
                                }
                                AvatarSwatchRow("Shoe Color", outfitSwatches.map { it.toInt() }, state.avatar.shoeColor) { c ->
                                    onUpdateAvatar { it.copy(shoeColor = c) }
                                }
                            }
                        }
                        Spacer(Modifier.height(4.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun AvatarOptionRow(
    label: String,
    status: String,
    highlight: Boolean,
    locked: Boolean,
    onClick: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = if (highlight) SkyAzure.copy(alpha = 0.14f) else MaterialTheme.colorScheme.background,
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = if (highlight) 2.dp else 1.dp,
                color = if (highlight) SkyAzure else MaterialTheme.colorScheme.outline,
                shape = RoundedCornerShape(16.dp)
            )
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, style = MaterialTheme.typography.titleMedium)
            Surface(
                shape = CircleShape,
                color = if (highlight) MeadowEmerald else if (locked) SunlitAmber else SkyAzure.copy(alpha = 0.18f)
            ) {
                Text(
                    text = status,
                    color = if (highlight) Color.White else if (locked) Color(0xFF4A2E00) else SkyAzure,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                )
            }
        }
    }
}

@Composable
private fun AvatarSwatchRow(
    title: String,
    colors: List<Int>,
    selectedColor: Int,
    onPick: (Int) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(title, style = MaterialTheme.typography.titleSmall)
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(vertical = 2.dp)
        ) {
            items(colors) { colorInt ->
                val isSelected = colorInt == selectedColor
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Color(colorInt or (0xFF shl 24)))
                        .border(
                            width = if (isSelected) 4.dp else 2.dp,
                            color = if (isSelected) SkyAzure else Color.White,
                            shape = CircleShape
                        )
                        .clickable { onPick(colorInt) }
                )
            }
        }
    }
}
