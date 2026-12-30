package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.ParentSecurity
import com.example.model.ModerationStatus
import com.example.model.ParentSettings
import com.example.model.WorldSummary
import com.example.ui.GameUiState
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure

@Composable
fun ParentDashboardScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onUpdateParentSettings: ((ParentSettings) -> ParentSettings) -> Unit,
    onApproveWorld: (WorldSummary) -> Unit,
    onClearReports: () -> Unit
) {
    BackHandler { onBack() }

    val ps = state.parentSettings
    var unlocked by remember(ps.pinCode) { mutableStateOf(ps.pinCode.isEmpty()) }
    var pinEntry by remember { mutableStateOf("") }
    var newPinDraft by remember { mutableStateOf("") }
    var pinError by remember { mutableStateOf(false) }

    val pendingWorlds = remember(state.worlds) {
        state.worlds.filter { it.moderationStatus == ModerationStatus.PENDING }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.statusBars)
                .windowInsetsPadding(WindowInsets.navigationBars)
        ) {
            VsmartScreenHeader(
                title = "Parent Dashboard",
                subtitle = "On-device safety controls & playtime limits",
                onBack = onBack
            )

            if (!unlocked) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, tint = SkyAzure, modifier = Modifier.size(56.dp))
                    Spacer(Modifier.height(12.dp))
                    Text("Enter Parent PIN", style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.height(12.dp))
                    OutlinedTextField(
                        value = pinEntry,
                        onValueChange = { if (it.length <= 4) { pinEntry = it; pinError = false } },
                        label = { Text("4-digit PIN") },
                        visualTransformation = PasswordVisualTransformation(),
                        isError = pinError,
                        singleLine = true
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(onClick = {
                        if (ParentSecurity.verifyPin(pinEntry, ps.pinCode)) unlocked = true else pinError = true
                    }) {
                        Text("Unlock Dashboard", fontFamily = FredokaFontFamily)
                    }
                }
            } else {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Playtime Meter
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Timer, contentDescription = null, tint = SkyAzure)
                                Spacer(Modifier.width(8.dp))
                                Text("Daily Playtime Limit: ${ps.dailyLimitMinutes} min", style = MaterialTheme.typography.titleMedium)
                            }
                            LinearProgressIndicator(
                                progress = { (ps.minutesPlayedToday.toFloat() / ps.dailyLimitMinutes.coerceAtLeast(15)).coerceIn(0f, 1f) },
                                color = MeadowEmerald,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(10.dp)
                                    .clip(RoundedCornerShape(10.dp))
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    "Used today: ${ps.minutesPlayedToday} min",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                if (ps.minutesPlayedToday > 0) {
                                    OutlinedButton(onClick = {
                                        onUpdateParentSettings { s -> s.copy(minutesPlayedToday = 0) }
                                    }) {
                                        Text("Reset Today")
                                    }
                                }
                            }
                            Slider(
                                value = ps.dailyLimitMinutes.toFloat(),
                                onValueChange = { onUpdateParentSettings { s -> s.copy(dailyLimitMinutes = it.toInt()) } },
                                valueRange = 15f..120f,
                                steps = 6
                            )
                        }
                    }

                    // Safety Toggles
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Shield, contentDescription = null, tint = MeadowEmerald)
                                Spacer(Modifier.width(8.dp))
                                Text("Privacy & Content Controls", style = MaterialTheme.typography.titleMedium)
                            }
                            ToggleSettingRow("Safe preset emotes only (no text chat)", ps.safeEmotesOnly) {
                                onUpdateParentSettings { s -> s.copy(safeEmotesOnly = it) }
                            }
                            ToggleSettingRow("Allow World Discovery catalog", ps.allowWorldDiscovery) {
                                onUpdateParentSettings { s -> s.copy(allowWorldDiscovery = it) }
                            }
                            ToggleSettingRow("Allow submitting builds for review", ps.allowUserPublishing) {
                                onUpdateParentSettings { s -> s.copy(allowUserPublishing = it) }
                            }
                        }
                    }

                    // Moderation Queue
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Local Review Queue (${pendingWorlds.size})", style = MaterialTheme.typography.titleMedium)
                            if (pendingWorlds.isEmpty()) {
                                Text("No builds waiting for local review on this device.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else {
                                pendingWorlds.forEach { w ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Column {
                                            Text(w.name, fontWeight = FontWeight.Bold)
                                            Text("By ${w.creatorName}", style = MaterialTheme.typography.bodySmall)
                                        }
                                        Button(onClick = { onApproveWorld(w) }) {
                                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Approve")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Reports Log
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Safety Reports (${state.reports.size})", style = MaterialTheme.typography.titleMedium)
                                if (state.reports.isNotEmpty()) {
                                    OutlinedButton(onClick = onClearReports) { Text("Clear", color = CoralPop) }
                                }
                            }
                            if (state.reports.isEmpty()) {
                                Text("All clear — zero safety reports logged.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else {
                                state.reports.forEach { r ->
                                    Text("• ${r.worldName}: ${r.reason}", style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }

                    // Optional Parent PIN Setup
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Parent Lock PIN", style = MaterialTheme.typography.titleMedium)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                OutlinedTextField(
                                    value = newPinDraft,
                                    onValueChange = { if (it.length <= 4 && it.all(Char::isDigit)) newPinDraft = it },
                                    label = { Text(if (ps.pinCode.isEmpty()) "Set 4-digit PIN" else "Change PIN") },
                                    singleLine = true,
                                    modifier = Modifier.weight(1f)
                                )
                                Button(onClick = {
                                    if (newPinDraft.length == 4) {
                                        onUpdateParentSettings { s -> s.copy(pinCode = ParentSecurity.hashPin(newPinDraft)) }
                                        newPinDraft = ""
                                    }
                                }) { Text("Save") }
                                if (ps.pinCode.isNotEmpty()) {
                                    OutlinedButton(onClick = {
                                        onUpdateParentSettings { s -> s.copy(pinCode = "") }
                                        newPinDraft = ""
                                    }) { Text("Clear", color = CoralPop) }
                                }
                            }
                        }
                    }
                }
            }
        }
        FloatingGameToast(
            message = state.toastMessage,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .windowInsetsPadding(WindowInsets.statusBars)
                .padding(top = 60.dp)
        )
    }
}

@Composable
internal fun ToggleSettingRow(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
