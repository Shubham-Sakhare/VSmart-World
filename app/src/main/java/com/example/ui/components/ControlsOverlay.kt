package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Redo
import androidx.compose.material.icons.automirrored.rounded.RotateRight
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.AddBox
import androidx.compose.material.icons.rounded.ArrowUpward
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DirectionsRun
import androidx.compose.material.icons.rounded.FlightTakeoff
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.Hardware
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.SentimentSatisfiedAlt
import androidx.compose.material.icons.rounded.SportsEsports
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.BlockType
import com.example.model.GameMode
import com.example.model.SafeEmote
import com.example.model.TimeOfDay
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import kotlin.math.sqrt

/**
 * Smooth virtual analog thumbstick outputting normalized (-1..1) X/Y vectors.
 */
@Composable
fun VirtualJoystick(
    onMove: (Float, Float) -> Unit,
    modifier: Modifier = Modifier
) {
    var knobOffset by remember { mutableStateOf(Offset.Zero) }
    val maxRadius = 46f

    Box(
        modifier = modifier
            .size(124.dp)
            .clip(CircleShape)
            .background(Color(0x44162235))
            .border(2.dp, Color.White.copy(alpha = 0.45f), CircleShape)
            .pointerInput(Unit) {
                detectDragGestures(
                    onDragEnd = {
                        knobOffset = Offset.Zero
                        onMove(0f, 0f)
                    },
                    onDragCancel = {
                        knobOffset = Offset.Zero
                        onMove(0f, 0f)
                    },
                    onDrag = { change, dragAmount ->
                        change.consume()
                        val raw = knobOffset + dragAmount
                        val dist = sqrt(raw.x * raw.x + raw.y * raw.y)
                        val clamped = if (dist > maxRadius) {
                            Offset(raw.x / dist * maxRadius, raw.y / dist * maxRadius)
                        } else raw
                        knobOffset = clamped
                        onMove(clamped.x / maxRadius, clamped.y / maxRadius)
                    }
                )
            }
            .testTag("virtual_joystick"),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(124.dp)) {
            val center = Offset(size.width / 2f, size.height / 2f)
            // Subtle directional ticks
            drawCircle(Color.White.copy(alpha = 0.14f), radius = size.minDimension * 0.34f, center = center)
            // Thumb knob
            val knobPos = center + Offset(knobOffset.x * 1.15f, knobOffset.y * 1.15f)
            drawCircle(Color(0xFF162235).copy(alpha = 0.3f), radius = 28.dp.toPx(), center = knobPos + Offset(0f, 3f))
            drawCircle(Color.White.copy(alpha = 0.92f), radius = 26.dp.toPx(), center = knobPos)
            drawCircle(SkyAzure.copy(alpha = 0.25f), radius = 14.dp.toPx(), center = knobPos)
        }
    }
}

@Composable
fun RoundHudButton(
    icon: ImageVector,
    contentDescription: String,
    color: Color = Color(0xCC162235),
    tint: Color = Color.White,
    onClick: () -> Unit,
    testTag: String = "",
    label: String? = null
) {
    Surface(
        shape = if (label == null) CircleShape else RoundedCornerShape(18.dp),
        color = color,
        shadowElevation = 4.dp,
        modifier = Modifier
            .border(1.5.dp, Color.White.copy(alpha = 0.35f), if (label == null) CircleShape else RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .then(if (testTag.isNotEmpty()) Modifier.testTag(testTag) else Modifier)
    ) {
        if (label == null) {
            Box(
                modifier = Modifier.size(54.dp),
                contentAlignment = Alignment.Center
            ) {
                Icon(imageVector = icon, contentDescription = contentDescription, tint = tint, modifier = Modifier.size(26.dp))
            }
        } else {
            Column(
                modifier = Modifier
                    .size(width = 64.dp, height = 58.dp)
                    .padding(4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                Icon(imageVector = icon, contentDescription = contentDescription, tint = tint, modifier = Modifier.size(22.dp))
                Text(
                    text = label,
                    color = tint,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 10.sp,
                    maxLines = 1
                )
            }
        }
    }
}

@Composable
fun GameplayTopBar(
    worldName: String,
    gameMode: GameMode,
    timeOfDay: TimeOfDay,
    starsCollected: Int,
    totalStars: Int,
    coins: Int,
    canUndo: Boolean,
    canRedo: Boolean,
    onBackHome: () -> Unit,
    onToggleMode: () -> Unit,
    onCycleTime: () -> Unit,
    onUndo: () -> Unit,
    onRedo: () -> Unit,
    onSave: () -> Unit,
    onOpenEmotes: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            // Home Lobby button
            Surface(
                shape = CircleShape,
                color = Color(0xCC162235),
                modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.3f), CircleShape)
            ) {
                IconButton(onClick = onBackHome, modifier = Modifier.testTag("hud_home_button")) {
                    Icon(Icons.Rounded.Home, contentDescription = "Back to lobby", tint = Color.White)
                }
            }

            // World title + stars
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xBA162235),
                modifier = Modifier
                    .weight(1f)
                    .border(1.dp, Color.White.copy(alpha = 0.2f), RoundedCornerShape(16.dp))
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = worldName,
                        color = Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        maxLines = 1
                    )
                    StarCounterBadge(starsCollected, totalStars)
                }
            }

            // Mode toggle Play/Build
            Surface(
                shape = CircleShape,
                color = if (gameMode == GameMode.BUILD) SunlitAmber else MeadowEmerald,
                shadowElevation = 3.dp,
                modifier = Modifier
                    .border(1.5.dp, Color.White.copy(alpha = 0.5f), CircleShape)
                    .clickable(onClick = onToggleMode)
                    .testTag("hud_mode_toggle")
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = if (gameMode == GameMode.BUILD) Icons.Rounded.Build else Icons.Rounded.SportsEsports,
                        contentDescription = "Toggle mode",
                        tint = if (gameMode == GameMode.BUILD) Color(0xFF4A2E00) else Color.White,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        text = if (gameMode == GameMode.BUILD) "BUILD" else "PLAY",
                        color = if (gameMode == GameMode.BUILD) Color(0xFF4A2E00) else Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp
                    )
                }
            }
        }

        // Secondary toolbar (visible prominently in Build Mode, compact actions in Play Mode)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            CoinBadge(coins = coins)
            Spacer(Modifier.weight(1f))

            if (gameMode == GameMode.BUILD) {
                MiniHudIcon(Icons.AutoMirrored.Rounded.Undo, "Undo", enabled = canUndo, onClick = onUndo, tag = "hud_undo")
                MiniHudIcon(Icons.AutoMirrored.Rounded.Redo, "Redo", enabled = canRedo, onClick = onRedo, tag = "hud_redo")
                MiniHudIcon(Icons.Rounded.Save, "Save World", enabled = true, tint = MeadowEmerald, onClick = onSave, tag = "hud_save")
            }
            MiniHudIcon(Icons.Rounded.WbSunny, timeOfDay.label, enabled = true, tint = SunlitAmber, onClick = onCycleTime, tag = "hud_time")
            MiniHudIcon(Icons.Rounded.SentimentSatisfiedAlt, "Safe Emotes", enabled = true, tint = Color.White, onClick = onOpenEmotes, tag = "hud_emotes")
        }
    }
}

