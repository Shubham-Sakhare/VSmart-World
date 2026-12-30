package com.example.ui.screens

import androidx.activity.compose.BackHandler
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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.NavigateNext
import androidx.compose.material.icons.rounded.Psychology
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.QuizCategory
import com.example.model.QuizFeedback
import com.example.model.QuizQuestion
import com.example.ui.GameUiState
import com.example.ui.components.CoinBadge
import com.example.ui.components.FloatingGameToast
import com.example.ui.components.GamePillButton
import com.example.ui.components.VsmartScreenHeader
import com.example.ui.theme.BerryViolet
import com.example.ui.theme.CoralPop
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.MeadowEmerald
import com.example.ui.theme.MeadowEmeraldDark
import com.example.ui.theme.NunitoFontFamily
import com.example.ui.theme.SkyAzure
import com.example.ui.theme.SunlitAmber
import com.example.ui.theme.SunlitAmberDark
import kotlinx.coroutines.delay

/**
 * Wide landscape Brain & Game Skill Quiz Arena.
 * Players sharpen Math, Logic, Science, World Knowledge, and Vsmart Game Skills
 * to earn Coins, Energy Cells, Berry Juice, Brain XP, and Golden Stars spawned in the 3D world!
 */
@Composable
fun QuizScreen(
    state: GameUiState,
    onBack: () -> Unit,
    onSelectCategory: (QuizCategory) -> Unit,
    onAnswer: (Int, Boolean) -> Unit,
    onNextQuestion: () -> Unit
) {
    BackHandler { onBack() }

    val question = state.currentQuizQuestion
    val feedback = state.quizFeedback
    val stats = state.quizStats

    var showHint by remember(question.id) { mutableStateOf(false) }
    var speedBonusSeconds by remember(question.id) { mutableIntStateOf(15) }

    // Gentle speed bonus countdown — NEVER punishes kids when it reaches 0!
    LaunchedEffect(question.id, feedback == null) {
        if (feedback == null) {
            speedBonusSeconds = 15
            while (speedBonusSeconds > 0 && state.quizFeedback == null) {
                delay(1000)
                speedBonusSeconds--
            }
        }
    }

    val speedBonusActive = speedBonusSeconds > 0

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.linearGradient(
                    listOf(Color(0xFF0E203C), Color(0xFF19355B), Color(0xFF28245B))
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(bottom = 10.dp)
        ) {
            // Top Header
            VsmartScreenHeader(
                title = "Brain Quiz Arena",
                subtitle = "Play quizzes to level up your Brain & Game Skills!",
                onBack = onBack,
                trailing = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        // Streak Pill
                        Surface(
                            shape = CircleShape,
                            color = if (stats.currentStreak > 0) Color(0xFF3E2414) else Color(0xCC162235),
                            modifier = Modifier.border(
                                1.5.dp,
                                if (stats.currentStreak > 0) SunlitAmber else Color.White.copy(alpha = 0.25f),
                                CircleShape
                            )
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(
                                    Icons.Rounded.LocalFireDepartment,
                                    contentDescription = "Streak",
                                    tint = if (stats.currentStreak > 0) SunlitAmber else Color.White.copy(alpha = 0.5f),
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = "${stats.currentStreak}",
                                    color = Color.White,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                            }
                        }

                        // Brain Level Pill
                        Surface(
                            shape = CircleShape,
                            color = BerryViolet.copy(alpha = 0.35f),
                            modifier = Modifier.border(1.5.dp, BerryViolet, CircleShape)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(
                                    Icons.Rounded.Psychology,
                                    contentDescription = "Brain Level",
                                    tint = Color(0xFFD7C8FF),
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = "LV ${stats.level}",
                                    color = Color.White,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                            }
                        }

                        CoinBadge(coins = state.coins)
                    }
                }
            )

            // Category Filter Strip
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 14.dp, vertical = 2.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                QuizCategory.entries.forEach { cat ->
                    val selected = cat == state.quizCategory
                    val accent = Color(cat.colorHex)
                    Surface(
                        shape = CircleShape,
                        color = if (selected) accent else Color(0xAA162235),
                        modifier = Modifier
                            .border(
                                width = if (selected) 2.dp else 1.dp,
                                color = if (selected) Color.White else accent.copy(alpha = 0.5f),
                                shape = CircleShape
                            )
                            .clickable { onSelectCategory(cat) }
                            .testTag("quiz_cat_${cat.name.lowercase()}")
                    ) {
                        Text(
                            text = cat.label,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                        )
                    }
                }
            }

            Spacer(Modifier.height(6.dp))

            // Main Split Landscape Arena: Question Card (left) + Stats & Rewards Panel (right)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .padding(horizontal = 14.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                // LEFT: Active Question & 2x2 Big Tactile Answer Buttons
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = Color(0xEC16243B),
                    shadowElevation = 8.dp,
                    modifier = Modifier
                        .weight(1.75f)
                        .fillMaxHeight()
                        .border(1.5.dp, Color.White.copy(alpha = 0.22f), RoundedCornerShape(24.dp))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        // Top metadata row inside card
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            val catColor = Color(question.category.colorHex)
                            Surface(
                                shape = CircleShape,
                                color = catColor.copy(alpha = 0.25f),
                                modifier = Modifier.border(1.dp, catColor, CircleShape)
                            ) {
                                Text(
                                    text = "${question.category.shortLabel} • ${question.difficulty.label}",
                                    color = Color.White,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 11.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }

                            Surface(
                                shape = CircleShape,
                                color = if (speedBonusActive) Color(0x40FFD23F) else Color.White.copy(alpha = 0.1f)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
                                ) {
                                    Icon(
                                        Icons.Rounded.Timer,
                                        contentDescription = "Speed Bonus Timer",
                                        tint = if (speedBonusActive) SunlitAmber else Color.White.copy(alpha = 0.6f),
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text(
                                        text = if (speedBonusActive) "Speed +10 (${speedBonusSeconds}s)" else "Take your time!",
                                        color = if (speedBonusActive) SunlitAmber else Color.White.copy(alpha = 0.7f),
                                        fontFamily = NunitoFontFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp
                                    )
                                }
                            }

                            Spacer(Modifier.weight(1f))

                            // Optional Hint Pill
                            if (feedback == null) {
                                Surface(
                                    shape = CircleShape,
                                    color = if (showHint) SunlitAmber else Color.White.copy(alpha = 0.14f),
                                    modifier = Modifier
                                        .clickable { showHint = !showHint }
                                        .testTag("quiz_hint_button")
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Icon(
                                            Icons.Rounded.Lightbulb,
                                            contentDescription = "Show Hint",
                                            tint = if (showHint) Color(0xFF4A2E00) else SunlitAmber,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Spacer(Modifier.width(4.dp))
                                        Text(
                                            text = "Hint",
                                            color = if (showHint) Color(0xFF4A2E00) else Color.White,
                                            fontFamily = FredokaFontFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 11.sp
                                        )
                                    }
                                }
                            }
                        }

                        // Soft Speed Bonus Bar
                        LinearProgressIndicator(
                            progress = { speedBonusSeconds / 15f },
                            color = if (speedBonusSeconds > 5) SunlitAmber else SkyAzure,
                            trackColor = Color.White.copy(alpha = 0.12f),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(4.dp)
                                .clip(CircleShape)
                        )

                        // Main Question Prompt
                        Text(
                            text = question.prompt,
                            color = Color.White,
                            fontFamily = FredokaFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 20.sp,
                            lineHeight = 25.sp,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )

                        // Optional Hint text banner
                        AnimatedVisibility(visible = showHint && feedback == null, enter = fadeIn(), exit = fadeOut()) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = Color(0x33FFD23F),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, SunlitAmber.copy(alpha = 0.5f), RoundedCornerShape(12.dp))
                            ) {
                                Text(
                                    text = "Tip: ${question.hint}",
                                    color = Color(0xFFFFEC9E),
                                    fontFamily = NunitoFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                        }

                        // 2x2 Big Tactile Answer Buttons (48dp+ touch targets!)
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                QuizOptionButton(
                                    letter = "A",
                                    text = question.options.getOrElse(0) { "" },
                                    index = 0,
                                    question = question,
                                    feedback = feedback,
                                    onClick = { onAnswer(0, speedBonusActive) },
                                    modifier = Modifier.weight(1f)
                                )
                                QuizOptionButton(
                                    letter = "B",
                                    text = question.options.getOrElse(1) { "" },
                                    index = 1,
                                    question = question,
                                    feedback = feedback,
                                    onClick = { onAnswer(1, speedBonusActive) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                QuizOptionButton(
                                    letter = "C",
                                    text = question.options.getOrElse(2) { "" },
                                    index = 2,
                                    question = question,
                                    feedback = feedback,
                                    onClick = { onAnswer(2, speedBonusActive) },
                                    modifier = Modifier.weight(1f)
                                )
                                QuizOptionButton(
                                    letter = "D",
                                    text = question.options.getOrElse(3) { "" },
                                    index = 3,
                                    question = question,
                                    feedback = feedback,
                                    onClick = { onAnswer(3, speedBonusActive) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }

                // RIGHT: Compact Brain Stats, Progress & Next Question Action
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = Color(0xDC112036),
                    shadowElevation = 6.dp,
                    modifier = Modifier
                        .weight(0.95f)
                        .fillMaxHeight()
                        .border(1.5.dp, Color.White.copy(alpha = 0.2f), RoundedCornerShape(24.dp))
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    Icons.Rounded.AutoAwesome,
                                    contentDescription = null,
                                    tint = SunlitAmber,
                                    modifier = Modifier.size(18.dp)
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = "Brain Power",
                                    color = Color.White,
                                    fontFamily = FredokaFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp
                                )
                            }

                            // XP Progress Bar
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = "Level ${stats.level}",
                                        color = Color(0xFFD7C8FF),
                                        fontFamily = FredokaFontFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp
                                    )
                                    Text(
                                        text = "${stats.xpIntoLevel}/${com.example.model.QuizStats.XP_PER_LEVEL} XP",
                                        color = Color.White.copy(alpha = 0.8f),
                                        fontFamily = NunitoFontFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp
                                    )
                                }
                                LinearProgressIndicator(
                                    progress = { stats.xpProgress },
                                    color = BerryViolet,
                                    trackColor = Color.White.copy(alpha = 0.14f),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(8.dp)
                                        .clip(CircleShape)
                                )
                            }

                            // Mini stat chips
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                QuizMiniStat("Solved", "${stats.totalCorrect}", MeadowEmerald, Modifier.weight(1f))
                                QuizMiniStat("Accuracy", "${stats.accuracyPercent}%", SkyAzure, Modifier.weight(1f))
                                QuizMiniStat("Best", "${stats.bestStreak}", SunlitAmber, Modifier.weight(1f))
                            }

                            // Reward guide box
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = Color(0x28FFD23F),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, SunlitAmber.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        Icons.Rounded.Star,
                                        contentDescription = null,
                                        tint = SunlitAmber,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        text = "Every 3 streak spawns Golden Stars + Energy Cells & Juice in your 3D world!",
                                        color = Color(0xFFFFEEAA),
                                        fontFamily = NunitoFontFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp,
                                        lineHeight = 14.sp
                                    )
                                }
                            }
                        }

                        // Result Feedback Card OR Ready indicator + Next button
                        if (feedback != null) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = if (feedback.isCorrect) Color(0x331CB85A) else Color(0x33FF6652),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(
                                            1.5.dp,
                                            if (feedback.isCorrect) MeadowEmerald else CoralPop,
                                            RoundedCornerShape(14.dp)
                                        )
                                ) {
                                    Column(modifier = Modifier.padding(10.dp)) {
                                        Text(
                                            text = if (feedback.isCorrect) "Awesome! +${feedback.coinsEarned} Coins & +${feedback.xpEarned} XP"
                                            else "Nice try! Answer: ${question.options[question.correctIndex]}",
                                            color = Color.White,
                                            fontFamily = FredokaFontFamily,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 12.sp
                                        )
                                        feedback.bonusNote?.let { note ->
                                            Text(
                                                text = note,
                                                color = SunlitAmber,
                                                fontFamily = NunitoFontFamily,
                                                fontWeight = FontWeight.Bold,
                                                fontSize = 11.sp
                                            )
                                        }
                                    }
                                }
                                GamePillButton(
                                    text = "NEXT QUESTION",
                                    icon = Icons.Rounded.NavigateNext,
                                    containerColor = MeadowEmerald,
                                    shadowColor = MeadowEmeraldDark,
                                    height = 48.dp,
                                    onClick = onNextQuestion,
                                    modifier = Modifier.fillMaxWidth(),
                                    testTag = "quiz_next_button"
                                )
                            }
                        } else {
                            GamePillButton(
                                text = "SKIP",
                                containerColor = SunlitAmber,
                                shadowColor = SunlitAmberDark,
                                contentColor = Color(0xFF4A2E00),
                                height = 46.dp,
                                onClick = onNextQuestion,
                                modifier = Modifier.fillMaxWidth(),
                                testTag = "quiz_skip_button"
                            )
                        }
                    }
                }
            }
        }

        FloatingGameToast(
            message = state.toastMessage,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 8.dp)
        )
    }
}

