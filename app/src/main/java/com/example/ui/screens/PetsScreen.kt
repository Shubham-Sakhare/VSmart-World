package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Pets
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.PetState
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
fun PetsScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onSelectOrUnlockPet: (PetState) -> Unit,
    onFeedPet: (PetState) -> Unit
) {
    BackHandler { onBack() }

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
                title = "Pet Sanctuary",
                subtitle = "Collect, feed & bring pets into every 3D world",
                coins = state.coins,
                onBack = onBack
            )

            androidx.compose.foundation.lazy.grid.LazyVerticalGrid(
                columns = androidx.compose.foundation.lazy.grid.GridCells.Adaptive(minSize = 290.dp),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(state.pets.size, key = { state.pets[it].type.id }) { idx ->
                    val pet = state.pets[idx]
                    val isActive = state.activePet == pet.type
                    Surface(
                        shape = RoundedCornerShape(22.dp),
                        color = MaterialTheme.colorScheme.surface,
                        shadowElevation = 3.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(
                                width = if (isActive) 2.5.dp else 1.dp,
                                color = if (isActive) MeadowEmerald else MaterialTheme.colorScheme.outline,
                                shape = RoundedCornerShape(22.dp)
                            )
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .size(62.dp)
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(Color(pet.type.bodyColor or (0xFF shl 24)))
                                        .border(2.dp, Color(pet.type.accentColor or (0xFF shl 24)), RoundedCornerShape(18.dp)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Pets,
                                        contentDescription = pet.type.displayName,
                                        tint = Color(0xFF162235),
                                        modifier = Modifier.size(30.dp)
                                    )
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text(pet.type.displayName, style = MaterialTheme.typography.titleLarge)
                                        if (isActive) {
                                            Surface(shape = CircleShape, color = MeadowEmerald) {
                                                Text(
                                                    "ACTIVE",
                                                    color = Color.White,
                                                    fontFamily = FredokaFontFamily,
                                                    fontWeight = FontWeight.Bold,
                                                    fontSize = 10.sp,
                                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                                )
                                            }
                                        }
                                    }
                                    Text(
                                        "${pet.type.species} • Lv.${pet.level} • ${pet.type.abilityText}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (pet.unlocked) {
                                        Spacer(Modifier.height(6.dp))
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Icon(Icons.Rounded.Favorite, contentDescription = null, tint = CoralPop, modifier = Modifier.size(14.dp))
                                            LinearProgressIndicator(
                                                progress = { pet.happiness / 100f },
                                                color = CoralPop,
                                                trackColor = CoralPop.copy(alpha = 0.16f),
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .height(8.dp)
                                                    .clip(CircleShape)
                                            )
                                            Text("${pet.happiness}%", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                if (pet.unlocked) {
                                    GamePillButton(
                                        text = if (isActive) "FOLLOWING" else "EQUIP PET",
                                        icon = if (isActive) Icons.Rounded.CheckCircle else Icons.Rounded.Pets,
                                        containerColor = if (isActive) MeadowEmerald else SkyAzure,
                                        height = 46.dp,
                                        onClick = { onSelectOrUnlockPet(pet) },
                                        modifier = Modifier.weight(1f)
                                    )
                                    GamePillButton(
                                        text = "FEED",
                                        icon = Icons.Rounded.Restaurant,
                                        containerColor = SunlitAmber,
                                        contentColor = Color(0xFF4A2E00),
                                        height = 46.dp,
                                        onClick = { onFeedPet(pet) },
                                        modifier = Modifier.weight(0.8f)
                                    )
                                } else {
                                    GamePillButton(
                                        text = "UNLOCK • ${pet.type.cost} Coins",
                                        containerColor = SunlitAmber,
                                        contentColor = Color(0xFF4A2E00),
                                        height = 46.dp,
                                        onClick = { onSelectOrUnlockPet(pet) },
                                        modifier = Modifier.fillMaxWidth()
                                    )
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
