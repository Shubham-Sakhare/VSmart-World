package com.example

import com.example.data.ParentSecurity
import com.example.model.ParentSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ParentSecurityTest {

    @Test
    fun `hashPin produces deterministic sha256 prefix and never stores plaintext`() {
        val h1 = ParentSecurity.hashPin("1234")
        val h2 = ParentSecurity.hashPin("1234")
        assertEquals(h1, h2)
        assertTrue(ParentSecurity.isHashed(h1))
        assertNotEquals("1234", h1)
    }

    @Test
    fun `hashPin is idempotent on already hashed pins and blank stays empty`() {
        val hashed = ParentSecurity.hashPin("9876")
        assertEquals(hashed, ParentSecurity.hashPin(hashed))
        assertEquals("", ParentSecurity.hashPin("   "))
    }

    @Test
    fun `verifyPin validates hashed and legacy plaintext pins`() {
        val hashed = ParentSecurity.hashPin("4321")
        assertTrue(ParentSecurity.verifyPin("4321", hashed))
        assertFalse(ParentSecurity.verifyPin("0000", hashed))

        // Legacy plaintext compatibility
        assertTrue(ParentSecurity.verifyPin("5555", "5555"))
        assertFalse(ParentSecurity.verifyPin("1111", "5555"))

        // Empty stored PIN means unlocked
        assertTrue(ParentSecurity.verifyPin("", ""))
    }

    @Test
    fun `isPlaytimeLimitReached enforces dailyLimitMinutes`() {
        assertFalse(ParentSecurity.isPlaytimeLimitReached(ParentSettings(dailyLimitMinutes = 30, minutesPlayedToday = 29)))
        assertTrue(ParentSecurity.isPlaytimeLimitReached(ParentSettings(dailyLimitMinutes = 30, minutesPlayedToday = 30)))
        assertTrue(ParentSecurity.isPlaytimeLimitReached(ParentSettings(dailyLimitMinutes = 30, minutesPlayedToday = 45)))
    }
}