@Composable
private fun MiniHudIcon(
    icon: ImageVector,
    cd: String,
    enabled: Boolean = true,
    tint: Color = Color.White,
    onClick: () -> Unit,
    tag: String = ""
) {
    Surface(
        shape = CircleShape,
        color = Color(0xBA162235),
        modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.25f), CircleShape)
    ) {
        IconButton(
            onClick = onClick,
            enabled = enabled,
            modifier = if (tag.isNotEmpty()) Modifier.testTag(tag) else Modifier
        ) {
            Icon(
                imageVector = icon,
                contentDescription = cd,
                tint = if (enabled) tint else tint.copy(alpha = 0.35f),
                modifier = Modifier.size(20.dp)
            )
        }
    }
}

@Composable
fun BlockHotbar(
    hotbar: List<BlockType>,
    selectedIndex: Int,
    onSelectIndex: (Int) -> Unit,
    onOpenInventory: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = Color(0xCE162235),
        shadowElevation = 6.dp,
        modifier = modifier.border(1.5.dp, Color.White.copy(alpha = 0.28f), RoundedCornerShape(22.dp))
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 6.dp, vertical = 5.dp)
        ) {
            LazyRow(
                modifier = Modifier.weight(1f),
                horizontalArrangement = Arrangement.spacedBy(5.dp),
                contentPadding = PaddingValues(horizontal = 2.dp)
            ) {
                itemsIndexed(hotbar) { idx, block ->
                    val selected = idx == selectedIndex
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (selected) SkyAzure.copy(alpha = 0.45f) else Color.White.copy(alpha = 0.08f))
                            .border(
                                width = if (selected) 2.5.dp else 1.dp,
                                color = if (selected) SunlitAmber else Color.White.copy(alpha = 0.16f),
                                shape = RoundedCornerShape(14.dp)
                            )
                            .clickable { onSelectIndex(idx) }
                            .testTag("hotbar_slot_$idx"),
                        contentAlignment = Alignment.Center
                    ) {
                        IsometricBlockSwatch(block = block, size = 34.dp)
                    }
                }
            }
            Spacer(Modifier.width(4.dp))
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(SunlitAmber)
                    .clickable(onClick = onOpenInventory)
                    .testTag("hotbar_inventory_button"),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Rounded.GridView, contentDescription = "Open Inventory", tint = Color(0xFF4A2E00))
            }
        }
    }
}

