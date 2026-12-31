package com.example

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import com.example.data.VsmartDatabase
import com.example.data.VsmartRepository
import com.example.model.ModerationStatus
import com.example.model.WorldSummary
import com.example.model.WorldTheme
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.test.runTest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class VsmartRepositoryTest {

    private lateinit var db: VsmartDatabase
    private lateinit var repo: VsmartRepository

    @Before
    fun setup() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        db = Room.inMemoryDatabaseBuilder(context, VsmartDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        repo = VsmartRepository(db.vsmartDao())
    }

    @After
    fun tearDown() {
        db.close()
    }

    @Test
    fun `worlds flow includes core universes and newly created custom worlds`() = runTest {
        repo.ensureSeeded()
        val initial = repo.worlds.first()
        assertEquals(2, initial.size)
        assertEquals(VsmartRepository.NORMAL_UNIVERSE_ID, initial[0].id)
        assertEquals(VsmartRepository.QUIZ_UNIVERSE_ID, initial[1].id)

        val custom = WorldSummary(
            id = "custom_test_1",
            name = "My Sky Island",
            theme = WorldTheme.DREAM_CITY,
            creatorName = "SkyBuilder",
            isCustom = true,
            moderationStatus = ModerationStatus.PRIVATE,
            starsCollected = 0,
            totalStars = 5,
            blocksEdited = 0,
            lastPlayedAt = System.currentTimeMillis(),
            seed = 777
        )
        repo.saveWorld(custom)

        val updated = repo.worlds.first()
        assertEquals(3, updated.size)
        assertTrue(updated.any { it.id == "custom_test_1" && it.name == "My Sky Island" })
    }

    @Test
    fun `incrementMission and claimMission award coins once`() = runTest {
        repo.ensureSeeded()
        repo.incrementMission("m_save_1", 1)
        val reward = repo.claimMission("m_save_1")
        assertTrue(reward > 0)
        assertEquals(0, repo.claimMission("m_save_1"))
    }
}
