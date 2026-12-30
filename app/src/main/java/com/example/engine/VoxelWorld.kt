package com.example.engine

import com.example.model.BlockType
import com.example.model.WeatherType
import com.example.model.WorldTheme
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sign
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

data class VoxelEdit(
    val x: Int,
    val y: Int,
    val z: Int,
    val oldId: Byte,
    val newId: Byte
)

data class EditBatch(
    val edits: List<VoxelEdit>
)

data class StarCollectible(
    val id: Int,
    val x: Float,
    val y: Float,
    val z: Float,
    @Volatile var collected: Boolean = false
)

data class RaycastHit(
    val x: Int,
    val y: Int,
    val z: Int,
    val placeX: Int,
    val placeY: Int,
    val placeZ: Int,
    val blockType: BlockType
)

data class QuizChest(
    val id: Long,
    val x: Float,
    val y: Float,
    val z: Float,
    @Volatile var opened: Boolean = false
)

data class GlowLight(
    val x: Float,
    val y: Float,
    val z: Float,
    val r: Float,
    val g: Float,
    val b: Float
)

/**
 * UNLIMITED procedural streaming voxel world engine.
 * - Uses ConcurrentHashMap<Long, VoxelChunk> with Math.floorDiv/floorMod so both negative
 *   and positive coordinates expand seamlessly forever with ZERO wall or wrap glitches!
 * - Tracks every player edit per-chunk in memory and incrementally flushes pending edits to Room SQLite.
 * - Re-applies saved edits whenever a previously visited chunk streams back in.
 * - Queues unloaded chunk keys so the OpenGL renderer frees VBOs via glDeleteBuffers (zero memory leak!).
 */
