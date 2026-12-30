package com.example.engine

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import com.example.model.WorldTheme
import kotlinx.coroutines.cancel
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * Zero-cost procedural audio engine for Vsmart World:
 * - Warm, looping ambient background music (kalimba/marimba melody + soft pad chords)
 * - Crisp game SFX for mining, chopping, smelting, crafting, blasters, drones, jumps & stars
 * - Optional haptic ticks
 */
class SoundManager(context: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val sampleRate = 22050
    private val vibrator: Vibrator? = try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            context.getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    } catch (_: Exception) {
        null
    }

    @Volatile var soundEnabled: Boolean = true
    @Volatile var hapticsEnabled: Boolean = true
    @Volatile var musicEnabled: Boolean = true
        set(value) {
            field = value
            if (value) startMusic() else stopMusic()
        }
    @Volatile var musicVolume: Float = 0.45f

    private var musicJob: Job? = null
    @Volatile private var musicPausedForLifecycle: Boolean = false
    @Volatile private var released: Boolean = false
    @Volatile private var currentMusicKey: String = "HOME"
    private val activeSfxTracks = AtomicInteger(0)
    private val maxConcurrentSfx = 6

    fun setMusicTheme(theme: WorldTheme, isNight: Boolean) {
        currentMusicKey = when {
            isNight -> "NIGHT"
            theme == WorldTheme.DREAM_CITY -> "CITY"
            theme == WorldTheme.FANTASY -> "FANTASY"
            theme == WorldTheme.RACING -> "RACING"
            theme == WorldTheme.ADVENTURE -> "ADVENTURE"
            else -> "HOME"
        }
    }

    @Synchronized
    fun startMusic() {
        if (released || !musicEnabled || musicPausedForLifecycle) return
        if (musicJob?.isActive == true) return
        musicJob = scope.launch {
            val homeChords = listOf(
                doubleArrayOf(261.63, 329.63, 392.00),
                doubleArrayOf(196.00, 246.94, 293.66),
                doubleArrayOf(220.00, 261.63, 329.63),
                doubleArrayOf(174.61, 220.00, 261.63)
            )
            val homeMelody = doubleArrayOf(
                523.25, 0.0, 659.25, 587.33, 523.25, 0.0, 392.00, 440.00,
                493.88, 0.0, 587.33, 523.25, 493.88, 0.0, 392.00, 0.0,
                523.25, 493.88, 440.00, 0.0, 523.25, 659.25, 587.33, 0.0,
                440.00, 523.25, 659.25, 587.33, 523.25, 0.0, 392.00, 0.0
            )
            val cityChords = listOf(
                doubleArrayOf(293.66, 369.99, 440.00),
                doubleArrayOf(246.94, 293.66, 369.99),
                doubleArrayOf(196.00, 246.94, 293.66),
                doubleArrayOf(220.00, 277.18, 329.63)
            )
            val cityMelody = doubleArrayOf(
                587.33, 587.33, 0.0, 739.99, 659.25, 587.33, 493.88, 0.0,
                587.33, 0.0, 659.25, 739.99, 880.00, 0.0, 739.99, 659.25,
                587.33, 493.88, 587.33, 0.0, 659.25, 739.99, 587.33, 0.0,
                493.88, 587.33, 659.25, 0.0, 739.99, 659.25, 587.33, 0.0
            )
            val fantasyChords = listOf(
                doubleArrayOf(220.00, 261.63, 329.63),
                doubleArrayOf(174.61, 220.00, 261.63),
                doubleArrayOf(261.63, 329.63, 392.00),
                doubleArrayOf(196.00, 246.94, 329.63)
            )
            val fantasyMelody = doubleArrayOf(
                659.25, 0.0, 783.99, 880.00, 783.99, 0.0, 659.25, 523.25,
                587.33, 0.0, 659.25, 523.25, 440.00, 0.0, 0.0, 0.0,
                523.25, 659.25, 783.99, 0.0, 1046.5, 987.77, 783.99, 0.0,
                659.25, 0.0, 587.33, 523.25, 493.88, 0.0, 392.00, 0.0
            )
            val racingMelody = doubleArrayOf(
                523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.00, 739.99,
                659.25, 783.99, 1046.5, 783.99, 587.33, 659.25, 783.99, 0.0,
                523.25, 659.25, 783.99, 1046.5, 880.00, 783.99, 659.25, 587.33,
                523.25, 587.33, 659.25, 783.99, 1046.5, 0.0, 783.99, 0.0
            )
            val nightMelody = doubleArrayOf(
                392.00, 0.0, 0.0, 493.88, 523.25, 0.0, 0.0, 392.00,
                329.63, 0.0, 0.0, 392.00, 440.00, 0.0, 0.0, 0.0,
                392.00, 0.0, 0.0, 523.25, 493.88, 0.0, 440.00, 0.0,
                329.63, 0.0, 392.00, 0.0, 261.63, 0.0, 0.0, 0.0
            )

            var track: AudioTrack? = null
            val maxStepSamples = (0.55 * sampleRate).toInt()
            try {
                val minBuf = AudioTrack.getMinBufferSize(
                    sampleRate,
                    AudioFormat.CHANNEL_OUT_MONO,
                    AudioFormat.ENCODING_PCM_16BIT
                ).coerceAtLeast(maxStepSamples * 2)
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .setBufferSizeInBytes(minBuf * 2)
                    .build()
                track.play()

                var step = 0
                var padPhase0 = 0.0
                var padPhase1 = 0.0
                var padPhase2 = 0.0
                while (isActive && musicEnabled && !musicPausedForLifecycle) {
                    val key = currentMusicKey
                    val (chords, melody, stepSec) = when (key) {
                        "CITY" -> Triple(cityChords, cityMelody, 0.34)
                        "FANTASY" -> Triple(fantasyChords, fantasyMelody, 0.48)
                        "RACING" -> Triple(cityChords, racingMelody, 0.24)
                        "ADVENTURE" -> Triple(fantasyChords, cityMelody, 0.32)
                        "NIGHT" -> Triple(fantasyChords, nightMelody, 0.54)
                        else -> Triple(homeChords, homeMelody, 0.42)
                    }
                    val stepSamples = (stepSec * sampleRate).toInt()
                    val buf = ShortArray(stepSamples)
                    val chord = chords[(step / 8) % chords.size]
                    val melFreq = melody[step % melody.size]
                    val bassFreq = chord[0] * 0.5
                    val vol = musicVolume.coerceIn(0f, 1f) * 0.24
                    val stepInBar = step % 8
                    val decay = if (key == "RACING") 9.5 else if (key == "NIGHT") 4.2 else 6.5

                    for (i in 0 until stepSamples) {
                        val t = i.toDouble() / sampleRate
                        padPhase0 += 2.0 * PI * chord[0] / sampleRate
                        padPhase1 += 2.0 * PI * chord[1] / sampleRate
                        padPhase2 += 2.0 * PI * chord[2] / sampleRate
                        val pad = (sin(padPhase0) + sin(padPhase1) * 0.7 + sin(padPhase2) * 0.55) * 0.16
                        val bassEnv = if (stepInBar == 0 || stepInBar == 4) exp(-t * 3.8) else exp(-(t + stepSec) * 2.5)
                        val bass = sin(2.0 * PI * bassFreq * t) * bassEnv * 0.26
                        val mel = if (melFreq > 0.0) {
                            val env = exp(-t * decay) * (1.0 - exp(-t * 140.0))
                            (sin(2.0 * PI * melFreq * t) + 0.22 * sin(4.0 * PI * melFreq * t)) * env * 0.52
                        } else 0.0
                        val sample = (pad + bass + mel) * vol * Short.MAX_VALUE
                        buf[i] = sample.toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
                    }
                    track.write(buf, 0, buf.size)
                    step++
                }
            } catch (_: Exception) {
            } finally {
                try {
                    track?.stop()
                    track?.release()
                } catch (_: Exception) {
                }
            }
        }
    }

    @Synchronized
    fun stopMusic() {
        musicJob?.cancel()
        musicJob = null
    }

    fun onAppPause() {
        musicPausedForLifecycle = true
        stopMusic()
    }

    fun onAppResume() {
        if (released) return
        musicPausedForLifecycle = false
        if (musicEnabled) startMusic()
    }

    fun release() {
        released = true
        musicPausedForLifecycle = true
        stopMusic()
        scope.cancel()
    }

    fun playPlaceBlock() {
        hapticTick(16)
        playToneSequence(listOf(340.0 to 0.045, 520.0 to 0.055), volume = 0.34)
    }

    fun playBreakBlock() {
        hapticTick(22)
        playNoiseBurst(durationSec = 0.085, volume = 0.28)
    }

    fun playMineStone() {
        hapticTick(24)
        playToneSequence(listOf(190.0 to 0.035, 130.0 to 0.045), volume = 0.32)
        playNoiseBurst(durationSec = 0.06, volume = 0.18)
    }

    fun playChopWood() {
        hapticTick(20)
        playToneSequence(listOf(280.0 to 0.03, 185.0 to 0.05), volume = 0.30)
    }

    fun playOreFound() {
        hapticTick(30)
        playToneSequence(listOf(659.25 to 0.055, 880.0 to 0.055, 1174.66 to 0.11), volume = 0.38)
    }

    fun playCraftSuccess() {
        hapticTick(36)
        playToneSequence(listOf(440.0 to 0.05, 554.37 to 0.05, 659.25 to 0.06, 880.0 to 0.13), volume = 0.40)
    }

    fun playSmelt() {
        hapticTick(26)
        playSweep(startHz = 260.0, endHz = 620.0, durationSec = 0.14, volume = 0.30)
    }

    fun playEquipTool() {
        hapticTick(14)
        playToneSequence(listOf(392.0 to 0.04, 587.33 to 0.06), volume = 0.28)
    }

    fun playBlasterFire(highPower: Boolean = false) {
        hapticTick(if (highPower) 38 else 26)
        playSweep(
            startHz = if (highPower) 980.0 else 1180.0,
            endHz = if (highPower) 140.0 else 240.0,
            durationSec = if (highPower) 0.19 else 0.13,
            volume = 0.38
        )
    }

    fun playTargetPop() {
        hapticTick(45)
        playToneSequence(listOf(523.25 to 0.05, 783.99 to 0.05, 1046.5 to 0.06, 1318.5 to 0.14), volume = 0.42)
    }

    fun playStampBuild() {
        hapticTick(40)
        playToneSequence(listOf(392.0 to 0.06, 494.0 to 0.06, 587.0 to 0.09), volume = 0.35)
    }

    fun playJump() {
        playSweep(startHz = 220.0, endHz = 480.0, durationSec = 0.11, volume = 0.24)
    }

    fun playBounce() {
        hapticTick(28)
        playSweep(startHz = 190.0, endHz = 720.0, durationSec = 0.18, volume = 0.32)
    }

    fun playStarCollect() {
        hapticTick(35)
        playToneSequence(listOf(587.3 to 0.065, 784.0 to 0.065, 1046.5 to 0.14), volume = 0.42)
    }

    fun playCheckpoint() {
        hapticTick(30)
        playToneSequence(listOf(523.3 to 0.07, 659.3 to 0.07, 784.0 to 0.12), volume = 0.38)
    }

    fun playLapComplete() {
        hapticTick(50)
        playToneSequence(listOf(523.3 to 0.08, 659.3 to 0.08, 784.0 to 0.08, 1046.5 to 0.22), volume = 0.42)
    }

    fun playSave() {
        hapticTick(22)
        playToneSequence(listOf(440.0 to 0.06, 659.3 to 0.11), volume = 0.30)
    }

    fun playHarvest() {
        hapticTick(20)
        playSweep(startHz = 360.0, endHz = 690.0, durationSec = 0.09, volume = 0.28)
    }

    fun playEmote() {
        playToneSequence(listOf(494.0 to 0.05, 659.3 to 0.08), volume = 0.26)
    }

    fun playError() {
        playToneSequence(listOf(240.0 to 0.08, 180.0 to 0.12), volume = 0.24)
    }

    fun playFootstep() {
        playNoiseBurst(durationSec = 0.032, volume = 0.09)
    }

    fun playSplash() {
        playNoiseBurst(durationSec = 0.09, volume = 0.18)
    }

    fun playThunder() {
        hapticTick(45)
        playNoiseBurst(durationSec = 0.42, volume = 0.24)
    }

    fun playHeal() {
        hapticTick(25)
        playToneSequence(listOf(523.25 to 0.06, 659.25 to 0.06, 783.99 to 0.07, 1046.5 to 0.12), volume = 0.34)
    }

    fun playShieldHit() {
        hapticTick(28)
        playSweep(startHz = 520.0, endHz = 180.0, durationSec = 0.14, volume = 0.30)
    }

    fun playChestOpen() {
        hapticTick(35)
        playToneSequence(listOf(440.0 to 0.05, 587.33 to 0.06, 880.0 to 0.14), volume = 0.40)
    }

    fun playBedRest() {
        hapticTick(24)
        playToneSequence(listOf(392.0 to 0.08, 523.25 to 0.08, 659.25 to 0.16), volume = 0.32)
    }

    fun playBotPop() {
        hapticTick(42)
        playToneSequence(listOf(493.88 to 0.04, 659.25 to 0.05, 987.77 to 0.12), volume = 0.40)
    }

    fun playVehicleToggle() {
        hapticTick(22)
        playSweep(startHz = 180.0, endHz = 440.0, durationSec = 0.15, volume = 0.30)
    }

    private fun hapticTick(durationMs: Long) {
        if (!hapticsEnabled) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator?.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator?.vibrate(durationMs)
            }
        } catch (_: Exception) {
        }
    }

    private fun playToneSequence(notes: List<Pair<Double, Double>>, volume: Double) {
        if (released || !soundEnabled || musicPausedForLifecycle) return
        if (activeSfxTracks.get() >= maxConcurrentSfx) return
        scope.launch {
            val totalSamples = notes.sumOf { (it.second * sampleRate).toInt() }
            if (totalSamples <= 0) return@launch
            val pcm = ShortArray(totalSamples)
            var cursor = 0
            for ((freq, dur) in notes) {
                val count = (dur * sampleRate).toInt()
                for (i in 0 until count) {
                    val t = i.toDouble() / sampleRate
                    val env = exp(-t * 14.0).coerceIn(0.0, 1.0)
                    val s = sin(2.0 * PI * freq * t)
                    pcm[cursor++] = (s * env * volume * Short.MAX_VALUE).toInt()
                        .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
                }
            }
            writePcm(pcm)
        }
    }

    private fun playSweep(startHz: Double, endHz: Double, durationSec: Double, volume: Double) {
        if (released || !soundEnabled || musicPausedForLifecycle) return
        if (activeSfxTracks.get() >= maxConcurrentSfx) return
        scope.launch {
            val count = (durationSec * sampleRate).toInt()
            if (count <= 0) return@launch
            val pcm = ShortArray(count)
            var phase = 0.0
            for (i in 0 until count) {
                val u = i.toDouble() / count
                val freq = startHz + (endHz - startHz) * u
                phase += 2.0 * PI * freq / sampleRate
                val env = (1.0 - u) * (1.0 - u * 0.25)
                pcm[i] = (sin(phase) * env * volume * Short.MAX_VALUE).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
            }
            writePcm(pcm)
        }
    }

    private fun playNoiseBurst(durationSec: Double, volume: Double) {
        if (released || !soundEnabled || musicPausedForLifecycle) return
        if (activeSfxTracks.get() >= maxConcurrentSfx) return
        scope.launch {
            val count = (durationSec * sampleRate).toInt()
            if (count <= 0) return@launch
            val pcm = ShortArray(count)
            var prev = 0.0
            for (i in 0 until count) {
                val u = i.toDouble() / count
                val raw = Random.nextDouble(-1.0, 1.0)
                prev = prev * 0.58 + raw * 0.42
                val env = (1.0 - u) * exp(-u * 3.5)
                pcm[i] = (prev * env * volume * Short.MAX_VALUE).toInt()
                    .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
            }
            writePcm(pcm)
        }
    }

    private fun writePcm(pcm: ShortArray) {
        if (released || musicPausedForLifecycle) return
        val current = activeSfxTracks.incrementAndGet()
        if (current > maxConcurrentSfx) {
            activeSfxTracks.decrementAndGet()
            return
        }
        var track: AudioTrack? = null
        try {
            track = AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(pcm.size * 2)
                .build()
            track.write(pcm, 0, pcm.size)
            track.play()
            Thread.sleep((pcm.size * 1000L / sampleRate) + 30L)
        } catch (_: Exception) {
        } finally {
            try {
                track?.stop()
                track?.release()
            } catch (_: Exception) {
            }
            activeSfxTracks.decrementAndGet()
        }
    }
}
