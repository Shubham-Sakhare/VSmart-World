package com.example.engine

import android.util.Base64
import com.example.model.BlockType
import com.example.model.WorldTheme
import kotlin.math.abs

/**
 * Reusable quick-build voxel stamps so players can place trees, houses, bridges, and fountains in 1 tap.
 */
enum class BuildStamp(val id: String, val label: String) {
    TREE("tree", "Oak Tree"),
    CHERRY("cherry", "Blossom"),
    COTTAGE("cottage", "Mini House"),
    BRIDGE("bridge", "Bridge"),
    FOUNTAIN("fountain", "Fountain"),
    ARCH("arch", "Archway");

    fun offsets(rotSteps: Int): List<Triple<Triple<Int, Int, Int>, BlockType, Boolean>> {
        val raw = mutableListOf<Pair<Triple<Int, Int, Int>, BlockType>>()
        when (this) {
            TREE -> {
                for (y in 0..3) raw += Triple(0, y, 0) to BlockType.OAK_LOG
                for (dx in -1..1) for (dz in -1..1) {
                    raw += Triple(dx, 3, dz) to BlockType.OAK_LEAVES
                    raw += Triple(dx, 4, dz) to BlockType.OAK_LEAVES
                }
                raw += Triple(0, 5, 0) to BlockType.OAK_LEAVES
            }
            CHERRY -> {
                for (y in 0..3) raw += Triple(0, y, 0) to BlockType.OAK_LOG
                for (dx in -1..1) for (dz in -1..1) {
                    raw += Triple(dx, 3, dz) to BlockType.CHERRY_LEAVES
                    raw += Triple(dx, 4, dz) to BlockType.CHERRY_LEAVES
                }
                raw += Triple(0, 5, 0) to BlockType.CHERRY_LEAVES
            }
            COTTAGE -> {
                for (dx in -2..2) for (dz in -2..2) {
                    raw += Triple(dx, -1, dz) to BlockType.WOOD_PLANKS
                    for (y in 0..2) {
                        val edge = abs(dx) == 2 || abs(dz) == 2
                        if (!edge) continue
                        val door = dz == 2 && dx == 0 && y <= 1
                        val win = y == 1 && (dx == -1 || dx == 1) && dz == 2
                        if (door) continue
                        raw += Triple(dx, y, dz) to (if (win) BlockType.GLASS else BlockType.CREAM_WALL)
                    }
                    raw += Triple(dx, 3, dz) to BlockType.ROOF_BLUE
                }
                for (dx in -1..1) for (dz in -1..1) {
                    raw += Triple(dx, 4, dz) to BlockType.ROOF_BLUE
                }
                raw += Triple(0, 0, -1) to BlockType.LANTERN
            }
            BRIDGE -> {
                for (dz in -2..2) {
                    raw += Triple(-1, 0, dz) to BlockType.WOOD_PLANKS
                    raw += Triple(0, 0, dz) to BlockType.WOOD_PLANKS
                    raw += Triple(1, 0, dz) to BlockType.WOOD_PLANKS
                    if (dz == -2 || dz == 2) {
                        raw += Triple(-1, 1, dz) to BlockType.WOOD_FENCE
                        raw += Triple(1, 1, dz) to BlockType.WOOD_FENCE
                    }
                }
            }
            FOUNTAIN -> {
                for (dx in -1..1) for (dz in -1..1) {
                    raw += Triple(dx, 0, dz) to if (dx == 0 && dz == 0) BlockType.CRYSTAL_TEAL else BlockType.PATH_STONE
                }
                raw += Triple(0, 1, 0) to BlockType.CRYSTAL_TEAL
                raw += Triple(0, 2, 0) to BlockType.WATER
                raw += Triple(-1, 0, 0) to BlockType.WATER
                raw += Triple(1, 0, 0) to BlockType.WATER
                raw += Triple(0, 0, -1) to BlockType.WATER
                raw += Triple(0, 0, 1) to BlockType.WATER
            }
            ARCH -> {
                for (y in 0..3) {
                    raw += Triple(-2, y, 0) to BlockType.LAVENDER_CASTLE
                    raw += Triple(2, y, 0) to BlockType.LAVENDER_CASTLE
                }
                for (dx in -2..2) {
                    raw += Triple(dx, 4, 0) to if (dx == 0) BlockType.GOLD_BLOCK else BlockType.LAVENDER_CASTLE
                }
            }
        }
        val r = ((rotSteps % 4) + 4) % 4
        return raw.map { (pos, block) ->
            val (x, y, z) = pos
            val rotated = when (r) {
                1 -> Triple(-z, y, x)
                2 -> Triple(-x, y, -z)
                3 -> Triple(z, y, -x)
                else -> Triple(x, y, z)
            }
            Triple(rotated, block, true)
        }
    }
}