@Composable
fun SafeEmotePickerRow(
    visible: Boolean,
    onSelectEmote: (SafeEmote) -> Unit,
    modifier: Modifier = Modifier
) {
    AnimatedVisibility(visible = visible, modifier = modifier) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color(0xEB162235),
            shadowElevation = 6.dp,
            modifier = Modifier
                .padding(horizontal = 12.dp)
                .border(1.5.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(20.dp))
        ) {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                itemsIndexed(SafeEmote.entries) { _, emote ->
                    Surface(
                        shape = CircleShape,
                        color = SkyAzure.copy(alpha = 0.35f),
                        modifier = Modifier
                            .border(1.dp, Color.White.copy(alpha = 0.3f), CircleShape)
                            .clickable { onSelectEmote(emote) }
                    ) {
                        Text(
                            text = emote.label,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun BuildStampPickerRow(
    activeStamp: com.example.engine.BuildStamp?,
    onSelectStamp: (com.example.engine.BuildStamp?) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyRow(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        contentPadding = PaddingValues(horizontal = 2.dp)
    ) {
        itemsIndexed(com.example.engine.BuildStamp.entries) { _, stamp ->
            val selected = activeStamp == stamp
            Surface(
                shape = CircleShape,
                color = if (selected) SunlitAmber else Color(0xBA162235),
                modifier = Modifier
                    .border(1.2.dp, if (selected) Color.White else Color.White.copy(alpha = 0.25f), CircleShape)
                    .clickable { onSelectStamp(stamp) }
            ) {
                Text(
                    text = stamp.label,
                    color = if (selected) Color(0xFF4A2E00) else Color.White,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                )
            }
        }
    }
}

@Composable
fun ActionPad(
    gameMode: GameMode,
    isCrouching: Boolean,
    isSprinting: Boolean,
    isFlying: Boolean,
    equippedIsBlaster: Boolean = false,
    onJump: () -> Unit,
    onToggleCrouch: () -> Unit,
    onToggleSprint: () -> Unit,
    onToggleFly: () -> Unit,
    onFlyVertical: (Float) -> Unit,
    onPlaceBlock: () -> Unit,
    onBreakBlock: () -> Unit,
    onRotateBlock: () -> Unit,
    onPrimaryAction: () -> Unit = onBreakBlock,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.End,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        if (isFlying) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RoundHudButton(
                    icon = Icons.Rounded.KeyboardArrowDown,
                    contentDescription = "Fly Down",
                    color = Color(0xCC7B61FF),
                    onClick = { onFlyVertical(-1f) },
                    label = "DOWN"
                )
                RoundHudButton(
                    icon = Icons.Rounded.ArrowUpward,
                    contentDescription = "Fly Up",
                    color = Color(0xCC7B61FF),
                    onClick = { onFlyVertical(1f) },
                    label = "UP"
                )
            }
        }

        if (gameMode == GameMode.BUILD) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RoundHudButton(
                    icon = Icons.AutoMirrored.Rounded.RotateRight,
                    contentDescription = "Rotate Block",
                    color = Color(0xCC7B61FF),
                    onClick = onRotateBlock,
                    testTag = "btn_rotate",
                    label = "ROTATE"
                )
                RoundHudButton(
                    icon = Icons.Rounded.DeleteOutline,
                    contentDescription = "Break Block",
                    color = CoralPop,
                    onClick = onBreakBlock,
                    testTag = "btn_break",
                    label = "BREAK"
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RoundHudButton(
                    icon = Icons.Rounded.ArrowUpward,
                    contentDescription = "Toggle Fly Mode",
                    color = if (isFlying) SkyAzure else Color(0xCC162235),
                    onClick = onToggleFly,
                    testTag = "btn_fly",
                    label = if (isFlying) "LAND" else "FLY"
                )
                RoundHudButton(
                    icon = Icons.Rounded.AddBox,
                    contentDescription = "Place Block or Stamp",
                    color = MeadowEmerald,
                    onClick = onPlaceBlock,
                    testTag = "btn_place",
                    label = "PLACE"
                )
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RoundHudButton(
                    icon = Icons.Rounded.DirectionsRun,
                    contentDescription = "Sprint",
                    color = if (isSprinting) SunlitAmber else Color(0xBA162235),
                    tint = if (isSprinting) Color(0xFF4A2E00) else Color.White,
                    onClick = onToggleSprint,
                    testTag = "btn_sprint"
                )
                RoundHudButton(
                    icon = if (equippedIsBlaster) Icons.Rounded.Bolt else Icons.Rounded.Hardware,
                    contentDescription = if (equippedIsBlaster) "Fire Blaster" else "Mine Block",
                    color = if (equippedIsBlaster) Color(0xE67B61FF) else Color(0xE6FF7A3D),
                    tint = Color.White,
                    onClick = onPrimaryAction,
                    testTag = "btn_primary_action",
                    label = if (equippedIsBlaster) "FIRE" else "MINE"
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                RoundHudButton(
                    icon = Icons.Rounded.FlightTakeoff,
                    contentDescription = "Toggle Fly",
                    color = if (isFlying) SkyAzure else Color(0xBA162235),
                    onClick = onToggleFly,
                    label = if (isFlying) "LAND" else "FLY"
                )
                RoundHudButton(
                    icon = Icons.Rounded.ArrowUpward,
                    contentDescription = "Jump",
                    color = SkyAzure,
                    onClick = onJump,
                    testTag = "btn_jump",
                    label = "JUMP"
                )
            }
        }
    }
}