@Composable
private fun QuizOptionButton(
    letter: String,
    text: String,
    index: Int,
    question: QuizQuestion,
    feedback: QuizFeedback?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val isCorrectOpt = index == question.correctIndex
    val isSelected = feedback?.selectedIndex == index

    val bgColor = when {
        feedback == null -> Color(0xFF213659)
        isCorrectOpt -> MeadowEmerald
        isSelected && !feedback.isCorrect -> CoralPop
        else -> Color(0xAA1D2C47)
    }
    val borderColor = when {
        feedback == null -> Color.White.copy(alpha = 0.25f)
        isCorrectOpt -> Color.White
        isSelected && !feedback.isCorrect -> Color(0xFFFFC1B6)
        else -> Color.White.copy(alpha = 0.12f)
    }

    Surface(
        shape = RoundedCornerShape(16.dp),
        color = bgColor,
        shadowElevation = if (feedback == null) 3.dp else 0.dp,
        modifier = modifier
            .height(52.dp)
            .border(1.5.dp, borderColor, RoundedCornerShape(16.dp))
            .clickable(enabled = feedback == null, onClick = onClick)
            .testTag("quiz_option_$index")
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(28.dp)
                    .clip(CircleShape)
                    .background(Color.White.copy(alpha = 0.20f)),
                contentAlignment = Alignment.Center
            ) {
                if (feedback != null && isCorrectOpt) {
                    Icon(Icons.Rounded.CheckCircle, contentDescription = "Correct", tint = Color.White, modifier = Modifier.size(18.dp))
                } else if (feedback != null && isSelected && !feedback.isCorrect) {
                    Icon(Icons.Rounded.Close, contentDescription = "Wrong", tint = Color.White, modifier = Modifier.size(18.dp))
                } else {
                    Text(
                        text = letter,
                        color = Color.White,
                        fontFamily = FredokaFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            Text(
                text = text,
                color = Color.White,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun QuizMiniStat(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = Color(0xFF1A2E4C),
        modifier = modifier.border(1.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(12.dp))
    ) {
        Column(
            modifier = Modifier.padding(vertical = 6.dp, horizontal = 4.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = value,
                color = accent,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp
            )
            Text(
                text = label,
                color = Color.White.copy(alpha = 0.72f),
                fontFamily = NunitoFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 10.sp,
                maxLines = 1
            )
        }
    }
}