/**
 * Offline compact Base64 World Share Code encoder/decoder (zero server required).
 */
object WorldShareCodec {
    private const val PREFIX = "VSMART1:"

    fun encode(name: String, theme: WorldTheme, seed: Int, delta: String): String {
        val safeName = name.replace("|", " ").trim().take(24).ifBlank { theme.title }
        val payload = "$safeName|${theme.id}|$seed|$delta"
        val encoded = Base64.encodeToString(payload.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
        return "$PREFIX$encoded"
    }

    data class DecodedWorld(val name: String, val theme: WorldTheme, val seed: Int, val delta: String)

    fun decode(rawCode: String): DecodedWorld? {
        val cleaned = rawCode.trim()
        if (!cleaned.startsWith(PREFIX)) return null
        return runCatching {
            val b64 = cleaned.removePrefix(PREFIX)
            val text = String(Base64.decode(b64, Base64.DEFAULT), Charsets.UTF_8)
            val parts = text.split("|", limit = 4)
            if (parts.size < 4) return null
            val name = parts[0].trim().take(24).ifBlank { "Shared World" }
            val theme = WorldTheme.fromId(parts[1])
            val seed = parts[2].toIntOrNull() ?: 101
            val delta = parts[3]
            DecodedWorld(name, theme, seed, delta)
        }.getOrNull()
    }
}

/**
 * Active 3D particle burst cube used for block breaking, building, stars, and harvest pops.
 */
data class VoxelParticle(
    var x: Float,
    var y: Float,
    var z: Float,
    var vx: Float,
    var vy: Float,
    var vz: Float,
    var size: Float,
    val colorHex: Int,
    var life: Float,
    val maxLife: Float
)

/**
 * Live ambient NPCs in themed worlds (cars on Dream City roads, animals in Farm/Pet World).
 */
data class WorldNpc(
    val kind: NpcKind,
    var x: Float,
    var y: Float,
    var z: Float,
    var yaw: Float,
    val colorHex: Int,
    val accentHex: Int,
    val baseCoord: Float,
    val speed: Float,
    var phase: Float = 0f
)

enum class NpcKind {
    CAR,
    SHEEP,
    CHICKEN,
    PIG
}

/**
 * Checkpoint gate data for Racing World & Adventure World mini-games.
 */
data class CheckpointGate(
    val index: Int,
    val x: Float,
    val z: Float,
    val radius: Float = 4.2f
)

/**
 * Glowing energy projectile fired by crafted sci-fi Blasters.
 */
data class BlasterBolt(
    var x: Float,
    var y: Float,
    var z: Float,
    val vx: Float,
    val vy: Float,
    val vz: Float,
    val colorHex: Int,
    val blastPower: Int,
    var life: Float = 1.6f
)

/**
 * Kid-safe floating Crystal Target Drone across the giant world.
 * Pop with a crafted Blaster to earn coins and rare equipment parts!
 */
data class TargetDrone(
    val id: Int,
    val baseX: Float,
    val baseY: Float,
    val baseZ: Float,
    var x: Float = baseX,
    var y: Float = baseY,
    var z: Float = baseZ,
    var hp: Int = 2,
    val maxHp: Int = 2,
    val colorHex: Int = 0xFF4FB8,
    @Volatile var popped: Boolean = false,
    var phase: Float = 0f
)

enum class BotKind {
    SLIME,
    GOLEM
}

/**
 * Kid-safe cartoon Slime Bots & Crystal Golems for night/cave/arena Blaster defense.
 * Pop into glowing confetti particles, coins, and rare equipment parts!
 */
data class SlimeBot(
    val id: Int,
    val kind: BotKind,
    var x: Float,
    var y: Float,
    var z: Float,
    var hp: Int,
    val maxHp: Int,
    val colorHex: Int,
    val speed: Float,
    var phase: Float = 0f,
    var attackCooldown: Float = 1.8f,
    @Volatile var popped: Boolean = false
)

/**
 * Lightweight 3D weather streak/flake/petal particle.
 */
data class WeatherDrop(
    var x: Float,
    var y: Float,
    var z: Float,
    var speedY: Float,
    var driftX: Float,
    var size: Float,
    val phase: Float
)


