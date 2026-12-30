package com.example.data

import android.content.Context
import com.example.model.ActiveMission
import com.example.model.DynamicMissionType
import com.example.model.GameMode
import com.example.model.GameSettings
import com.example.model.GraphicsQuality
import com.example.model.VehicleMode

data class SavedPlayerState(
    val x: Float,
    val y: Float,
    val z: Float,
    val yaw: Float,
    val pitch: Float,
    val isFirstPerson: Boolean,
    val gameMode: GameMode,
    val vehicleMode: VehicleMode,
)

data class SavedMissionState(
    val mission: ActiveMission,
    val missionsCompleted: Int,
)

/**
 * Lightweight SharedPreferences store so exact player position, camera view,
 * active mode, and unlimited mission progress resume seamlessly with zero DB migration risk.
 */
class GameSaveStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveLastWorldId(worldId: String) {
        prefs.edit().putString(KEY_LAST_WORLD_ID, worldId).apply()
    }

    fun loadLastWorldId(): String? = prefs.getString(KEY_LAST_WORLD_ID, null)

    fun savePlayerState(
        worldId: String,
        x: Float,
        y: Float,
        z: Float,
        yaw: Float,
        pitch: Float,
        isFirstPerson: Boolean,
        gameMode: GameMode,
        vehicleMode: VehicleMode,
    ) {
        if (!x.isFinite() || !y.isFinite() || !z.isFinite()) return
        val p = "p_${worldId}_"
        prefs.edit()
            .putBoolean("${p}has", true)
            .putFloat("${p}x", x)
            .putFloat("${p}y", y)
            .putFloat("${p}z", z)
            .putFloat("${p}yaw", if (yaw.isFinite()) yaw else 0f)
            .putFloat("${p}pitch", if (pitch.isFinite()) pitch else 0.28f)
            .putBoolean("${p}fp", isFirstPerson)
            .putString("${p}mode", gameMode.name)
            .putString("${p}veh", vehicleMode.name)
            .putString(KEY_LAST_WORLD_ID, worldId)
            .apply()
    }

    fun loadPlayerState(worldId: String): SavedPlayerState? {
        val p = "p_${worldId}_"
        if (!prefs.getBoolean("${p}has", false)) return null
        val modeName = prefs.getString("${p}mode", GameMode.PLAY.name)
        val vehName = prefs.getString("${p}veh", VehicleMode.NONE.name)
        val mode = runCatching { GameMode.valueOf(modeName ?: "") }.getOrDefault(GameMode.PLAY)
        val veh = runCatching { VehicleMode.valueOf(vehName ?: "") }.getOrDefault(VehicleMode.NONE)
        return SavedPlayerState(
            x = prefs.getFloat("${p}x", 0f),
            y = prefs.getFloat("${p}y", 10f),
            z = prefs.getFloat("${p}z", 0f),
            yaw = prefs.getFloat("${p}yaw", 0f),
            pitch = prefs.getFloat("${p}pitch", 0.28f),
            isFirstPerson = prefs.getBoolean("${p}fp", false),
            gameMode = mode,
            vehicleMode = veh,
        )
    }

    fun saveMissionState(worldId: String, mission: ActiveMission, missionsCompleted: Int) {
        val m = "m_${worldId}_"
        prefs.edit()
            .putBoolean("${m}has", true)
            .putInt("${m}completed", missionsCompleted)
            .putInt("${m}num", mission.number)
            .putString("${m}type", mission.type.name)
            .putString("${m}title", mission.title)
            .putString("${m}sub", mission.subtitle)
            .putInt("${m}prog", mission.progress)
            .putInt("${m}goal", mission.goal)
            .putInt("${m}coins", mission.rewardCoins)
            .putInt("${m}xp", mission.rewardXp)
            .putFloat("${m}tx", mission.targetX)
            .putFloat("${m}tz", mission.targetZ)
            .putBoolean("${m}gps", mission.hasGpsTarget)
            .apply()
    }

    fun loadMissionState(worldId: String): SavedMissionState? {
        val m = "m_${worldId}_"
        if (!prefs.getBoolean("${m}has", false)) return null
        val typeName = prefs.getString("${m}type", DynamicMissionType.GO_TO_BEACON.name)
        val type = runCatching { DynamicMissionType.valueOf(typeName ?: "") }
            .getOrDefault(DynamicMissionType.GO_TO_BEACON)
        val mission = ActiveMission(
            number = prefs.getInt("${m}num", 1).coerceAtLeast(1),
            type = type,
            title = prefs.getString("${m}title", "Reach Sky Signal") ?: "Reach Sky Signal",
            subtitle = prefs.getString("${m}sub", "Follow the GPS beam") ?: "Follow the GPS beam",
            progress = prefs.getInt("${m}prog", 0).coerceAtLeast(0),
            goal = prefs.getInt("${m}goal", 1).coerceAtLeast(1),
            rewardCoins = prefs.getInt("${m}coins", 80).coerceAtLeast(20),
            rewardXp = prefs.getInt("${m}xp", 60).coerceAtLeast(20),
            targetX = prefs.getFloat("${m}tx", 0f),
            targetZ = prefs.getFloat("${m}tz", 0f),
            hasGpsTarget = prefs.getBoolean("${m}gps", false),
        )
        return SavedMissionState(
            mission = mission,
            missionsCompleted = prefs.getInt("${m}completed", 0).coerceAtLeast(0),
        )
    }

    fun loadTotalMissionsCompleted(worldId: String): Int =
        prefs.getInt("m_${worldId}_completed", 0).coerceAtLeast(0)

    fun saveGameSettings(settings: GameSettings) {
        prefs.edit()
            .putString(KEY_SETTINGS_QUALITY, settings.quality.name)
            .putFloat(KEY_SETTINGS_SENSITIVITY, settings.cameraSensitivity)
            .putBoolean(KEY_SETTINGS_INVERT_Y, settings.invertY)
            .putBoolean(KEY_SETTINGS_LEFT_HANDED, settings.leftHandedControls)
            .putBoolean(KEY_SETTINGS_AUTO_DAY_NIGHT, settings.autoDayNight)
            .putBoolean(KEY_SETTINGS_HAPTICS, settings.hapticsEnabled)
            .putBoolean(KEY_SETTINGS_SFX, settings.soundEffects)
            .putBoolean(KEY_SETTINGS_MUSIC_ENABLED, settings.musicEnabled)
            .putFloat(KEY_SETTINGS_MUSIC_VOLUME, settings.musicVolume)
            .putBoolean(KEY_SETTINGS_DARK_UI, settings.darkUiMode)
            .apply()
    }

    fun loadGameSettings(): GameSettings {
        val defaults = GameSettings()
        val qualityName = prefs.getString(KEY_SETTINGS_QUALITY, defaults.quality.name)
        val quality = runCatching { GraphicsQuality.valueOf(qualityName ?: "") }.getOrDefault(defaults.quality)
        return GameSettings(
            quality = quality,
            cameraSensitivity = prefs.getFloat(KEY_SETTINGS_SENSITIVITY, defaults.cameraSensitivity).coerceIn(0.3f, 2.5f),
            invertY = prefs.getBoolean(KEY_SETTINGS_INVERT_Y, defaults.invertY),
            leftHandedControls = prefs.getBoolean(KEY_SETTINGS_LEFT_HANDED, defaults.leftHandedControls),
            autoDayNight = prefs.getBoolean(KEY_SETTINGS_AUTO_DAY_NIGHT, defaults.autoDayNight),
            hapticsEnabled = prefs.getBoolean(KEY_SETTINGS_HAPTICS, defaults.hapticsEnabled),
            soundEffects = prefs.getBoolean(KEY_SETTINGS_SFX, defaults.soundEffects),
            musicEnabled = prefs.getBoolean(KEY_SETTINGS_MUSIC_ENABLED, defaults.musicEnabled),
            musicVolume = prefs.getFloat(KEY_SETTINGS_MUSIC_VOLUME, defaults.musicVolume).coerceIn(0f, 1f),
            darkUiMode = prefs.getBoolean(KEY_SETTINGS_DARK_UI, defaults.darkUiMode),
        )
    }

    fun loadPlaytimeEpochDay(): Long = prefs.getLong(KEY_PLAYTIME_EPOCH_DAY, -1L)

    fun savePlaytimeEpochDay(epochDay: Long) {
        prefs.edit().putLong(KEY_PLAYTIME_EPOCH_DAY, epochDay).apply()
    }

    fun loadPlaytimeSecondsAccum(): Int = prefs.getInt(KEY_PLAYTIME_SECONDS_ACCUM, 0).coerceIn(0, 59)

    fun savePlaytimeSecondsAccum(seconds: Int) {
        prefs.edit().putInt(KEY_PLAYTIME_SECONDS_ACCUM, seconds.coerceIn(0, 59)).apply()
    }

    companion object {
        private const val PREFS_NAME = "vsmart_exact_save"
        private const val KEY_LAST_WORLD_ID = "last_world_id"
        private const val KEY_SETTINGS_QUALITY = "cfg_quality"
        private const val KEY_SETTINGS_SENSITIVITY = "cfg_sensitivity"
        private const val KEY_SETTINGS_INVERT_Y = "cfg_invert_y"
        private const val KEY_SETTINGS_LEFT_HANDED = "cfg_left_handed"
        private const val KEY_SETTINGS_AUTO_DAY_NIGHT = "cfg_auto_day_night"
        private const val KEY_SETTINGS_HAPTICS = "cfg_haptics"
        private const val KEY_SETTINGS_SFX = "cfg_sfx"
        private const val KEY_SETTINGS_MUSIC_ENABLED = "cfg_music_enabled"
        private const val KEY_SETTINGS_MUSIC_VOLUME = "cfg_music_volume"
        private const val KEY_SETTINGS_DARK_UI = "cfg_dark_ui"
        private const val KEY_PLAYTIME_EPOCH_DAY = "playtime_epoch_day"
        private const val KEY_PLAYTIME_SECONDS_ACCUM = "playtime_sec_accum"
    }
}
