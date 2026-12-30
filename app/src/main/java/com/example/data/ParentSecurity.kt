package com.example.data

import com.example.model.ParentSettings
import java.security.MessageDigest

/**
 * Security & parental control helpers:
 * - SHA-256 hashing for the 4-digit Parent Lock PIN (backward compatible with legacy plaintext PINs).
 * - Daily playtime limit evaluation.
 */
object ParentSecurity {
    private const val HASH_PREFIX = "sha256:"
    private const val APP_SALT = "vsmart_world_parent_pin_v1"

    fun isHashed(storedPin: String): Boolean = storedPin.startsWith(HASH_PREFIX)

    fun hashPin(rawPin: String): String {
        val trimmed = rawPin.trim()
        if (trimmed.isEmpty()) return ""
        if (isHashed(trimmed)) return trimmed
        val digest = MessageDigest.getInstance("SHA-256")
            .digest("$APP_SALT:$trimmed".toByteArray(Charsets.UTF_8))
        val hex = digest.joinToString("") { "%02x".format(it) }
        return "$HASH_PREFIX$hex"
    }

    fun verifyPin(inputPin: String, storedPin: String): Boolean {
        if (storedPin.isEmpty()) return true
        val trimmedInput = inputPin.trim()
        if (trimmedInput.isEmpty()) return false
        return if (isHashed(storedPin)) {
            hashPin(trimmedInput) == storedPin
        } else {
            trimmedInput == storedPin
        }
    }

    fun isPlaytimeLimitReached(settings: ParentSettings): Boolean {
        val limit = settings.dailyLimitMinutes.coerceAtLeast(15)
        return settings.minutesPlayedToday >= limit
    }
}
