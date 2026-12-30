package com.example.model

enum class AppScreen {
    SPLASH,
    LOBBY,
    PLAY,
    WORLDS,
    AVATAR,
    PETS,
    MISSIONS,
    FRIENDS,
    INVENTORY,
    CRAFTING,
    QUIZ,
    PARENTS,
    SETTINGS
}

enum class GameMode {
    PLAY,
    BUILD
}

enum class TimeOfDay(val label: String, val sunAngle: Float) {
    MORNING("Morning", 0.35f),
    DAY("Sunny Day", 0.9f),
    SUNSET("Sunset", 2.15f),
    NIGHT("Starlight", 3.9f);

    fun next(): TimeOfDay = entries[(ordinal + 1) % entries.size]
}

enum class WeatherType(val label: String) {
    CLEAR("Clear"),
    RAIN("Rain Storm"),
    SNOW("Snowfall"),
    PETALS("Blossoms");

    fun next(): WeatherType = entries[(ordinal + 1) % entries.size]
}

enum class VehicleMode(val label: String) {
    NONE("Foot"),
    CAR("Kart"),
    BOAT("Boat"),
    DRAGON("Dragon")
}

enum class GraphicsQuality(val label: String, val fogEnd: Float, val drawClouds: Boolean) {
    LOW("Smooth (30 FPS)", 48f, false),
    MEDIUM("Balanced (HD)", 76f, true),
    HIGH("Ultra (60 FPS)", 108f, true)
}

enum class ModerationStatus(val label: String) {
    PRIVATE("Private Draft"),
    PENDING("In Review"),
    APPROVED("Approved")
}

data class WorldSummary(
    val id: String,
    val name: String,
    val theme: WorldTheme,
    val creatorName: String,
    val isCustom: Boolean,
    val moderationStatus: ModerationStatus,
    val starsCollected: Int,
    val totalStars: Int,
    val blocksEdited: Int,
    val lastPlayedAt: Long,
    val seed: Int,
    val editsDelta: String = ""
)

enum class BodyStyle(val label: String, val torsoWidth: Float, val torsoHeight: Float) {
    CLASSIC("Explorer", 0.56f, 0.68f),
    SPORTY("Sprinter", 0.48f, 0.72f),
    COZY("Builder", 0.62f, 0.62f)
}

enum class HairStyle(val label: String) {
    SPIKY("Spiky"),
    BOB("Curly Bob"),
    PONYTAIL("Ponytail"),
    FLAT("Neat Crop")
}

enum class HatStyle(val label: String, val cost: Int) {
    NONE("No Hat", 0),
    CAP("Sky Cap", 0),
    BEANIE("Cozy Beanie", 40),
    CROWN("Gold Crown", 120),
    WIZARD("Star Hat", 90)
}

enum class AccessoryStyle(val label: String, val cost: Int) {
    NONE("None", 0),
    BACKPACK("Camp Pack", 0),
    WINGS("Pixel Wings", 150),
    CAPE("Hero Cape", 80)
}

data class AvatarConfig(
    val name: String = "SkyBuilder",
    val bodyStyle: BodyStyle = BodyStyle.CLASSIC,
    val hairStyle: HairStyle = HairStyle.SPIKY,
    val hatStyle: HatStyle = HatStyle.CAP,
    val accessoryStyle: AccessoryStyle = AccessoryStyle.BACKPACK,
    val skinColor: Int = 0xFFF2C29B.toInt(),
    val hairColor: Int = 0xFF4A3122.toInt(),
    val shirtColor: Int = 0xFF1A8FFF.toInt(),
    val pantsColor: Int = 0xFF2B4162.toInt(),
    val shoeColor: Int = 0xFFFF6652.toInt(),
    val unlockedHats: Set<String> = setOf("NONE", "CAP"),
    val unlockedAccessories: Set<String> = setOf("NONE", "BACKPACK")
)

enum class PetType(
    val id: String,
    val displayName: String,
    val species: String,
    val cost: Int,
    val bodyColor: Int,
    val accentColor: Int,
    val abilityText: String
) {
    SUNNY_PUP("pup", "Sunny Pup", "Puppy", 0, 0xFFE6A14E.toInt(), 0xFFFFF3DC.toInt(), "Boosts star sparkle"),
    CLOUD_BUNNY("bunny", "Cloud Bunny", "Bunny", 80, 0xFFF7F9FC.toInt(), 0xFFFFB0C8.toInt(), "Extra bouncy hops"),
    EMBER_FOX("fox", "Ember Fox", "Fox", 140, 0xFFFF7A3D.toInt(), 0xFFFFF0D9.toInt(), "Fast companion trail"),
    BAMBOO_PANDA("panda", "Mochi Panda", "Panda", 180, 0xFFFFFFFF.toInt(), 0xFF253042.toInt(), "Calm garden buddy"),
    MINT_DRAGON("dragon", "Pip Dragon", "Mini Dragon", 240, 0xFF2CD4B0.toInt(), 0xFFFFC93C.toInt(), "Glides above blocks"),
    PUDDLE_DUCK("duck", "Pip Duck", "Duckling", 60, 0xFFFFDC3D.toInt(), 0xFFFF8C2B.toInt(), "Loves pond swimming")
}

data class PetState(
    val type: PetType,
    val unlocked: Boolean,
    val happiness: Int, // 0..100
    val level: Int
)

data class MissionItem(
    val id: String,
    val title: String,
    val description: String,
    val rewardCoins: Int,
    val progress: Int,
    val goal: Int,
    val claimed: Boolean,
    val category: String
)

data class FriendProfile(
    val id: String,
    val displayName: String,
    val favoriteWorld: String,
    val status: String,
    val avatarColor: Int,
    val blocked: Boolean = false
)

enum class SafeEmote(val id: String, val label: String, val symbol: String) {
    WAVE("wave", "Hello!", "Waving"),
    AWESOME("awesome", "Awesome build!", "Star"),
    LETS_PLAY("play", "Let's explore!", "Compass"),
    HIGH_FIVE("five", "Great job!", "Sparkle"),
    COME_HERE("come", "Follow me!", "Flag"),
    LOVE_IT("love", "So cool!", "Heart")
}

data class ParentSettings(
    val pinCode: String = "",
    val dailyLimitMinutes: Int = 60,
    val safeEmotesOnly: Boolean = true,
    val allowWorldDiscovery: Boolean = true,
    val allowUserPublishing: Boolean = false,
    val minutesPlayedToday: Int = 0,
    val reportsCount: Int = 0
)

data class GameSettings(
    val quality: GraphicsQuality = GraphicsQuality.MEDIUM,
    val cameraSensitivity: Float = 1.0f,
    val invertY: Boolean = false,
    val leftHandedControls: Boolean = false,
    val autoDayNight: Boolean = false,
    val hapticsEnabled: Boolean = true,
    val soundEffects: Boolean = true,
    val musicEnabled: Boolean = true,
    val musicVolume: Float = 0.45f,
    val darkUiMode: Boolean = false
)

data class WaypointPin(
    val id: String,
    val worldId: String,
    val name: String,
    val x: Float,
    val y: Float,
    val z: Float,
    val colorHex: Int
)
