package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.GameSettings
import com.example.model.GraphicsQuality
import com.example.ui.GameUiState
import com.example.ui.components.VsmartScreenHeader

@Composable
fun SettingsScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onUpdateSettings: ((GameSettings) -> GameSettings) -> Unit
) {
    BackHandler { onBack() }
    val gs = state.settings

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .windowInsetsPadding(WindowInsets.statusBars)
            .windowInsetsPadding(WindowInsets.navigationBars)
    ) {
        VsmartScreenHeader(
            title = "Settings",
            subtitle = "Graphics, controls & local device options",
            onBack = onBack
        )

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Graphics & Performance", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        GraphicsQuality.entries.forEach { q ->
                            FilterChip(
                                selected = gs.quality == q,
                                onClick = { onUpdateSettings { it.copy(quality = q) } },
                                label = { Text(q.name.lowercase().replaceFirstChar { it.uppercase() }, fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                            )
                        }
                    }
                    Text(
                        text = "Active preset: ${gs.quality.label} • Greedy-meshed chunks enabled",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    ToggleSettingRow("Auto Day/Night Sky Cycle", gs.autoDayNight) {
                        onUpdateSettings { s -> s.copy(autoDayNight = it) }
                    }
                    ToggleSettingRow("Dark Menu Theme", gs.darkUiMode) {
                        onUpdateSettings { s -> s.copy(darkUiMode = it) }
                    }
                }
            }

            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Touch & Camera Controls", style = MaterialTheme.typography.titleMedium)
                    Text("Camera Sensitivity: ${"%.1f".format(gs.cameraSensitivity)}x", style = MaterialTheme.typography.bodySmall)
                    Slider(
                        value = gs.cameraSensitivity,
                        onValueChange = { onUpdateSettings { s -> s.copy(cameraSensitivity = it) } },
                        valueRange = 0.5f..2.0f
                    )
                    ToggleSettingRow("Invert Camera Y-Axis", gs.invertY) {
                        onUpdateSettings { s -> s.copy(invertY = it) }
                    }
                    ToggleSettingRow("Left-Handed Controls (Swap Joystick)", gs.leftHandedControls) {
                        onUpdateSettings { s -> s.copy(leftHandedControls = it) }
                    }
                    ToggleSettingRow("Haptic Feedback", gs.hapticsEnabled) {
                        onUpdateSettings { s -> s.copy(hapticsEnabled = it) }
                    }
                    ToggleSettingRow("Sound Effects", gs.soundEffects) {
                        onUpdateSettings { s -> s.copy(soundEffects = it) }
                    }
                    ToggleSettingRow("Background Music", gs.musicEnabled) {
                        onUpdateSettings { s -> s.copy(musicEnabled = it) }
                    }
                    Text("Music Volume: ${(gs.musicVolume * 100).toInt()}%", style = MaterialTheme.typography.bodySmall)
                    Slider(
                        value = gs.musicVolume,
                        onValueChange = { onUpdateSettings { s -> s.copy(musicVolume = it) } },
                        valueRange = 0f..1f
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Controls Quick Guide", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "• Left Stick: Move  • Drag Screen: Look  • Jump / Run / Crouch: Right Pad\n• Tap World (BUILD): Place block or stamp  • Tap Pin: Waypoints & Return Home\n• Camera Icon: Toggle First-Person View  • Quiz Chests: Answer for bonus coins & loot",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("About & Privacy • Vsmart World v1.0.0", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "Original 3D Open-World Voxel Sandbox for Android. All worlds, block edits, waypoints, crafting items, and Brain Quiz progress are saved 100% locally on your device using offline SQLite.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = "Privacy Summary: No accounts required • No personal data collected • No third-party tracking • No ads • No open text chat • No in-app purchases or loot boxes.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(
                        text = "Family & Kids Friendly • 100% Offline-First",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}
