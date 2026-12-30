package com.example.model

data class QuizEvaluationResult(
    val updatedStats: QuizStats,
    val feedback: QuizFeedback,
    val isThreeStreakBonus: Boolean,
    val leveledUp: Boolean
)

/**
 * Pure, testable evaluator for Brain & Game Skill Quiz answers.
 */
object QuizEvaluator {
    fun evaluate(
        oldStats: QuizStats,
        question: QuizQuestion,
        selectedIndex: Int,
        speedBonus: Boolean
    ): QuizEvaluationResult {
        val isCorrect = selectedIndex == question.correctIndex
        val newStreak = if (isCorrect) oldStats.currentStreak + 1 else 0
        val newBest = maxOf(oldStats.bestStreak, newStreak)
        val bonusCoins = if (isCorrect && speedBonus) 10 else 0
        val coinsEarned = if (isCorrect) question.rewardCoins + bonusCoins else 0
        val xpEarned = if (isCorrect) question.xpReward + (if (speedBonus) 5 else 0) else 0
        val newXp = oldStats.brainXp + xpEarned
        val newLevel = (newXp / QuizStats.XP_PER_LEVEL) + 1
        val leveledUp = newLevel > oldStats.level
        val isThreeStreakBonus = isCorrect && newStreak > 0 && newStreak % 3 == 0

        val bonusNote = when {
            isThreeStreakBonus -> "3-Streak Bonus! +2 Golden Stars spawned, +8 Energy & Juice!"
            leveledUp -> "Brain Level Up! Now Level $newLevel!"
            isCorrect && speedBonus -> "Fast Answer Bonus: +10 Coins & +5 XP!"
            else -> null
        }

        val updatedStats = QuizStats(
            totalCorrect = oldStats.totalCorrect + (if (isCorrect) 1 else 0),
            totalAnswered = oldStats.totalAnswered + 1,
            currentStreak = newStreak,
            bestStreak = newBest,
            brainXp = newXp,
            level = newLevel
        )

        val feedback = QuizFeedback(
            selectedIndex = selectedIndex,
            isCorrect = isCorrect,
            coinsEarned = coinsEarned,
            xpEarned = xpEarned,
            bonusNote = bonusNote
        )

        return QuizEvaluationResult(
            updatedStats = updatedStats,
            feedback = feedback,
            isThreeStreakBonus = isThreeStreakBonus,
            leveledUp = leveledUp
        )
    }
}
