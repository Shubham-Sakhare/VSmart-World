package com.example

import com.example.model.QuizBank
import com.example.model.QuizCategory
import com.example.model.QuizDifficulty
import com.example.model.QuizEvaluator
import com.example.model.QuizQuestion
import com.example.model.QuizStats
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class QuizEvaluatorTest {

    private val sampleQuestion = QuizQuestion(
        id = "q_test_1",
        category = QuizCategory.MATH,
        difficulty = QuizDifficulty.EASY,
        prompt = "2 + 3 = ?",
        options = listOf("4", "5", "6", "7"),
        correctIndex = 1,
        hint = "Count up from 2"
    )

    @Test
    fun `correct answer with speed bonus awards extra coins and xp`() {
        val result = QuizEvaluator.evaluate(
            oldStats = QuizStats(),
            question = sampleQuestion,
            selectedIndex = 1,
            speedBonus = true
        )
        assertTrue(result.feedback.isCorrect)
        assertEquals(QuizDifficulty.EASY.coinReward + 10, result.feedback.coinsEarned)
        assertEquals(QuizDifficulty.EASY.xpReward + 5, result.feedback.xpEarned)
        assertEquals(1, result.updatedStats.currentStreak)
        assertEquals(1, result.updatedStats.totalCorrect)
        assertEquals(1, result.updatedStats.totalAnswered)
    }

    @Test
    fun `wrong answer resets streak and awards zero coins`() {
        val prev = QuizStats(totalCorrect = 4, totalAnswered = 4, currentStreak = 4, bestStreak = 4, brainXp = 80, level = 1)
        val result = QuizEvaluator.evaluate(
            oldStats = prev,
            question = sampleQuestion,
            selectedIndex = 0,
            speedBonus = true
        )
        assertFalse(result.feedback.isCorrect)
        assertEquals(0, result.feedback.coinsEarned)
        assertEquals(0, result.feedback.xpEarned)
        assertEquals(0, result.updatedStats.currentStreak)
        assertEquals(4, result.updatedStats.bestStreak)
        assertEquals(5, result.updatedStats.totalAnswered)
    }

    @Test
    fun `three streak triggers streak bonus flag`() {
        val prev = QuizStats(totalCorrect = 2, totalAnswered = 2, currentStreak = 2, bestStreak = 2, brainXp = 30, level = 1)
        val result = QuizEvaluator.evaluate(
            oldStats = prev,
            question = sampleQuestion,
            selectedIndex = 1,
            speedBonus = false
        )
        assertTrue(result.isThreeStreakBonus)
        assertEquals(3, result.updatedStats.currentStreak)
    }

    @Test
    fun `crossing xp threshold triggers level up`() {
        val prev = QuizStats(brainXp = QuizStats.XP_PER_LEVEL - 5, level = 1)
        val result = QuizEvaluator.evaluate(
            oldStats = prev,
            question = sampleQuestion,
            selectedIndex = 1,
            speedBonus = false
        )
        assertTrue(result.leveledUp)
        assertEquals(2, result.updatedStats.level)
    }

    @Test
    fun `quiz bank avoids immediate repeat and scales difficulty`() {
        val q1 = QuizBank.nextQuestion(QuizCategory.MIXED, QuizDifficulty.EASY)
        val q2 = QuizBank.nextQuestion(QuizCategory.MIXED, QuizDifficulty.EASY, excludeId = q1.id)
        assertNotEquals(q1.id, q2.id)
        assertEquals(QuizDifficulty.GENIUS, QuizBank.pickDifficultyForLevel(level = 4, streak = 0))
        assertEquals(QuizDifficulty.MEDIUM, QuizBank.pickDifficultyForLevel(level = 1, streak = 2))
    }
}
