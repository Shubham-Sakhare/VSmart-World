package com.example.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Upload
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.ModerationStatus
import com.example.model.WorldSummary
import com.example.model.WorldTheme
import com.example.ui.GameUiState
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.GamePillButton
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber

@Composable
fun WorldsScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onOpenWorld: (WorldSummary, Boolean) -> Unit,
    onCreateWorld: (String, WorldTheme) -> Unit,
    onDeleteWorld: (String) -> Unit,
    onSubmitPublish: (WorldSummary) -> Unit,
    onReportWorld: (String, String, String) -> Unit,
    onExportShareCode: (WorldSummary) -> Unit,
    onClearShareCode: () -> Unit,
    onImportShareCode: (String) -> Unit
) {
    BackHandler { onBack() }

    val context = LocalContext.current
    val categories = listOf("All", "Featured", "Creative", "Adventure", "Racing", "My Worlds")
    var selectedCategory by remember { mutableStateOf("All") }
    var searchQuery by remember { mutableStateOf("") }
    var showCreateDialog by remember { mutableStateOf(false) }
    var showImportDialog by remember { mutableStateOf(false) }
    var reportTarget by remember { mutableStateOf<WorldSummary?>(null) }

    val filtered = remember(state.worlds, selectedCategory, searchQuery, state.parentSettings.allowWorldDiscovery) {
        state.worlds.filter { w ->
            val allowedByParent = state.parentSettings.allowWorldDiscovery || w.isCustom || w.theme == WorldTheme.HOME
            val catOk = when (selectedCategory) {
                "All" -> true
                "My Worlds" -> w.isCustom
                else -> w.theme.category == selectedCategory
            }
            val queryOk = searchQuery.isBlank() ||
                    w.name.contains(searchQuery, ignoreCase = true) ||
                    w.theme.subtitle.contains(searchQuery, ignoreCase = true)
            allowedByParent && catOk && queryOk
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showCreateDialog = true },
                containerColor = MeadowEmerald,
                contentColor = Color.White,
                modifier = Modifier.testTag("worlds_create_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Create New World")
            }
        }
    ) { padding ->
        Box(modifier = Modifier.fillMaxSize()) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .windowInsetsPadding(WindowInsets.statusBars)
            ) {
                VsmartScreenHeader(
                    title = "World Discovery",
                    subtitle = "7 realms • Offline Share Codes",
                    coins = state.coins,
                    onBack = onBack
                )

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text("Search worlds...") },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        singleLine = true,
                        shape = RoundedCornerShape(18.dp),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedButton(
                        onClick = { showImportDialog = true },
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Icon(Icons.Rounded.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Import", fontSize = 12.sp)
                    }
                }

                LazyRow(
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    items(categories) { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat, fontWeight = FontWeight.Bold) }
                        )
                    }
                }

                androidx.compose.foundation.lazy.grid.LazyVerticalGrid(
                    columns = androidx.compose.foundation.lazy.grid.GridCells.Adaptive(minSize = 270.dp),
                    contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 84.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(filtered.size, key = { filtered[it].id }) { idx ->
                        val world = filtered[idx]
                        WorldDiscoveryCard(
                            world = world,
                            onPlay = { onOpenWorld(world, false) },
                            onBuild = { onOpenWorld(world, true) },
                            onShare = { onExportShareCode(world) },
                            onSubmitPublish = { onSubmitPublish(world) },
                            onDelete = { onDeleteWorld(world.id) },
                            onReport = { reportTarget = world }
                        )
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

    if (showCreateDialog) {
        CreateWorldDialog(
            onDismiss = { showCreateDialog = false },
            onCreate = { name, theme ->
                showCreateDialog = false
                onCreateWorld(name, theme)
            }
        )
    }

    if (showImportDialog) {
        var codeDraft by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showImportDialog = false },
            title = { Text("Import Share Code", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = codeDraft,
                    onValueChange = { codeDraft = it },
                    label = { Text("Paste VSMART1:... code") },
                    maxLines = 4,
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    showImportDialog = false
                    onImportShareCode(codeDraft)
                }) { Text("Import World", fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { showImportDialog = false }) { Text("Cancel") }
            }
        )
    }

    state.shareCodeExport?.let { code ->
        AlertDialog(
            onDismissRequest = onClearShareCode,
            title = { Text("Offline Share Code", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Share this code with friends to clone your world offline (no server needed):", style = MaterialTheme.typography.bodySmall)
                    OutlinedTextField(
                        value = code,
                        onValueChange = {},
                        readOnly = true,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    cm.setPrimaryClip(ClipData.newPlainText("Vsmart World Code", code))
                    onClearShareCode()
                }) { Text("Copy & Close", fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = onClearShareCode) { Text("Close") }
            }
        )
    }

    reportTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { reportTarget = null },
            title = { Text("Report ${target.name}?", fontFamily = FredokaFontFamily) },
            text = { Text("Log this world locally for parent review on this device.") },
            confirmButton = {
                TextButton(onClick = {
                    onReportWorld(target.id, target.name, "Inappropriate build or content")
                    reportTarget = null
                }) { Text("Report Safety Issue", color = CoralPop) }
            },
            dismissButton = {
                TextButton(onClick = { reportTarget = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun WorldDiscoveryCard(
    world: WorldSummary,
    onPlay: () -> Unit,
    onBuild: () -> Unit,
    onShare: () -> Unit,
    onSubmitPublish: () -> Unit,
    onDelete: () -> Unit,
    onReport: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 3.dp,
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(22.dp))
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(132.dp)
                    .clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
                    .clickable(onClick = onPlay)
            ) {
                Image(
                    painter = painterResource(id = world.theme.thumbnailRes),
                    contentDescription = world.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Surface(shape = CircleShape, color = Color(world.theme.badgeColor or (0xE8 shl 24))) {
                        Text(
                            text = if (world.isCustom) world.moderationStatus.label else world.theme.category,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                    Surface(shape = CircleShape, color = Color(0xCC162235)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
                        ) {
                            Icon(Icons.Rounded.Star, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(13.dp))
                            Spacer(Modifier.width(3.dp))
                            Text("${world.starsCollected}/${world.totalStars}", color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(world.name, style = MaterialTheme.typography.titleLarge)
                        Text(
                            text = "${world.theme.subtitle} • By ${world.creatorName}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = onShare) {
                        Icon(Icons.Rounded.Share, contentDescription = "Export Share Code", tint = SkyAzure)
                    }
                    if (world.isCustom && world.moderationStatus == ModerationStatus.PRIVATE) {
                        IconButton(onClick = onSubmitPublish) {
                            Icon(Icons.Rounded.Upload, contentDescription = "Send to Local Parent Review", tint = MeadowEmerald)
                        }
                    }
                    if (world.isCustom) {
                        IconButton(onClick = onDelete) {
                            Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete World", tint = CoralPop)
                        }
                    } else {
                        IconButton(onClick = onReport) {
                            Icon(Icons.Rounded.Flag, contentDescription = "Report World", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    GamePillButton(
                        text = "PLAY",
                        icon = Icons.Rounded.PlayArrow,
                        containerColor = MeadowEmerald,
                        height = 46.dp,
                        onClick = onPlay,
                        modifier = Modifier.weight(1f)
                    )
                    GamePillButton(
                        text = "BUILD",
                        icon = Icons.Rounded.Build,
                        containerColor = SkyAzure,
                        height = 46.dp,
                        onClick = onBuild,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

@Composable
private fun CreateWorldDialog(
    onDismiss: () -> Unit,
    onCreate: (String, WorldTheme) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var selectedTheme by remember { mutableStateOf(WorldTheme.HOME) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Create New World", fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("World Name") },
                    placeholder = { Text("My Sky Castle") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                Text("Choose Starting Template", style = MaterialTheme.typography.titleSmall)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(WorldTheme.entries) { theme ->
                        FilterChip(
                            selected = selectedTheme == theme,
                            onClick = { selectedTheme = theme },
                            label = { Text(theme.title, fontSize = 12.sp) }
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = { onCreate(name, selectedTheme) }) {
                Text("Create & Build", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}
