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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CardGiftcard
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.GameUiState
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.GamePillButton
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import com.example.ui.theme.SunlitAmberDark

@Composable
fun MissionsScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onClaimDaily: () -> Unit,
    onClaimMission: (String) -> Unit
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
                title = "Quests & Rewards",
                subtitle = "100% free family-friendly rewards",
                coins = state.coins,
                onBack = onBack
            )

            LazyColumn(
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Surface(
                        shape = RoundedCornerShape(24.dp),
                        color = Color.Transparent,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(24.dp))
                            .background(Brush.linearGradient(listOf(SkyAzure, Color(0xFF42B4FF))))
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.CardGiftcard, contentDescription = null, tint = SunlitAmber, modifier = Modifier.size(26.dp))
                                Spacer(Modifier.width(8.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Daily Gift Streak", color = Color.White, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                                    Text("Day ${state.dailyStreak} of 7 • Transparent free coins", color = Color.White.copy(alpha = 0.88f), style = MaterialTheme.typography.bodySmall)
                                }
                            }
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                items((1..7).toList()) { day ->
                                    val done = day < state.dailyStreak || (day == state.dailyStreak && !state.dailyRewardAvailable)
                                    Surface(
                                        shape = RoundedCornerShape(14.dp),
                                        color = if (done) MeadowEmerald else Color.White.copy(alpha = 0.2f),
                                        modifier = Modifier.width(56.dp)
                                    ) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            modifier = Modifier.padding(vertical = 8.dp)
                                        ) {
                                            Text("D$day", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                                            Text("+${50 + day * 15}", color = SunlitAmber, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                        }
                                    }
                                }
                            }
                            GamePillButton(
                                text = if (state.dailyRewardAvailable) "CLAIM DAY ${state.dailyStreak} GIFT" else "CLAIMED TODAY",
                                containerColor = if (state.dailyRewardAvailable) SunlitAmber else Color.White.copy(alpha = 0.28f),
                                contentColor = if (state.dailyRewardAvailable) Color(0xFF4A2E00) else Color.White,
                                height = 48.dp,
                                onClick = { if (state.dailyRewardAvailable) onClaimDaily() }
                            )
                        }
                    }
                }

                items(state.missions, key = { it.id }) { m ->
                    val ready = m.progress >= m.goal && !m.claimed
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.surface,
                        shadowElevation = 2.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(
                                width = if (ready) 2.dp else 1.dp,
                                color = if (ready) SunlitAmber else MaterialTheme.colorScheme.outline,
                                shape = RoundedCornerShape(20.dp)
                            )
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(m.title, style = MaterialTheme.typography.titleMedium)
                                    Text(m.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                Surface(shape = CircleShape, color = SunlitAmber.copy(alpha = 0.2f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Icon(Icons.Rounded.MonetizationOn, contentDescription = null, tint = SunlitAmberDark, modifier = Modifier.size(15.dp))
                                        Spacer(Modifier.width(3.dp))
                                        Text("+${m.rewardCoins}", color = SunlitAmberDark, fontFamily = FredokaFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                    }
                                }
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                LinearProgressIndicator(
                                    progress = { (m.progress.toFloat() / m.goal.coerceAtLeast(1)).coerceIn(0f, 1f) },
                                    color = if (m.claimed) MeadowEmerald else SkyAzure,
                                    trackColor = SkyAzure.copy(alpha = 0.14f),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(9.dp)
                                        .clip(CircleShape)
                                )
                                Text("${m.progress}/${m.goal}", style = MaterialTheme.typography.labelSmall)
                            }
                            if (m.claimed) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = MeadowEmerald, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Reward claimed", color = MeadowEmerald, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                }
                            } else if (ready) {
                                GamePillButton(
                                    text = "CLAIM +${m.rewardCoins} COINS",
                                    containerColor = MeadowEmerald,
                                    height = 46.dp,
                                    onClick = { onClaimMission(m.id) }
                                )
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
