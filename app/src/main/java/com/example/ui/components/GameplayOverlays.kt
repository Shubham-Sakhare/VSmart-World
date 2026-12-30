package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddLocationAlt
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Gamepad
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.MyLocation
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.QuizQuestion
import com.example.model.WaypointPin
import com.example.ui.theme.BerryViolet
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.MeadowEmeraldDark
import com.example.ui.theme.NunitoFontFamily
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import kotlin.math.floor

/**
 * Floating Waypoints & Return Home Teleport panel for the unlimited 3D world.
 */
@Composable
fun WaypointsPanelOverlay(
    visible: Boolean,
    playerX: Float,
    playerY: Float,
    playerZ: Float,
    waypoints: List<WaypointPin>,
    onClose: () -> Unit,
    onReturnHome: () -> Unit,
    onSaveWaypoint: (String) -> Unit,
    onTeleportWaypoint: (WaypointPin) -> Unit,
    onDeleteWaypoint: (String) -> Unit
) {
    AnimatedVisibility(visible = visible, enter = fadeIn(), exit = fadeOut()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0x88071324))
                .clickable(onClick = onClose),
            contentAlignment = Alignment.Center
        ) {
            var nameInput by remember { mutableStateOf("") }
            val presets = listOf("My Castle", "Crystal Cave", "Farm Spot", "Secret Base")

            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xF212233C),
                shadowElevation = 10.dp,
                modifier = Modifier
                    .widthIn(max = 500.dp)
                    .fillMaxWidth(0.92f)
                    .heightIn(max = 360.dp)
                    .border(1.5.dp, Color.White.copy(alpha = 0.25f), RoundedCornerShape(24.dp))
                    .clickable(enabled = false) {}
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Rounded.LocationOn, contentDescription = null, tint = SkyAzure, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.width(6.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Waypoints & Teleport",
                                color = Color.White,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 17.sp
                            )
                            Text(
                                text = "You are at X:${floor(playerX).toInt()}  Y:${floor(playerY).toInt()}  Z:${floor(playerZ).toInt()}",
                                color = Color(0xFF9CD0FF),
                                fontFamily = NunitoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                        Surface(
                            shape = CircleShape,
                            color = MeadowEmerald,
                            modifier = Modifier
                                .clickable {
                                    onReturnHome()
                                    onClose()
                                }
                                .testTag("waypoint_return_home")
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Rounded.Home, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Home", color = Color.White, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                        Spacer(Modifier.width(6.dp))
                        IconButton(onClick = onClose) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close", tint = Color.White)
                        }
                    }

                    // Quick Save current spot row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = nameInput,
                            onValueChange = { if (it.length <= 20) nameInput = it },
                            placeholder = { Text("Pin name (e.g. Base)", color = Color.White.copy(alpha = 0.55f), fontSize = 12.sp) },
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedTextColor = Color.White,
                                unfocusedTextColor = Color.White,
                                focusedBorderColor = SkyAzure,
                                unfocusedBorderColor = Color.White.copy(alpha = 0.28f),
                                cursorColor = SunlitAmber
                            ),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("waypoint_name_input")
                        )
                        GamePillButton(
                            text = "PIN HERE",
                            icon = Icons.Rounded.AddLocationAlt,
                            containerColor = SunlitAmber,
                            shadowColor = Color(0xFFB37B00),
                            contentColor = Color(0xFF4A2E00),
                            height = 48.dp,
                            onClick = {
                                onSaveWaypoint(nameInput.trim().ifBlank { "Pin #${waypoints.size + 1}" })
                                nameInput = ""
                            },
                            testTag = "waypoint_save_button"
                        )
                    }

                    // Preset chips
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        presets.forEach { preset ->
                            Surface(
                                shape = CircleShape,
                                color = Color.White.copy(alpha = 0.12f),
                                modifier = Modifier
                                    .border(1.dp, Color.White.copy(alpha = 0.22f), CircleShape)
                                    .clickable { nameInput = preset }
                            ) {
                                Text(
                                    text = preset,
                                    color = Color.White,
                                    fontFamily = NunitoFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 11.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                        }
                    }

                    // Saved Waypoints List
                    if (waypoints.isEmpty()) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 18.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "No pins saved yet — save your favorite spot so you never get lost!",
                                color = Color.White.copy(alpha = 0.7f),
                                fontFamily = NunitoFontFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp
                            )
                        }
                    } else {
                        LazyColumn(
                            modifier = Modifier
                                .fillMaxWidth()
                                .weight(1f, fill = false),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            items(waypoints, key = { it.id }) { wp ->
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = Color(0xFF1A3152),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, Color(wp.colorHex or (0xFF shl 24)).copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(12.dp)
                                                .clip(CircleShape)
                                                .background(Color(wp.colorHex or (0xFF shl 24)))
                                        )
                                        Spacer(Modifier.width(8.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = wp.name,
                                                color = Color.White,
                                                fontFamily = FredokaFontFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 13.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = "X:${floor(wp.x).toInt()}  Z:${floor(wp.z).toInt()}",
                                                color = Color(0xFF9CD0FF),
                                                fontFamily = NunitoFontFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 10.sp
                                            )
                                        }
                                        Surface(
                                            shape = CircleShape,
                                            color = SkyAzure,
                                            modifier = Modifier
                                                .clickable {
                                                    onTeleportWaypoint(wp)
                                                    onClose()
                                                }
                                                .testTag("waypoint_tp_${wp.id}")
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                            ) {
                                                Icon(Icons.Rounded.MyLocation, contentDescription = null, tint = Color.White, modifier = Modifier.size(14.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Go", color = Color.White, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                            }
                                        }
                                        IconButton(onClick = { onDeleteWaypoint(wp.id) }) {
                                            Icon(Icons.Rounded.Delete, contentDescription = "Delete waypoint", tint = CoralPop, modifier = Modifier.size(18.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Live 3D Quiz Chest Challenge Dialog appearing over the open 3D world!
 */
@Composable
fun QuickQuizChestOverlay(
    question: QuizQuestion?,
    onAnswer: (Int) -> Unit,
    onRetryNewQuestion: () -> Unit,
    wrongHint: String?,
    onClose: () -> Unit
) {
    AnimatedVisibility(visible = question != null, enter = fadeIn(), exit = fadeOut()) {
        val q = question ?: return@AnimatedVisibility
        var showTip by remember(q.id) { mutableStateOf(false) }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0x990A1426))
                .clickable(onClick = onClose),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xF5192342),
                shadowElevation = 12.dp,
                modifier = Modifier
                    .widthIn(max = 490.dp)
                    .fillMaxWidth(0.92f)
                    .border(2.dp, BerryViolet, RoundedCornerShape(24.dp))
                    .clickable(enabled = false) {}
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(BerryViolet.copy(alpha = 0.3f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Rounded.Psychology, contentDescription = null, tint = Color(0xFFD8C9FF), modifier = Modifier.size(20.dp))
                        }
                        Spacer(Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Quiz Chest Unlocked!",
                                color = SunlitAmber,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 16.sp
                            )
                            Text(
                                text = "Answer right for +60 Coins, +12 Energy, Juice & Star!",
                                color = Color.White.copy(alpha = 0.85f),
                                fontFamily = NunitoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                        Surface(
                            shape = CircleShape,
                            color = if (showTip) SunlitAmber else Color.White.copy(alpha = 0.14f),
                            modifier = Modifier.clickable { showTip = !showTip }
                        ) {
                            Icon(
                                Icons.Rounded.Lightbulb,
                                contentDescription = "Hint",
                                tint = if (showTip) Color(0xFF4A2E00) else SunlitAmber,
                                modifier = Modifier.padding(8.dp).size(16.dp)
                            )
                        }
                        IconButton(onClick = onClose) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close", tint = Color.White)
                        }
                    }

                    Text(
                        text = q.prompt,
                        color = Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                        lineHeight = 23.sp
                    )

                    if (showTip || wrongHint != null) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0x33FFD23F),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = wrongHint ?: "Tip: ${q.hint}",
                                color = Color(0xFFFFEEAA),
                                fontFamily = NunitoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                        }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            ChestOptionPill("A", q.options.getOrElse(0) { "" }, { onAnswer(0) }, Modifier.weight(1f))
                            ChestOptionPill("B", q.options.getOrElse(1) { "" }, { onAnswer(1) }, Modifier.weight(1f))
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            ChestOptionPill("C", q.options.getOrElse(2) { "" }, { onAnswer(2) }, Modifier.weight(1f))
                            ChestOptionPill("D", q.options.getOrElse(3) { "" }, { onAnswer(3) }, Modifier.weight(1f))
                        }
                    }

                    if (wrongHint != null) {
                        GamePillButton(
                            text = "TRY NEW QUESTION",
                            containerColor = MeadowEmerald,
                            shadowColor = MeadowEmeraldDark,
                            height = 44.dp,
                            onClick = onRetryNewQuestion,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ChestOptionPill(
    letter: String,
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = Color(0xFF283C66),
        modifier = modifier
            .height(48.dp)
            .border(1.5.dp, Color.White.copy(alpha = 0.28f), RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(24.dp)
                    .clip(CircleShape)
                    .background(BerryViolet),
                contentAlignment = Alignment.Center
            ) {
                Text(letter, color = Color.White, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            }
            Spacer(Modifier.width(7.dp))
            Text(
                text = text,
                color = Color.White,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

/**
 * Compact landscape Controls Guide overlay so first-time players immediately learn all actions.
 */
@Composable
fun ControlsGuideOverlay(
    visible: Boolean,
    onClose: () -> Unit
) {
    AnimatedVisibility(visible = visible, enter = fadeIn(), exit = fadeOut()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0x99071324))
                .clickable(onClick = onClose),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = Color(0xF512233C),
                shadowElevation = 10.dp,
                modifier = Modifier
                    .widthIn(max = 520.dp)
                    .fillMaxWidth(0.92f)
                    .heightIn(max = 360.dp)
                    .border(1.5.dp, SkyAzure.copy(alpha = 0.65f), RoundedCornerShape(24.dp))
                    .clickable(enabled = false) {}
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Rounded.Gamepad, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(24.dp))
                        Spacer(Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Quick Controls Guide",
                                color = Color.White,
                                fontFamily = FredokaFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 17.sp
                            )
                            Text(
                                text = "Everything you need to explore, build & quiz",
                                color = Color(0xFF9CD0FF),
                                fontFamily = NunitoFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp
                            )
                        }
                        IconButton(onClick = onClose) {
                            Icon(Icons.Rounded.Close, contentDescription = "Close controls guide", tint = Color.White)
                        }
                    }

                    val tips = listOf(
                        "Move & Sprint" to "Use the left joystick to walk. Tap Run/Crouch on the right pad.",
                        "Look & Camera" to "Drag anywhere on the 3D screen to look around. Tap the camera icon for First-Person View.",
                        "Build & Mine" to "Switch PLAY / BUILD in the top bar. Tap to place blocks or stamps; use Undo/Redo anytime.",
                        "Tools & Blasters" to "Open CRAFT to forge pickaxes, swords, energy blasters & ammo from gathered ore.",
                        "Waypoints & Save" to "Your builds autosave offline! Tap the pin icon to save spots or teleport Home.",
                        "Brain Quiz & Chests" to "Find glowing purple Quiz Chests or tap Quiz for bonus coins, loot & XP."
                    )
                    LazyColumn(
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f, fill = false),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        items(tips) { (title, desc) ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(Color(0xFF1A3152))
                                    .padding(horizontal = 12.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = title,
                                    color = SunlitAmber,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    modifier = Modifier.width(126.dp)
                                )
                                Text(
                                    text = desc,
                                    color = Color.White.copy(alpha = 0.92f),
                                    fontFamily = NunitoFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 11.sp,
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }

                    GamePillButton(
                        text = "GOT IT — LET'S PLAY!",
                        containerColor = MeadowEmerald,
                        shadowColor = MeadowEmeraldDark,
                        height = 46.dp,
                        onClick = onClose,
                        modifier = Modifier.fillMaxWidth(),
                        testTag = "controls_guide_close"
                    )
                }
            }
        }
    }
}