class VoxelWorld(
    val chunksX: Int = 8,
    val chunksZ: Int = 8
) {
    // Legacy reference dimensions kept for origin landmark generators (0..127)
    val worldSizeX: Int = chunksX * VoxelChunk.SIZE_X
    val worldSizeY: Int = VoxelChunk.SIZE_Y
    val worldSizeZ: Int = chunksZ * VoxelChunk.SIZE_Z

    private val chunks = ConcurrentHashMap<Long, VoxelChunk>()
    private val editLock = Any()

    // Full edit index: chunkKey -> (localVoxelIndex -> blockId) for O(edits) instant restore on chunk stream-in
    private val editsByChunk = ConcurrentHashMap<Long, ConcurrentHashMap<Int, Byte>>()
    // Full edit map: "x,y,z" -> blockId for counts & Share Code export
    private val playerEdits = ConcurrentHashMap<String, Byte>()
    // Incremental queue of newly changed blocks awaiting Room SQLite upsert
    private val pendingSaveEdits = ConcurrentHashMap<String, Byte>()

    // GL cleanup queues
    val unloadedChunkKeys = ConcurrentLinkedQueue<Long>()
    @Volatile var worldResetToken: Int = 0

    private val undoStack = ArrayDeque<EditBatch>()
    private val redoStack = ArrayDeque<EditBatch>()

    val collectibles = CopyOnWriteArrayList<StarCollectible>()
    val npcs = CopyOnWriteArrayList<WorldNpc>()
    val checkpoints = CopyOnWriteArrayList<CheckpointGate>()
    val particles = CopyOnWriteArrayList<VoxelParticle>()
    val blasterBolts = CopyOnWriteArrayList<BlasterBolt>()
    val targetDrones = CopyOnWriteArrayList<TargetDrone>()
    val slimeBots = CopyOnWriteArrayList<SlimeBot>()
    val weatherDrops = CopyOnWriteArrayList<WeatherDrop>()
    val quizChests = CopyOnWriteArrayList<QuizChest>()
    private val spawnedQuizChestChunks = ConcurrentHashMap.newKeySet<Long>()
    private val openedQuizChestIds = ConcurrentHashMap.newKeySet<Long>()
    private var cachedGlowLights: List<GlowLight> = emptyList()
    private var glowScanAccum: Float = 1f

    @Volatile var weather: WeatherType = WeatherType.CLEAR
    @Volatile var miningX: Int = -1
    @Volatile var miningY: Int = -1
    @Volatile var miningZ: Int = -1
    @Volatile var miningProgress: Float = 0f

    @Volatile var onBoltBlockHit: ((Int, Int, Int, BlockType) -> Unit)? = null
    @Volatile var onDronePopped: ((TargetDrone) -> Unit)? = null
    @Volatile var onBotPopped: ((SlimeBot) -> Unit)? = null
    @Volatile var onPlayerDamaged: ((Int) -> Unit)? = null
    @Volatile var onEditsChanged: (() -> Unit)? = null

    private var nextBotId = 1

    @Volatile var minimapColors: IntArray = IntArray(MINIMAP_RES * MINIMAP_RES)
    @Volatile var minimapCenterX: Float = 64.5f
    @Volatile var minimapCenterZ: Float = 64.5f
    @Volatile var spawnX: Float = 64.5f
    @Volatile var spawnY: Float = 12.0f
    @Volatile var spawnZ: Float = 64.5f

    @Volatile var currentSeed: Int = 101
    @Volatile var theme: WorldTheme = WorldTheme.HOME
    @Volatile var isLoading: Boolean = false

    val canUndo: Boolean get() = synchronized(editLock) { undoStack.isNotEmpty() }
    val canRedo: Boolean get() = synchronized(editLock) { redoStack.isNotEmpty() }
    val editedCount: Int get() = playerEdits.size
    val loadedChunkCount: Int get() = chunks.size

    fun loadTheme(
        newTheme: WorldTheme,
        seed: Int,
        savedDelta: String = "",
        savedEdits: List<Triple<Triple<Int, Int, Int>, Byte, Boolean>> = emptyList()
    ) {
        isLoading = true
        theme = newTheme
        currentSeed = seed
        playerEdits.clear()
        editsByChunk.clear()
        pendingSaveEdits.clear()
        synchronized(editLock) {
            undoStack.clear()
            redoStack.clear()
        }
        particles.clear()
        blasterBolts.clear()
        targetDrones.clear()
        slimeBots.clear()
        quizChests.clear()
        spawnedQuizChestChunks.clear()
        openedQuizChestIds.clear()
        cachedGlowLights = emptyList()
        clearMiningCrack()
        npcs.clear()
        checkpoints.clear()

        chunks.clear()
        unloadedChunkKeys.clear()
        worldResetToken++

        // Pre-allocate the classic 8x8 origin landmark chunks (cx 0..7, cz 0..7)
        for (cz in 0 until chunksZ) {
            for (cx in 0 until chunksX) {
                val c = VoxelChunk(cx, cz)
                chunks[chunkKey(cx, cz)] = c
            }
        }
        WorldGenerator.generate(this, newTheme, seed)

        // Restore legacy Share Code delta edits first, then authoritative Room world_edits rows!
        if (savedDelta.isNotBlank()) {
            applyDeltaString(savedDelta, markPendingSave = false)
        }
        for ((pos, bid, _) in savedEdits) {
            val (ex, ey, ez) = pos
            recordLoadedEdit(ex, ey, ez, bid)
        }

        populateThemeExtras(newTheme)
        seedWeatherDrops()
        rebuildDirtyChunks()
        refreshMinimap(spawnX, spawnZ)
        isLoading = false
    }

    /**
     * Dynamically streams procedural chunks around (px, pz) for an UNLIMITED world.
     * Generates at most [maxGenPerCall] new chunks per frame to keep 60 FPS butter-smooth,
     * and evicts far chunks while queueing their GPU VBO keys for safe glDeleteBuffers cleanup.
     */
    fun ensureChunksAround(
        px: Float,
        pz: Float,
        loadRadius: Int = 4,
        unloadRadius: Int = 6,
        maxGenPerCall: Int = 2
    ) {
        if (isLoading) return
        val pcx = Math.floorDiv(floor(px).toInt(), VoxelChunk.SIZE_X)
        val pcz = Math.floorDiv(floor(pz).toInt(), VoxelChunk.SIZE_Z)

        var generated = 0
        // Prioritize closest chunks around the player (spiral-ish ring order)
        for (r in 0..loadRadius) {
            if (generated >= maxGenPerCall) break
            for (dz in -r..r) {
                if (generated >= maxGenPerCall) break
                for (dx in -r..r) {
                    if (abs(dx) != r && abs(dz) != r) continue
                    val cx = pcx + dx
                    val cz = pcz + dz
                    val key = chunkKey(cx, cz)
                    if (!chunks.containsKey(key)) {
                        val c = VoxelChunk(cx, cz)
                        WorldGenerator.generateInfiniteChunk(c, theme, currentSeed)
                        applySavedEditsToChunk(c, key)
                        chunks[key] = c
                        markNeighborChunksDirty(cx, cz)
                        VoxelChunkMesher.rebuildMesh(c, this)
                        maybeSpawnQuizChestInChunk(cx, cz, key)
                        generated++
                        if (generated >= maxGenPerCall) break
                    }
                }
            }
        }

        // Rebuild any dirty chunks near the player (budget max 3 per frame for silky smoothness)
        var rebuilt = 0
        for (c in chunks.values) {
            if (c.dirty && abs(c.chunkX - pcx) <= loadRadius && abs(c.chunkZ - pcz) <= loadRadius) {
                VoxelChunkMesher.rebuildMesh(c, this)
                rebuilt++
                if (rebuilt >= 3) break
            }
        }

        // Evict very distant chunks cleanly (never unload the chunk player stands in!)
        val iter = chunks.entries.iterator()
        while (iter.hasNext()) {
            val entry = iter.next()
            val c = entry.value
            if (abs(c.chunkX - pcx) > unloadRadius || abs(c.chunkZ - pcz) > unloadRadius) {
                iter.remove()
                unloadedChunkKeys.add(entry.key)
            }
        }
    }

    /** Ensure the single chunk containing world coords (wx, wz) exists immediately (prevents falling into void!). */
    fun ensureChunkAt(wx: Float, wz: Float): VoxelChunk {
        val cx = Math.floorDiv(floor(wx).toInt(), VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(floor(wz).toInt(), VoxelChunk.SIZE_Z)
        val key = chunkKey(cx, cz)
        chunks[key]?.let { return it }
        val c = VoxelChunk(cx, cz)
        WorldGenerator.generateInfiniteChunk(c, theme, currentSeed)
        applySavedEditsToChunk(c, key)
        chunks[key] = c
        markNeighborChunksDirty(cx, cz)
        return c
    }

    private fun applySavedEditsToChunk(chunk: VoxelChunk, key: Long) {
        val saved = editsByChunk[key] ?: return
        for ((localIdx, blockId) in saved) {
            if (localIdx in chunk.blocks.indices) {
                chunk.blocks[localIdx] = blockId
                chunk.dirty = true
            }
        }
    }

    private fun recordLoadedEdit(x: Int, y: Int, z: Int, blockId: Byte) {
        if (y !in 0 until worldSizeY) return
        val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
        val lx = Math.floorMod(x, VoxelChunk.SIZE_X)
        val lz = Math.floorMod(z, VoxelChunk.SIZE_Z)
        val key = chunkKey(cx, cz)
        val localIdx = (y * VoxelChunk.SIZE_Z + lz) * VoxelChunk.SIZE_X + lx
        editsByChunk.computeIfAbsent(key) { ConcurrentHashMap() }[localIdx] = blockId
        playerEdits["$x,$y,$z"] = blockId
        chunks[key]?.setLocal(lx, y, lz, blockId)
        markBorderNeighborsDirty(cx, cz, lx, lz)
    }

    private fun seedWeatherDrops() {
        weatherDrops.clear()
        repeat(72) { idx ->
            weatherDrops.add(
                WeatherDrop(
                    x = spawnX + (Random.nextFloat() - 0.5f) * 34f,
                    y = spawnY + Random.nextFloat() * 18f,
                    z = spawnZ + (Random.nextFloat() - 0.5f) * 34f,
                    speedY = 3.5f + Random.nextFloat() * 4.5f,
                    driftX = (Random.nextFloat() - 0.5f) * 1.4f,
                    size = 0.08f + Random.nextFloat() * 0.08f,
                    phase = idx * 0.45f
                )
            )
        }
    }

    fun clearMiningCrack() {
        miningX = -1
        miningY = -1
        miningZ = -1
        miningProgress = 0f
    }

    fun advanceMining(x: Int, y: Int, z: Int, damage: Float): Boolean {
        if (x != miningX || y != miningY || z != miningZ) {
            miningX = x
            miningY = y
            miningZ = z
            miningProgress = 0f
        }
        miningProgress = (miningProgress + damage).coerceIn(0f, 1.0f)
        if (miningProgress >= 1.0f) {
            clearMiningCrack()
            return true
        }
        val b = getBlock(x, y, z)
        spawnBurst(x + 0.5f, y + 0.5f, z + 0.5f, b.sideColor, count = 4)
        return false
    }

    fun spawnBotWave(playerX: Float, playerZ: Float, wave: Int) {
        val count = (3 + wave).coerceAtMost(7)
        val slimeColors = listOf(0x3DE070, 0xFF6BB5, 0x40D8FF, 0xFF9F43)
        repeat(count) { i ->
            val angle = (i.toFloat() / count) * (Math.PI * 2.0).toFloat() + Random.nextFloat() * 0.4f
            val dist = 11f + Random.nextFloat() * 5f
            val bx = playerX + cos(angle) * dist
            val bz = playerZ + sin(angle) * dist
            ensureChunkAt(bx, bz)
            val by = findGroundTop(floor(bx).toInt(), floor(bz).toInt()).toFloat()
            val isGolem = i == count - 1 && wave >= 1
            val hp = if (isGolem) 4 + wave else 2 + (wave / 2)
            slimeBots.add(
                SlimeBot(
                    id = nextBotId++,
                    kind = if (isGolem) BotKind.GOLEM else BotKind.SLIME,
                    x = bx, y = by, z = bz,
                    hp = hp, maxHp = hp,
                    colorHex = if (isGolem) 0x9B6BFF else slimeColors[i % slimeColors.size],
                    speed = if (isGolem) 2.2f else 3.1f,
                    phase = i * 1.1f
                )
            )
        }
    }

    /** Spawn a celebratory ring of golden stars right around the player (used for Quiz Mode rewards!). */
    fun spawnBonusStarsAround(px: Float, py: Float, pz: Float, count: Int = 3) {
        repeat(count) { i ->
            val a = (i.toFloat() / count) * (Math.PI * 2.0).toFloat() + Random.nextFloat() * 0.35f
            val dist = 5.0f + Random.nextFloat() * 4.0f
            val sx = px + cos(a) * dist
            val sz = pz + sin(a) * dist
            val sy = findGroundTop(floor(sx).toInt(), floor(sz).toInt()).toFloat() + 1.2f
            addStar(sx, sy.coerceAtLeast(py), sz)
            spawnBurst(sx, sy, sz, 0xFFD23F, count = 10)
        }
    }

    fun findGroundTopPublic(gx: Int, gz: Int): Int = findGroundTop(gx, gz)

    fun markQuizChestOpened(chest: QuizChest) {
        chest.opened = true
        openedQuizChestIds.add(chest.id)
        spawnBurst(chest.x, chest.y + 0.9f, chest.z, 0xFFD23F, count = 20)
        spawnBurst(chest.x, chest.y + 1.2f, chest.z, 0x9B6BFF, count = 14)
    }

    /**
     * Dynamically constructs & expands the 3D Quiz Universe landmarks as the player's
     * Quiz Level increases! Every level visibly upgrades the skyline around the central citadel.
     */
    fun applyQuizUniverseLevel(level: Int, animateBurst: Boolean = false) {
        if (theme != WorldTheme.FANTASY || level < 2) return
        val touched = HashSet<Long>()

        fun placeQuizBlock(x: Int, y: Int, z: Int, block: BlockType) {
            if (y !in 1 until worldSizeY) return
            ensureChunkAt(x.toFloat(), z.toFloat())
            setBlockRaw(x, y, z, block.id)
            val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
            val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
            touched.add(chunkKey(cx, cz))
            chunks[chunkKey(cx, cz)]?.dirty = true
            markNeighborChunksDirty(cx, cz)
        }

        // Level 2: Grand Golden Sun Archway & glowing entrance boulevard at spawn
        if (level >= 2) {
            for (z in 66..76) {
                placeQuizBlock(63, 12, z, BlockType.GOLD_BLOCK)
                placeQuizBlock(64, 12, z, BlockType.GLOWSTONE)
                placeQuizBlock(65, 12, z, BlockType.GOLD_BLOCK)
            }
            for (y in 13..18) {
                placeQuizBlock(61, y, 70, BlockType.CRYSTAL_TEAL)
                placeQuizBlock(67, y, 70, BlockType.CRYSTAL_TEAL)
            }
            for (x in 61..67) {
                placeQuizBlock(x, 19, 70, if (x % 2 == 0) BlockType.GOLD_BLOCK else BlockType.GLOWSTONE)
            }
            if (animateBurst && level == 2) {
                spawnBurst(64.5f, 19.5f, 70.5f, 0xFFD23F, count = 26)
                spawnBurst(64.5f, 15.0f, 70.5f, 0x40F7FF, count = 18)
            }
        }

        // Level 3: Floating Cherry & Crystal Garden Island above the left terrace
        if (level >= 3) {
            val ix = 50
            val iz = 68
            for (dx in -4..4) for (dz in -4..4) {
                if (dx * dx + dz * dz <= 18) {
                    placeQuizBlock(ix + dx, 18, iz + dz, BlockType.RAINBOW_MINT)
                    placeQuizBlock(ix + dx, 19, iz + dz, if ((dx + dz) % 2 == 0) BlockType.GRASS else BlockType.CRYSTAL_TEAL)
                }
            }
            for (y in 20..23) placeQuizBlock(ix, y, iz, BlockType.OAK_LOG)
            for (dx in -2..2) for (dz in -2..2) {
                placeQuizBlock(ix + dx, 23, iz + dz, BlockType.CHERRY_LEAVES)
                if (abs(dx) <= 1 && abs(dz) <= 1) placeQuizBlock(ix + dx, 24, iz + dz, BlockType.CHERRY_LEAVES)
            }
            placeQuizBlock(ix, 20, iz + 2, BlockType.GLOWSTONE)
            placeQuizBlock(ix, 20, iz - 2, BlockType.GLOWSTONE)
            // Crystal stepping bridge to floating garden
            for (s in 0..6) {
                placeQuizBlock(59 - s, 13 + s, 68, BlockType.GLOWSTONE)
                placeQuizBlock(59 - s, 13 + s, 69, BlockType.CRYSTAL_TEAL)
            }
            if (animateBurst && level == 3) {
                spawnBurst(ix + 0.5f, 22f, iz + 0.5f, 0xFFA3D1, count = 28)
                addStar(ix + 0.5f, 21.5f, iz + 0.5f)
            }
        }

        // Level 4: Twin Radiant Sky Towers flanking the central citadel
        if (level >= 4) {
            val towers = listOf(51 to 55, 77 to 55)
            for ((tx, tz) in towers) {
                for (y in 13..26) {
                    placeQuizBlock(tx, y, tz, if (y % 3 == 0) BlockType.GOLD_BLOCK else BlockType.LAVENDER_CASTLE)
                    placeQuizBlock(tx + 1, y, tz, BlockType.CRYSTAL_TEAL)
                    placeQuizBlock(tx, y, tz + 1, BlockType.CRYSTAL_TEAL)
                    placeQuizBlock(tx + 1, y, tz + 1, if (y % 4 == 0) BlockType.GLOWSTONE else BlockType.LAVENDER_CASTLE)
                }
                placeQuizBlock(tx, 27, tz, BlockType.GLOWSTONE)
                placeQuizBlock(tx + 1, 27, tz + 1, BlockType.GLOWSTONE)
            }
            if (animateBurst && level == 4) {
                spawnBurst(51.5f, 27.5f, 55.5f, 0x40F7FF, count = 24)
                spawnBurst(77.5f, 27.5f, 55.5f, 0xFFD23F, count = 24)
            }
        }

        // Level 5: Golden Sanctuary Pavilion floating over the eastern terrace
        if (level >= 5) {
            val sx = 78
            val sz = 68
            for (dx in -4..4) for (dz in -4..4) {
                if (abs(dx) + abs(dz) <= 6) {
                    placeQuizBlock(sx + dx, 18, sz + dz, if (dx == 0 || dz == 0) BlockType.GOLD_BLOCK else BlockType.CREAM_WALL)
                }
            }
            for (c in listOf(-3 to -3, 3 to -3, -3 to 3, 3 to 3)) {
                for (y in 19..23) placeQuizBlock(sx + c.first, y, sz + c.second, BlockType.GOLD_BLOCK)
            }
            for (dx in -3..3) for (dz in -3..3) {
                placeQuizBlock(sx + dx, 24, sz + dz, if (abs(dx) == 3 || abs(dz) == 3) BlockType.ROOF_BLUE else BlockType.GLOWSTONE)
            }
            placeQuizBlock(sx, 25, sz, BlockType.CRYSTAL_ORE)
            for (s in 0..6) {
                placeQuizBlock(69 + s, 13 + s, 68, BlockType.GOLD_BLOCK)
                placeQuizBlock(69 + s, 13 + s, 69, BlockType.GLOWSTONE)
            }
            if (animateBurst && level == 5) {
                spawnBurst(sx + 0.5f, 24.5f, sz + 0.5f, 0xFFD23F, count = 32)
                addStar(sx + 0.5f, 21f, sz + 0.5f)
            }
        }

        // Level 6+: Ascending Infinite Sky Pillars & Crown Gems circling the universe!
        if (level >= 6) {
            val extras = (level - 5).coerceAtMost(16)
            for (i in 0 until extras) {
                val angle = i * (Math.PI * 2.0 / 8.0)
                val radius = 16f + (i / 8) * 6f
                val px = (64 + cos(angle) * radius).toInt()
                val pz = (64 + sin(angle) * radius).toInt()
                val baseH = 14 + (i % 4) * 2
                val topH = (baseH + 4 + (i / 4) * 2).coerceAtMost(worldSizeY - 3)
                for (y in baseH..topH) {
                    placeQuizBlock(px, y, pz, if (y % 2 == 0) BlockType.CRYSTAL_TEAL else BlockType.GOLD_BLOCK)
                }
                placeQuizBlock(px, topH + 1, pz, BlockType.GLOWSTONE)
            }
            if (animateBurst) {
                spawnBurst(64.5f, 24f, 64.5f, 0xFFD23F, count = 24)
                spawnBurst(64.5f, 22f, 64.5f, 0x9B6BFF, count = 20)
            }
        }

        if (animateBurst) {
            for (k in touched) {
                chunks[k]?.let { VoxelChunkMesher.rebuildMesh(it, this) }
            }
            refreshGlowLights(spawnX, spawnY, spawnZ)
        }
    }

    private fun maybeSpawnQuizChestInChunk(cx: Int, cz: Int, key: Long) {
        if (!spawnedQuizChestChunks.add(key)) return
        if (openedQuizChestIds.contains(key)) return
        val h = Math.abs(cx * 73856093 xor cz * 19349663 xor currentSeed * 83492791)
        if (h % 5 != 0) return
        val wx = cx * VoxelChunk.SIZE_X + 4 + (h % 8)
        val wz = cz * VoxelChunk.SIZE_Z + 4 + ((h / 13) % 8)
        val wy = findGroundTop(wx, wz)
        if (wy in 2 until worldSizeY - 4) {
            if (!getBlock(wx, wy - 1, wz).isLiquid) {
                quizChests.add(QuizChest(key, wx + 0.5f, wy.toFloat(), wz + 0.5f))
            }
        }
    }

    fun getGlowLights(): List<GlowLight> = cachedGlowLights

    private fun refreshGlowLights(px: Float, py: Float, pz: Float) {
        val found = ArrayList<Pair<Float, GlowLight>>(16)
        val ipx = floor(px).toInt()
        val ipy = floor(py).toInt()
        val ipz = floor(pz).toInt()
        // Include nearby unopened Quiz Chests as pulsing violet-gold beacons!
        for (chest in quizChests) {
            if (chest.opened) continue
            val dx = chest.x - px
            val dy = (chest.y + 0.6f) - py
            val dz = chest.z - pz
            val d2 = dx * dx + dy * dy + dz * dz
            if (d2 < 196f) {
                found.add(d2 to GlowLight(chest.x, chest.y + 0.8f, chest.z, 0.82f, 0.56f, 1.0f))
            }
        }
        // Scan compact radius around player for Glowstone, Lava Crystal & Crystal Ore!
        val rx = 7
        val ry = 5
        for (dy in -ry..ry) {
            val wy = ipy + dy
            if (wy !in 1 until worldSizeY - 1) continue
            for (dz in -rx..rx step 2) {
                val wz = ipz + dz
                for (dx in -rx..rx step 2) {
                    val wx = ipx + dx
                    val b = getBlock(wx, wy, wz)
                    val light = when (b) {
                        BlockType.GLOWSTONE -> GlowLight(wx + 0.5f, wy + 0.5f, wz + 0.5f, 1.0f, 0.78f, 0.34f)
                        BlockType.LAVA_CRYSTAL -> GlowLight(wx + 0.5f, wy + 0.5f, wz + 0.5f, 1.0f, 0.44f, 0.16f)
                        BlockType.CRYSTAL_ORE -> GlowLight(wx + 0.5f, wy + 0.5f, wz + 0.5f, 0.25f, 0.90f, 1.0f)
                        else -> null
                    }
                    if (light != null) {
                        val d2 = (dx * dx + dy * dy + dz * dz).toFloat()
                        found.add(d2 to light)
                    }
                }
            }
        }
        found.sortBy { it.first }
        cachedGlowLights = found.take(4).map { it.second }
    }

    private fun findGroundTop(gx: Int, gz: Int): Int {
        for (y in worldSizeY - 2 downTo 1) {
            if (getBlock(gx, y, gz).isSolid) return y + 1
        }
        return spawnY.toInt()
    }

    private fun populateThemeExtras(t: WorldTheme) {
        val mid = 64f
        when (t) {
            WorldTheme.DREAM_CITY -> {
                npcs.add(WorldNpc(NpcKind.CAR, mid - 2f, 7.0f, 34f, 0f, 0xFFFF5A4E.toInt(), 0xFFBEEBFF.toInt(), mid - 2f, 7.5f))
                npcs.add(WorldNpc(NpcKind.CAR, mid + 2f, 7.0f, 92f, Math.PI.toFloat(), 0xFFFFD23F.toInt(), 0xFFBEEBFF.toInt(), mid + 2f, -6.5f))
                npcs.add(WorldNpc(NpcKind.CAR, 32f, 7.0f, mid + 2f, (Math.PI / 2).toFloat(), 0xFF1CB85A.toInt(), 0xFFBEEBFF.toInt(), mid + 2f, 6.2f))
                npcs.add(WorldNpc(NpcKind.CAR, 96f, 7.0f, mid - 2f, -(Math.PI / 2).toFloat(), 0xFF7B61FF.toInt(), 0xFFBEEBFF.toInt(), mid - 2f, -5.8f))
            }
            WorldTheme.FARM -> {
                npcs.add(WorldNpc(NpcKind.SHEEP, mid - 8f, 7.0f, mid - 12f, 0f, 0xFFFFFFFF.toInt(), 0xFFD9C8B8.toInt(), mid - 8f, 1.0f, 0.2f))
                npcs.add(WorldNpc(NpcKind.SHEEP, mid - 5f, 7.0f, mid - 6f, 1.2f, 0xFFFFFFFF.toInt(), 0xFFD9C8B8.toInt(), mid - 5f, 0.9f, 1.8f))
                npcs.add(WorldNpc(NpcKind.PIG, mid - 11f, 7.0f, mid + 4f, 0.5f, 0xFFFFA8C5.toInt(), 0xFFE87EA4.toInt(), mid - 11f, 1.1f, 3.1f))
                npcs.add(WorldNpc(NpcKind.CHICKEN, mid + 6f, 7.0f, mid - 18f, 2.0f, 0xFFFFE566.toInt(), 0xFFFF8C2B.toInt(), mid + 6f, 1.4f, 0.7f))
                npcs.add(WorldNpc(NpcKind.SHEEP, mid + 14f, 7.0f, mid + 16f, 2.4f, 0xFFFFF8E8.toInt(), 0xFFD9C8B8.toInt(), mid + 14f, 1.1f, 1.1f))
            }
            WorldTheme.PET_WORLD -> {
                npcs.add(WorldNpc(NpcKind.SHEEP, mid - 9f, 7.0f, mid - 6f, 0f, 0xFFFFF8E8.toInt(), 0xFFFFB0C8.toInt(), mid - 9f, 1.0f, 0.4f))
                npcs.add(WorldNpc(NpcKind.PIG, mid + 5f, 7.0f, mid - 3f, 1.1f, 0xFFFFA8C5.toInt(), 0xFFFFD6E4.toInt(), mid + 5f, 1.1f, 2.0f))
                npcs.add(WorldNpc(NpcKind.CHICKEN, mid - 3f, 7.0f, mid + 6f, 2.2f, 0xFFFFE566.toInt(), 0xFFFF8C2B.toInt(), mid - 3f, 1.5f, 1.2f))
                npcs.add(WorldNpc(NpcKind.SHEEP, mid + 15f, 7.0f, mid + 14f, 0.7f, 0xFFFFFFFF.toInt(), 0xFF9CD0FF.toInt(), mid + 15f, 1.2f, 2.6f))
            }
            WorldTheme.RACING -> {
                checkpoints.add(CheckpointGate(0, 63.5f, 102.5f, 6.2f))
                checkpoints.add(CheckpointGate(1, 102.5f, 63.5f, 6.2f))
                checkpoints.add(CheckpointGate(2, 63.5f, 25.5f, 6.2f))
                checkpoints.add(CheckpointGate(3, 25.5f, 63.5f, 6.2f))
            }
            WorldTheme.ADVENTURE -> {
                checkpoints.add(CheckpointGate(0, 56.5f, 68.5f, 4.2f))
                checkpoints.add(CheckpointGate(1, 63.5f, 44.5f, 4.2f))
                checkpoints.add(CheckpointGate(2, 92.5f, 88.5f, 5.0f))
            }
            else -> {}
        }

        val colors = listOf(0xFF4FB8, 0x40F7FF, 0xFFD23F, 0x9B6BFF)
        val ringPositions = listOf(
            Triple(mid + 16f, spawnY + 3.2f, mid - 10f),
            Triple(mid - 18f, spawnY + 3.5f, mid + 12f),
            Triple(mid + 24f, spawnY + 4.0f, mid + 24f),
            Triple(mid - 26f, spawnY + 4.5f, mid - 24f),
            Triple(mid + 34f, spawnY + 4.2f, mid - 28f),
            Triple(mid - 32f, spawnY + 3.8f, mid + 32f)
        )
        ringPositions.forEachIndexed { idx, (tx, ty, tz) ->
            targetDrones.add(
                TargetDrone(
                    id = idx,
                    baseX = tx, baseY = ty, baseZ = tz,
                    hp = 2 + (idx % 2), maxHp = 2 + (idx % 2),
                    colorHex = colors[idx % colors.size],
                    phase = idx * 1.15f
                )
            )
        }

        // Guaranteed starter Quiz Chests near spawn + across origin landmarks for instant discovery!
        val starterOffsets = listOf(
            Pair(7, 8),
            Pair(-16, 14),
            Pair(24, -18),
            Pair(-22, -20)
        )
        starterOffsets.forEachIndexed { idx, (ox, oz) ->
            val qx = floor(spawnX).toInt() + ox
            val qz = floor(spawnZ).toInt() + oz
            val qy = findGroundTop(qx, qz).coerceIn(2, worldSizeY - 4)
            val id = 9_000_000L + idx
            if (!openedQuizChestIds.contains(id)) {
                quizChests.add(QuizChest(id, qx + 0.5f, qy.toFloat(), qz + 0.5f))
            }
        }
    }

    fun getChunk(cx: Int, cz: Int): VoxelChunk? = chunks[chunkKey(cx, cz)]

    fun allChunks(): Collection<VoxelChunk> = chunks.values

    fun hasChunkAtWorld(x: Float, z: Float): Boolean {
        val cx = Math.floorDiv(floor(x).toInt(), VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(floor(z).toInt(), VoxelChunk.SIZE_Z)
        return chunks.containsKey(chunkKey(cx, cz))
    }

    fun isInBounds(x: Int, y: Int, z: Int): Boolean = y in 0 until worldSizeY

    fun getBlockId(x: Int, y: Int, z: Int): Byte {
        if (y !in 0 until worldSizeY) return 0
        val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
        val lx = Math.floorMod(x, VoxelChunk.SIZE_X)
        val lz = Math.floorMod(z, VoxelChunk.SIZE_Z)
        return chunks[chunkKey(cx, cz)]?.getLocal(lx, y, lz) ?: 0
    }

    fun getBlock(x: Int, y: Int, z: Int): BlockType = BlockType.fromId(getBlockId(x, y, z))

    fun isSolid(x: Int, y: Int, z: Int): Boolean = getBlock(x, y, z).isSolid

    fun isOpaqueSolid(x: Int, y: Int, z: Int): Boolean {
        val b = getBlock(x, y, z)
        return b.isSolid && !b.isTransparent
    }

    fun isWater(x: Int, y: Int, z: Int): Boolean = getBlock(x, y, z).isLiquid

    fun setBlockRaw(x: Int, y: Int, z: Int, id: Byte) {
        if (y !in 0 until worldSizeY) return
        val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
        val lx = Math.floorMod(x, VoxelChunk.SIZE_X)
        val lz = Math.floorMod(z, VoxelChunk.SIZE_Z)
        chunks[chunkKey(cx, cz)]?.setLocal(lx, y, lz, id)
    }

    fun editBlock(x: Int, y: Int, z: Int, newBlock: BlockType, recordUndo: Boolean = true): Boolean {
        if (y !in 1 until worldSizeY) return false // Protect y=0 bedrock floor so players never fall into void!
        val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
        ensureChunkAt(x.toFloat(), z.toFloat())
        val oldId = getBlockId(x, y, z)
        if (oldId == newBlock.id) return false

        val oldBlock = BlockType.fromId(oldId)
        setBlockAndMarkNeighbors(x, y, z, newBlock.id)
        recordPlayerEdit(cx, cz, x, y, z, newBlock.id)

        if (recordUndo) {
            synchronized(editLock) {
                undoStack.addLast(EditBatch(listOf(VoxelEdit(x, y, z, oldId, newBlock.id))))
                if (undoStack.size > 160) undoStack.removeFirst()
                redoStack.clear()
            }
        }

        val particleColor = if (newBlock == BlockType.AIR) oldBlock.sideColor else newBlock.topColor
        spawnBurst(x + 0.5f, y + 0.5f, z + 0.5f, particleColor, count = if (newBlock == BlockType.AIR) 10 else 6)

        onEditsChanged?.invoke()
        return true
    }

    fun placeStamp(anchorX: Int, anchorY: Int, anchorZ: Int, stamp: BuildStamp, rotSteps: Int): Int {
        val batch = mutableListOf<VoxelEdit>()
        for ((offset, block, _) in stamp.offsets(rotSteps)) {
            val tx = anchorX + offset.first
            val ty = anchorY + offset.second
            val tz = anchorZ + offset.third
            if (ty !in 1 until worldSizeY) continue
            ensureChunkAt(tx.toFloat(), tz.toFloat())
            val oldId = getBlockId(tx, ty, tz)
            if (oldId == block.id) continue
            setBlockAndMarkNeighbors(tx, ty, tz, block.id)
            recordPlayerEdit(Math.floorDiv(tx, VoxelChunk.SIZE_X), Math.floorDiv(tz, VoxelChunk.SIZE_Z), tx, ty, tz, block.id)
            batch.add(VoxelEdit(tx, ty, tz, oldId, block.id))
        }
        if (batch.isNotEmpty()) {
            synchronized(editLock) {
                undoStack.addLast(EditBatch(batch))
                if (undoStack.size > 160) undoStack.removeFirst()
                redoStack.clear()
            }
            spawnBurst(anchorX + 0.5f, anchorY + 1.2f, anchorZ + 0.5f, 0xFFD23F, count = 14)
            onEditsChanged?.invoke()
        }
        return batch.size
    }

    private fun recordPlayerEdit(cx: Int, cz: Int, x: Int, y: Int, z: Int, blockId: Byte) {
        val lx = Math.floorMod(x, VoxelChunk.SIZE_X)
        val lz = Math.floorMod(z, VoxelChunk.SIZE_Z)
        val localIdx = (y * VoxelChunk.SIZE_Z + lz) * VoxelChunk.SIZE_X + lx
        val key = chunkKey(cx, cz)
        editsByChunk.computeIfAbsent(key) { ConcurrentHashMap() }[localIdx] = blockId
        val skey = "$x,$y,$z"
        playerEdits[skey] = blockId
        pendingSaveEdits[skey] = blockId
    }

    /** Atomically drain all newly modified blocks for fast incremental Room SQLite persistence. */
    fun drainPendingSaveEdits(): List<Pair<Triple<Int, Int, Int>, Byte>> {
        if (pendingSaveEdits.isEmpty()) return emptyList()
        val out = ArrayList<Pair<Triple<Int, Int, Int>, Byte>>(pendingSaveEdits.size)
        val keys = pendingSaveEdits.keys.toList()
        for (k in keys) {
            val bid = pendingSaveEdits.remove(k) ?: continue
            val parts = k.split(",")
            if (parts.size != 3) continue
            val x = parts[0].toIntOrNull() ?: continue
            val y = parts[1].toIntOrNull() ?: continue
            val z = parts[2].toIntOrNull() ?: continue
            out.add(Triple(x, y, z) to bid)
        }
        return out
    }

    fun undo(): EditBatch? {
        val batch = synchronized(editLock) { undoStack.removeLastOrNull() } ?: return null
        for (edit in batch.edits.asReversed()) {
            ensureChunkAt(edit.x.toFloat(), edit.z.toFloat())
            setBlockAndMarkNeighbors(edit.x, edit.y, edit.z, edit.oldId)
            recordPlayerEdit(Math.floorDiv(edit.x, VoxelChunk.SIZE_X), Math.floorDiv(edit.z, VoxelChunk.SIZE_Z), edit.x, edit.y, edit.z, edit.oldId)
        }
        synchronized(editLock) { redoStack.addLast(batch) }
        onEditsChanged?.invoke()
        return batch
    }

    fun redo(): EditBatch? {
        val batch = synchronized(editLock) { redoStack.removeLastOrNull() } ?: return null
        for (edit in batch.edits) {
            ensureChunkAt(edit.x.toFloat(), edit.z.toFloat())
            setBlockAndMarkNeighbors(edit.x, edit.y, edit.z, edit.newId)
            recordPlayerEdit(Math.floorDiv(edit.x, VoxelChunk.SIZE_X), Math.floorDiv(edit.z, VoxelChunk.SIZE_Z), edit.x, edit.y, edit.z, edit.newId)
        }
        synchronized(editLock) { undoStack.addLast(batch) }
        onEditsChanged?.invoke()
        return batch
    }

    fun spawnBurst(wx: Float, wy: Float, wz: Float, colorHex: Int, count: Int = 8) {
        if (particles.size > 96) return
        repeat(count) {
            val vx = (Random.nextFloat() - 0.5f) * 4.5f
            val vy = Random.nextFloat() * 4.2f + 1.6f
            val vz = (Random.nextFloat() - 0.5f) * 4.5f
            val sz = 0.14f + Random.nextFloat() * 0.10f
            val maxL = 0.45f + Random.nextFloat() * 0.35f
            particles.add(VoxelParticle(wx, wy, wz, vx, vy, vz, sz, colorHex, maxL, maxL))
        }
    }

    fun fireBlasterBolt(
        startX: Float, startY: Float, startZ: Float,
        dirX: Float, dirY: Float, dirZ: Float,
        colorHex: Int,
        blastPower: Int
    ) {
        val len = sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ).coerceAtLeast(0.001f)
        val spd = 34f
        blasterBolts.add(
            BlasterBolt(
                x = startX, y = startY, z = startZ,
                vx = (dirX / len) * spd, vy = (dirY / len) * spd, vz = (dirZ / len) * spd,
                colorHex = colorHex, blastPower = blastPower, life = 1.6f
            )
        )
        spawnBurst(startX, startY, startZ, colorHex, count = 4)
    }

    fun updateDynamicWorld(
        dt: Float,
        playerX: Float = spawnX,
        playerY: Float = spawnY,
        playerZ: Float = spawnZ
    ) {
        // Refresh dynamic cave/torch glow lights 4 times/sec for silky 60 FPS
        glowScanAccum += dt
        if (glowScanAccum >= 0.25f) {
            glowScanAccum = 0f
            refreshGlowLights(playerX, playerY, playerZ)
        }

        if (particles.isNotEmpty()) {
            val toRemove = mutableListOf<VoxelParticle>()
            for (p in particles) {
                p.life -= dt
                if (p.life <= 0f) toRemove.add(p)
                else {
                    p.vy -= 14.5f * dt
                    p.x += p.vx * dt
                    p.y += p.vy * dt
                    p.z += p.vz * dt
                }
            }
            if (toRemove.isNotEmpty()) particles.removeAll(toRemove)
        }

        if (weather != WeatherType.CLEAR && weatherDrops.isNotEmpty()) {
            val fallMult = when (weather) {
                WeatherType.RAIN -> 3.6f
                WeatherType.SNOW -> 0.55f
                WeatherType.PETALS -> 0.72f
                WeatherType.CLEAR -> 0f
            }
            for (d in weatherDrops) {
                d.y -= d.speedY * fallMult * dt
                d.x += (if (weather == WeatherType.RAIN) -1.8f else sin(d.phase + d.y * 0.6f) * 1.4f + d.driftX) * dt
                if (d.y < playerY - 3f || d.y > playerY + 20f ||
                    abs(d.x - playerX) > 20f || abs(d.z - playerZ) > 20f
                ) {
                    d.x = playerX + (Random.nextFloat() - 0.5f) * 32f
                    d.z = playerZ + (Random.nextFloat() - 0.5f) * 32f
                    d.y = playerY + 12f + Random.nextFloat() * 7f
                }
            }
        }

        for (drone in targetDrones) {
            if (drone.popped) continue
            drone.phase += dt * 1.9f
            drone.x = drone.baseX + sin(drone.phase * 0.7f) * 3.0f
            drone.y = drone.baseY + sin(drone.phase * 1.5f) * 0.85f
            drone.z = drone.baseZ + cos(drone.phase * 0.7f) * 3.0f
        }

        if (slimeBots.isNotEmpty()) {
            val popped = mutableListOf<SlimeBot>()
            for (bot in slimeBots) {
                if (bot.popped) {
                    popped.add(bot)
                    continue
                }
                bot.phase += dt * 4.5f
                if (bot.attackCooldown > 0f) bot.attackCooldown -= dt
                val dx = playerX - bot.x
                val dz = playerZ - bot.z
                val dist = sqrt(dx * dx + dz * dz).coerceAtLeast(0.01f)
                if (dist > 1.35f) {
                    bot.x += (dx / dist) * bot.speed * dt
                    bot.z += (dz / dist) * bot.speed * dt
                    val targetY = findGroundTop(floor(bot.x).toInt(), floor(bot.z).toInt()).toFloat()
                    bot.y += (targetY - bot.y) * (dt * 8f).coerceAtMost(1f)
                } else if (bot.attackCooldown <= 0f) {
                    bot.attackCooldown = if (bot.kind == BotKind.GOLEM) 2.0f else 1.5f
                    onPlayerDamaged?.invoke(if (bot.kind == BotKind.GOLEM) 16 else 10)
                }
            }
            if (popped.isNotEmpty()) slimeBots.removeAll(popped)
        }

        if (blasterBolts.isNotEmpty()) {
            val spent = mutableListOf<BlasterBolt>()
            for (bolt in blasterBolts) {
                bolt.life -= dt
                bolt.x += bolt.vx * dt
                bolt.y += bolt.vy * dt
                bolt.z += bolt.vz * dt

                var hit = bolt.life <= 0f || floor(bolt.y).toInt() !in 0 until worldSizeY

                if (!hit) {
                    for (bot in slimeBots) {
                        if (bot.popped) continue
                        val hitRadiusSq = if (bot.kind == BotKind.GOLEM) 3.4f else 2.2f
                        val dx = bot.x - bolt.x
                        val dy = (bot.y + 0.85f) - bolt.y
                        val dz = bot.z - bolt.z
                        if (dx * dx + dy * dy + dz * dz < hitRadiusSq) {
                            bot.hp -= bolt.blastPower
                            spawnBurst(bolt.x, bolt.y, bolt.z, bot.colorHex, count = 10)
                            if (bot.hp <= 0) {
                                bot.popped = true
                                spawnBurst(bot.x, bot.y + 0.8f, bot.z, bot.colorHex, count = 20)
                                onBotPopped?.invoke(bot)
                            }
                            hit = true
                            break
                        }
                    }
                }

                if (!hit) {
                    for (drone in targetDrones) {
                        if (drone.popped) continue
                        val dx = drone.x - bolt.x
                        val dy = drone.y - bolt.y
                        val dz = drone.z - bolt.z
                        if (dx * dx + dy * dy + dz * dz < 2.2f) {
                            drone.hp -= bolt.blastPower
                            spawnBurst(bolt.x, bolt.y, bolt.z, bolt.colorHex, count = 10)
                            if (drone.hp <= 0) {
                                drone.popped = true
                                spawnBurst(drone.x, drone.y, drone.z, drone.colorHex, count = 18)
                                onDronePopped?.invoke(drone)
                            }
                            hit = true
                            break
                        }
                    }
                }

                if (!hit) {
                    val bx = floor(bolt.x).toInt()
                    val by = floor(bolt.y).toInt()
                    val bz = floor(bolt.z).toInt()
                    val block = getBlock(bx, by, bz)
                    if (block.isSolid && by > 0) {
                        spawnBurst(bolt.x, bolt.y, bolt.z, bolt.colorHex, count = 10)
                        onBoltBlockHit?.invoke(bx, by, bz, block)
                        editBlock(bx, by, bz, BlockType.AIR, recordUndo = true)
                        if (bolt.blastPower >= 3) {
                            for (dx in -1..1) for (dz in -1..1) {
                                if (dx == 0 && dz == 0) continue
                                if (getBlock(bx + dx, by, bz + dz).isSolid && abs(dx) + abs(dz) == 1) {
                                    val nb = getBlock(bx + dx, by, bz + dz)
                                    onBoltBlockHit?.invoke(bx + dx, by, bz + dz, nb)
                                    editBlock(bx + dx, by, bz + dz, BlockType.AIR, recordUndo = true)
                                }
                            }
                        }
                        hit = true
                    }
                }

                if (hit) spent.add(bolt)
            }
            if (spent.isNotEmpty()) blasterBolts.removeAll(spent)
        }

        val minRoad = 14f
        val maxRoad = worldSizeX - 14f
        for (npc in npcs) {
            npc.phase += dt * 3.2f
            if (npc.kind == NpcKind.CAR) {
                if (abs(sin(npc.yaw)) > 0.7f) {
                    npc.x += npc.speed * dt
                    if (npc.x > maxRoad) npc.x = minRoad
                    if (npc.x < minRoad) npc.x = maxRoad
                } else {
                    npc.z += npc.speed * dt
                    if (npc.z > maxRoad) npc.z = minRoad
                    if (npc.z < minRoad) npc.z = maxRoad
                }
            } else {
                npc.x = npc.baseCoord + sin(npc.phase * 0.25f) * 3.0f
                npc.yaw = cos(npc.phase * 0.25f) * 0.8f
            }
        }
    }

    private fun setBlockAndMarkNeighbors(x: Int, y: Int, z: Int, id: Byte) {
        val cx = Math.floorDiv(x, VoxelChunk.SIZE_X)
        val cz = Math.floorDiv(z, VoxelChunk.SIZE_Z)
        val lx = Math.floorMod(x, VoxelChunk.SIZE_X)
        val lz = Math.floorMod(z, VoxelChunk.SIZE_Z)
        chunks[chunkKey(cx, cz)]?.setLocal(lx, y, lz, id)
        markBorderNeighborsDirty(cx, cz, lx, lz)
    }

    private fun markBorderNeighborsDirty(cx: Int, cz: Int, lx: Int, lz: Int) {
        if (lx == 0) chunks[chunkKey(cx - 1, cz)]?.dirty = true
        if (lx == VoxelChunk.SIZE_X - 1) chunks[chunkKey(cx + 1, cz)]?.dirty = true
        if (lz == 0) chunks[chunkKey(cx, cz - 1)]?.dirty = true
        if (lz == VoxelChunk.SIZE_Z - 1) chunks[chunkKey(cx, cz + 1)]?.dirty = true
    }

    private fun markNeighborChunksDirty(cx: Int, cz: Int) {
        chunks[chunkKey(cx - 1, cz)]?.dirty = true
        chunks[chunkKey(cx + 1, cz)]?.dirty = true
        chunks[chunkKey(cx, cz - 1)]?.dirty = true
        chunks[chunkKey(cx, cz + 1)]?.dirty = true
    }

    fun rebuildDirtyChunks() {
        for (c in chunks.values) {
            if (c.dirty) {
                VoxelChunkMesher.rebuildMesh(c, this)
            }
        }
    }

    /** Dynamic player-centered 32x32 radar map (covers 96x96 blocks around the player!). */
    fun refreshMinimap(centerX: Float = minimapCenterX, centerZ: Float = minimapCenterZ) {
        minimapCenterX = centerX
        minimapCenterZ = centerZ
        val next = IntArray(MINIMAP_RES * MINIMAP_RES)
        val half = MINIMAP_RANGE
        val step = (half * 2f) / MINIMAP_RES
        val startX = centerX - half
        val startZ = centerZ - half
        for (gz in 0 until MINIMAP_RES) {
            val wz = floor(startZ + (gz + 0.5f) * step).toInt()
            for (gx in 0 until MINIMAP_RES) {
                val wx = floor(startX + (gx + 0.5f) * step).toInt()
                var found = 0
                for (wy in worldSizeY - 1 downTo 0) {
                    val id = getBlockId(wx, wy, wz)
                    if (id != 0.toByte()) {
                        found = BlockType.fromId(id).topColor
                        break
                    }
                }
                next[gz * MINIMAP_RES + gx] = found
            }
        }
        minimapColors = next
    }

    fun addStar(x: Float, y: Float, z: Float) {
        collectibles.add(StarCollectible(collectibles.size, x, y, z))
    }

    fun exportDeltaString(): String {
        if (playerEdits.isEmpty()) return ""
        return playerEdits.entries.take(2500).joinToString(";") { "${it.key}=${it.value}" }
    }

    fun applyDeltaString(delta: String, markPendingSave: Boolean = true) {
        delta.split(";").forEach { entry ->
            if (entry.isBlank()) return@forEach
            val parts = entry.split("=")
            if (parts.size != 2) return@forEach
            val coords = parts[0].split(",")
            if (coords.size != 3) return@forEach
            val x = coords[0].toIntOrNull() ?: return@forEach
            val y = coords[1].toIntOrNull() ?: return@forEach
            val z = coords[2].toIntOrNull() ?: return@forEach
            val id = parts[1].toByteOrNull() ?: return@forEach
            recordLoadedEdit(x, y, z, id)
            if (markPendingSave) pendingSaveEdits["$x,$y,$z"] = id
        }
    }

    /** Fast 3D DDA voxel raycast across unlimited X/Z space. */
    fun raycast(
        originX: Float, originY: Float, originZ: Float,
        dirX: Float, dirY: Float, dirZ: Float,
        maxDistance: Float = 20f
    ): RaycastHit? {
        var x = floor(originX).toInt()
        var y = floor(originY).toInt()
        var z = floor(originZ).toInt()

        val stepX = sign(dirX).toInt()
        val stepY = sign(dirY).toInt()
        val stepZ = sign(dirZ).toInt()

        val tDeltaX = if (stepX != 0) abs(1f / dirX) else Float.MAX_VALUE
        val tDeltaY = if (stepY != 0) abs(1f / dirY) else Float.MAX_VALUE
        val tDeltaZ = if (stepZ != 0) abs(1f / dirZ) else Float.MAX_VALUE

        var tMaxX = if (stepX > 0) (x + 1 - originX) * tDeltaX else if (stepX < 0) (originX - x) * tDeltaX else Float.MAX_VALUE
        var tMaxY = if (stepY > 0) (y + 1 - originY) * tDeltaY else if (stepY < 0) (originY - y) * tDeltaY else Float.MAX_VALUE
        var tMaxZ = if (stepZ > 0) (z + 1 - originZ) * tDeltaZ else if (stepZ < 0) (originZ - z) * tDeltaZ else Float.MAX_VALUE

        var prevX = x; var prevY = y; var prevZ = z
        var traveled = 0f

        while (traveled <= maxDistance) {
            if (y in 0 until worldSizeY) {
                val b = getBlock(x, y, z)
                if (b != BlockType.AIR && !b.isLiquid) {
                    return RaycastHit(x, y, z, prevX, prevY, prevZ, b)
                }
            }
            prevX = x; prevY = y; prevZ = z
            if (tMaxX < tMaxY && tMaxX < tMaxZ) {
                traveled = tMaxX
                tMaxX += tDeltaX
                x += stepX
            } else if (tMaxY < tMaxZ) {
                traveled = tMaxY
                tMaxY += tDeltaY
                y += stepY
            } else {
                traveled = tMaxZ
                tMaxZ += tDeltaZ
                z += stepZ
            }
        }
        return null
    }

    companion object {
        const val MINIMAP_RES = 32
        const val MINIMAP_RANGE = 48f

        fun chunkKey(cx: Int, cz: Int): Long =
            (cx.toLong() shl 32) or (cz.toLong() and 0xFFFFFFFFL)
    }
}
