package com.example.engine

import com.example.model.BlockType
import com.example.model.WorldTheme
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/**
 * Massive procedural 128x32x128 voxel world generator for all 7 Vsmart World themes.
 * Includes rich underground/cliff ore veins (Coal, Iron, Copper, Gold, Crystal, Flint),
 * Supply Crates containing mechanical parts, starter Crafting Bench & Forge,
 * sweeping mountain ridges, dense forests, villages, and giant landmarks!
 */
object WorldGenerator {

    fun generate(world: VoxelWorld, theme: WorldTheme, seed: Int) {
        val rng = Random(seed)
        world.collectibles.clear()
        when (theme) {
            WorldTheme.HOME -> buildHomeWorld(world, rng)
            WorldTheme.DREAM_CITY -> buildDreamCity(world, rng)
            WorldTheme.FANTASY -> buildFantasyWorld(world, rng)
            WorldTheme.PET_WORLD -> buildPetWorld(world, rng)
            WorldTheme.ADVENTURE -> buildAdventureWorld(world, rng)
            WorldTheme.RACING -> buildRacingWorld(world, rng)
            WorldTheme.FARM -> buildFarmWorld(world, rng)
        }
        // Scatter ore veins & treasure supply crates across the starter origin area
        scatterOresAndCrates(world, rng)
        // Carve glowing underground crystal caves with lava crystals & treasure crates
        if (theme == WorldTheme.HOME || theme == WorldTheme.FARM || theme == WorldTheme.PET_WORLD || theme == WorldTheme.ADVENTURE) {
            carveCrystalCaves(world, theme, rng)
        }
        // Seamlessly bridge the outer border of origin chunks (0..7) so frontier chunks connect without drops
        smoothOriginEdges(world, theme, seed)
    }

    /** Deterministic pseudo-random float in [0, 1) for infinite world coordinates. */
    private fun hash2(x: Int, z: Int, seed: Int): Float {
        var h = x * 374761393 + z * 668265263 + seed * 1442695041
        h = (h xor (h ushr 13)) * 1274126177
        return ((h xor (h ushr 16)) and 0x7FFFFFFF) / 2147483647f
    }

    private fun sampleTerrainHeight(wx: Int, wz: Int, theme: WorldTheme, seed: Int): Int {
        val s = (seed % 997) * 0.13f
        val x = wx.toFloat() + s
        val z = wz.toFloat() - s
        val base = when (theme) {
            WorldTheme.DREAM_CITY -> 6
            WorldTheme.RACING -> 6
            WorldTheme.FARM -> 7
            WorldTheme.PET_WORLD -> 7
            WorldTheme.FANTASY -> 8
            WorldTheme.ADVENTURE -> 8
            WorldTheme.HOME -> 8
        }
        val amp = when (theme) {
            WorldTheme.DREAM_CITY, WorldTheme.RACING -> 1.8f
            WorldTheme.FARM, WorldTheme.PET_WORLD -> 3.0f
            else -> 5.2f
        }
        val n1 = sin(x * 0.042f) * cos(z * 0.042f) * amp
        val n2 = sin((x + z) * 0.023f) * (amp * 0.65f)
        val n3 = cos((x - z) * 0.095f) * 1.4f
        return (base + (n1 + n2 + n3).toInt()).coerceIn(4, 21)
    }

    /** Fill outer border gaps of the 0..127 origin region so players walk smoothly into infinite terrain. */
    private fun smoothOriginEdges(w: VoxelWorld, theme: WorldTheme, seed: Int) {
        val margin = 8
        for (x in 0 until 128) {
            for (z in 0 until 128) {
                val onBorder = x < margin || x >= 128 - margin || z < margin || z >= 128 - margin
                if (!onBorder) continue
                if (w.getBlockId(x, 6, z) != 0.toByte() || w.getBlockId(x, 5, z) != 0.toByte()) continue
                val topY = sampleTerrainHeight(x, z, theme, seed)
                val waterLevel = 7
                for (y in 2..topY) {
                    val b = when {
                        y <= 4 -> BlockType.STONE
                        y == topY -> if (topY <= waterLevel) BlockType.SAND else BlockType.GRASS
                        y >= topY - 2 -> BlockType.DIRT
                        else -> BlockType.STONE
                    }
                    w.setBlockRaw(x, y, z, b.id)
                }
                if (topY < waterLevel) {
                    for (y in (topY + 1)..waterLevel) {
                        w.setBlockRaw(x, y, z, BlockType.WATER.id)
                    }
                }
            }
        }
    }

    /**
     * Deterministically generates ANY chunk (cx, cz) across an UNLIMITED world!
     * Supports negative and positive coordinates cleanly with seamless borders.
     */
    fun generateInfiniteChunk(chunk: VoxelChunk, theme: WorldTheme, seed: Int) {
        val ox = chunk.chunkX * VoxelChunk.SIZE_X
        val oz = chunk.chunkZ * VoxelChunk.SIZE_Z
        val chunkSeed = (chunk.chunkX * 73856093) xor (chunk.chunkZ * 19349663) xor (seed * 83492791)
        val rng = Random(chunkSeed)
        val waterLevel = 7

        // Biome flavor varies smoothly over large regions (every ~80 blocks)
        val biomeVal = sin((ox + 8) * 0.015f + seed * 0.07f) * cos((oz + 8) * 0.015f)
        val isSnowBiome = biomeVal > 0.58f && theme != WorldTheme.DREAM_CITY
        val isCherryBiome = biomeVal < -0.45f || theme == WorldTheme.FANTASY
        val isDesertBiome = theme == WorldTheme.ADVENTURE && biomeVal in -0.25f..0.25f

        for (lx in 0 until VoxelChunk.SIZE_X) {
            for (lz in 0 until VoxelChunk.SIZE_Z) {
                val wx = ox + lx
                val wz = oz + lz
                val topY = sampleTerrainHeight(wx, wz, theme, seed)

                // Bedrock-like floor at y=0..1 so nobody ever falls out of the world!
                chunk.setLocal(lx, 0, lz, BlockType.STONE.id)
                chunk.setLocal(lx, 1, lz, BlockType.STONE.id)

                val onCityRoad = theme == WorldTheme.DREAM_CITY &&
                    (Math.floorMod(wx, 32) in 0..4 || Math.floorMod(wz, 32) in 0..4)
                val onRaceRoad = theme == WorldTheme.RACING &&
                    (Math.floorMod(wx, 48) in 0..6 || Math.floorMod(wz, 48) in 0..6)

                for (y in 2..topY) {
                    val block = when {
                        y == topY && onCityRoad -> if (Math.floorMod(wx, 32) == 2 || Math.floorMod(wz, 32) == 2) BlockType.ROAD_STRIPE else BlockType.ASPHALT
                        y == topY && onRaceRoad -> if (Math.floorMod(wx + wz, 14) == 0) BlockType.TURBO_ORANGE else BlockType.ASPHALT
                        y == topY -> when {
                            topY <= waterLevel && !onCityRoad && !onRaceRoad -> BlockType.SAND
                            isDesertBiome -> BlockType.SAND
                            isSnowBiome || topY >= 17 -> BlockType.SNOW
                            topY >= 14 -> BlockType.STONE
                            else -> BlockType.GRASS
                        }
                        y >= topY - 2 && !isDesertBiome -> BlockType.DIRT
                        y >= topY - 2 && isDesertBiome -> BlockType.SAND
                        else -> {
                            // Rich underground ore veins & glowing crystal pockets
                            val oreRoll = hash2(wx + y * 13, wz - y * 7, seed)
                            when {
                                y in 3..5 && oreRoll > 0.965f -> BlockType.CRYSTAL_ORE
                                y in 3..7 && oreRoll > 0.935f -> BlockType.GOLD_ORE
                                y in 3..10 && oreRoll > 0.895f -> BlockType.IRON_ORE
                                oreRoll > 0.865f -> BlockType.COPPER_ORE
                                oreRoll > 0.825f -> BlockType.COAL_ORE
                                oreRoll < 0.03f && y <= 5 -> BlockType.LAVA_CRYSTAL
                                oreRoll < 0.06f && y >= 4 -> BlockType.GLOWSTONE
                                else -> BlockType.STONE
                            }
                        }
                    }
                    chunk.setLocal(lx, y, lz, block.id)
                }

                // Fill water in low basins
                if (topY < waterLevel && !onCityRoad && !onRaceRoad) {
                    for (y in (topY + 1)..waterLevel) {
                        chunk.setLocal(lx, y, lz, BlockType.WATER.id)
                    }
                } else if (topY < 14 && !onCityRoad && !onRaceRoad) {
                    // Flowers, wheat patches & wild crystals on open ground
                    val decorRoll = hash2(wx, wz, seed + 17)
                    if (decorRoll > 0.945f) {
                        val flower = when {
                            theme == WorldTheme.FARM -> BlockType.WHEAT
                            decorRoll > 0.975f -> BlockType.FLOWER_SUN
                            else -> BlockType.FLOWER_CORAL
                        }
                        chunk.setLocal(lx, topY + 1, lz, flower.id)
                    } else if (decorRoll < 0.008f) {
                        chunk.setLocal(lx, topY + 1, lz, BlockType.METAL_CRATE.id)
                    } else if (decorRoll in 0.008f..0.011f) {
                        chunk.setLocal(lx, topY + 1, lz, BlockType.CHEST_BLOCK.id)
                    }
                }
            }
        }

        // Place safe trees strictly inside the chunk so foliage never clips across borders
        val treeCount = when (theme) {
            WorldTheme.DREAM_CITY -> 1
            WorldTheme.RACING -> 1
            else -> 2
        }
        repeat(treeCount) {
            val tx = rng.nextInt(3, VoxelChunk.SIZE_X - 3)
            val tz = rng.nextInt(3, VoxelChunk.SIZE_Z - 3)
            val wx = ox + tx
            val wz = oz + tz
            val gy = sampleTerrainHeight(wx, wz, theme, seed)
            val ground = BlockType.fromId(chunk.getLocal(tx, gy, tz))
            if ((ground == BlockType.GRASS || ground == BlockType.SNOW) && gy in 7..16 && gy + 7 < VoxelChunk.SIZE_Y) {
                for (y in (gy + 1)..(gy + 4)) chunk.setLocal(tx, y, tz, BlockType.OAK_LOG.id)
                val leaf = if (isCherryBiome) BlockType.CHERRY_LEAVES else BlockType.OAK_LEAVES
                for (dy in 3..5) {
                    val r = if (dy == 5) 1 else 2
                    for (dx in -r..r) for (dz in -r..r) {
                        if (abs(dx) == r && abs(dz) == r && dy == 4) continue
                        if (dx == 0 && dz == 0 && dy == 3) continue
                        chunk.setLocal(tx + dx, gy + dy, tz + dz, leaf.id)
                    }
                }
                chunk.setLocal(tx, gy + 6, tz, leaf.id)
            }
        }

        // Dream City frontier mini towers / Fantasy floating islands
        if (theme == WorldTheme.DREAM_CITY && rng.nextInt(3) == 0) {
            val bx = 6
            val bz = 6
            val by = sampleTerrainHeight(ox + bx, oz + bz, theme, seed) + 1
            val h = rng.nextInt(5, 11)
            val wall = if (rng.nextBoolean()) BlockType.CREAM_WALL else BlockType.LAVENDER_CASTLE
            for (dx in 0..4) for (dz in 0..4) for (dy in 0 until h) {
                val edge = dx == 0 || dx == 4 || dz == 0 || dz == 4
                if (!edge) continue
                val isWin = dy > 0 && dy % 2 == 1 && (dx == 2 || dz == 2)
                if (by + dy < VoxelChunk.SIZE_Y) {
                    chunk.setLocal(bx + dx, by + dy, bz + dz, (if (isWin) BlockType.GLASS else wall).id)
                }
            }
            if (by + h < VoxelChunk.SIZE_Y) {
                for (dx in 0..4) for (dz in 0..4) chunk.setLocal(bx + dx, by + h, bz + dz, BlockType.ROOF_BLUE.id)
            }
        } else if (theme == WorldTheme.FANTASY && rng.nextInt(4) == 0) {
            val fy = rng.nextInt(19, 25)
            for (dx in -2..2) for (dz in -2..2) {
                if (dx * dx + dz * dz <= 5) {
                    chunk.setLocal(8 + dx, fy, 8 + dz, BlockType.RAINBOW_MINT.id)
                    chunk.setLocal(8 + dx, fy - 1, 8 + dz, BlockType.STONE.id)
                }
            }
            chunk.setLocal(8, fy + 1, 8, BlockType.CRYSTAL_ORE.id)
        }

        chunk.dirty = true
    }

    private fun buildHomeWorld(w: VoxelWorld, rng: Random) {
        val cx = 64
        val cz = 64
        for (x in 6 until 122) {
            for (z in 6 until 122) {
                val dx = (x - cx) / 56f
                val dz = (z - cz) / 56f
                val dist = sqrt(dx * dx + dz * dz)
                val wobble = sin(x * 0.08f) * 0.09f + cos(z * 0.09f) * 0.09f
                if (dist + wobble > 1.0f) continue

                val ridge = if (dist > 0.62f) ((dist - 0.62f) * 24f).toInt() else 0
                val hill = (sin(x * 0.09f) * cos(z * 0.09f) * 3.0f +
                        sin((x + z) * 0.05f) * 2.0f +
                        cos((x - z) * 0.14f) * 1.1f).toInt()
                val topY = (9 + hill + ridge).coerceIn(6, 22)
                val bottomY = 2

                // Twin crystal lakes
                val p1 = (x - 84f) * (x - 84f) + (z - 76f) * (z - 76f) < 130f
                val p2 = (x - 42f) * (x - 42f) + (z - 86f) * (z - 86f) < 85f
                val inPond = p1 || p2

                for (y in bottomY..topY) {
                    val block = when {
                        y <= 5 -> BlockType.STONE
                        y == topY -> when {
                            inPond -> BlockType.SAND
                            y >= 19 -> BlockType.SNOW
                            y >= 15 -> BlockType.STONE
                            else -> BlockType.GRASS
                        }
                        y >= topY - 2 -> BlockType.DIRT
                        else -> BlockType.STONE
                    }
                    w.setBlockRaw(x, y, z, block.id)
                }

                if (inPond) {
                    for (y in (topY - 2)..8) {
                        w.setBlockRaw(x, y, z, BlockType.WATER.id)
                    }
                    if (topY > 8) {
                        w.setBlockRaw(x, topY, z, BlockType.WATER.id)
                        w.setBlockRaw(x, topY - 1, z, BlockType.SAND.id)
                    }
                } else if (topY < 15 && rng.nextInt(26) == 0 && (abs(x - 64) > 10 || abs(z - 64) > 10)) {
                    val flower = if (rng.nextBoolean()) BlockType.FLOWER_CORAL else BlockType.FLOWER_SUN
                    w.setBlockRaw(x, topY + 1, z, flower.id)
                }
            }
        }

        // Central Spawn Plaza + Cottage + Starter Workshop (Craft Bench & Forge!)
        flattenPad(w, 54, 52, 74, 70, 10, BlockType.GRASS)
        buildHouse(w, 56, 11, 54, 9, 7, BlockType.CREAM_WALL, BlockType.ROOF_BLUE)

        // Starter Crafting Workshop right outside the front door
        w.setBlockRaw(67, 11, 61, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(68, 11, 61, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(69, 11, 61, BlockType.CHEST_BLOCK.id)
        w.setBlockRaw(70, 11, 61, BlockType.METAL_CRATE.id)
        w.setBlockRaw(67, 11, 62, BlockType.LANTERN.id)
        // Cozy starter Bed inside personal cottage
        w.setBlockRaw(58, 11, 56, BlockType.BED_BLOCK.id)
        w.setBlockRaw(59, 11, 56, BlockType.BED_BLOCK.id)
        w.setBlockRaw(58, 11, 58, BlockType.CHEST_BLOCK.id)

        // Mining quarry hill with exposed ores near spawn so players can gather right away!
        for (x in 76..86) for (z in 48..58) {
            for (y in 9..13) {
                if (x == 76 || x == 86 || z == 48 || z == 58 || y == 9) {
                    val b = when (rng.nextInt(10)) {
                        0, 1 -> BlockType.COAL_ORE
                        2 -> BlockType.COPPER_ORE
                        3 -> BlockType.IRON_ORE
                        4 -> BlockType.FLINT_STONE
                        else -> BlockType.STONE
                    }
                    w.setBlockRaw(x, y, z, b.id)
                }
            }
        }
        w.setBlockRaw(81, 10, 53, BlockType.METAL_CRATE.id)
        w.setBlockRaw(80, 10, 54, BlockType.GOLD_ORE.id)
        w.setBlockRaw(82, 10, 54, BlockType.CRYSTAL_ORE.id)

        // Distant Village Outpost (North-West)
        flattenPad(w, 30, 30, 46, 44, 10, BlockType.PATH_STONE)
        buildHouse(w, 32, 11, 32, 7, 6, BlockType.WOOD_PLANKS, BlockType.ROOF_CORAL)
        buildHouse(w, 40, 11, 33, 6, 5, BlockType.CREAM_WALL, BlockType.ROOF_BLUE)

        // Watchtower (North-East)
        flattenPad(w, 88, 28, 96, 36, 12, BlockType.PATH_STONE)
        for (y in 13..22) for (x in 90..94) for (z in 30..34) {
            if (x == 90 || x == 94 || z == 30 || z == 34) {
                w.setBlockRaw(x, y, z, BlockType.LAVENDER_CASTLE.id)
            }
        }
        w.setBlockRaw(92, 23, 32, BlockType.CRYSTAL_TEAL.id)

        // Stepping stone garden paths
        for (i in 0..24) {
            setSurfaceBlock(w, 63 + (i % 2), 62 + i, BlockType.PATH_STONE)
            setSurfaceBlock(w, 64 + i, 64, BlockType.PATH_STONE)
            setSurfaceBlock(w, 64 - i, 64, BlockType.PATH_STONE)
        }

        // Mini glowing portal gate on western terrace
        flattenPad(w, 38, 60, 46, 68, 10, BlockType.PATH_STONE)
        for (y in 11..16) {
            w.setBlockRaw(40, y, 64, BlockType.CRYSTAL_TEAL.id)
            w.setBlockRaw(44, y, 64, BlockType.CRYSTAL_TEAL.id)
        }
        for (x in 40..44) w.setBlockRaw(x, 16, 64, BlockType.GOLD_BLOCK.id)

        // Lake dock
        for (z in 69..76) {
            w.setBlockRaw(76, 10, z, BlockType.WOOD_PLANKS.id)
            w.setBlockRaw(77, 10, z, BlockType.WOOD_PLANKS.id)
        }
        w.setBlockRaw(76, 11, 76, BlockType.LANTERN.id)

        // Lush forest groves (lots of trees to chop for Wood & Sticks!)
        val treeSpots = listOf(
            50 to 52, 72 to 46, 48 to 72, 92 to 64, 34 to 54, 48 to 38,
            78 to 88, 56 to 96, 26 to 76, 98 to 82, 82 to 26, 62 to 32,
            24 to 48, 102 to 54, 44 to 102, 70 to 104, 36 to 88, 94 to 46,
            60 to 18, 108 to 70, 18 to 68, 72 to 24, 52 to 22, 86 to 96
        )
        treeSpots.forEachIndexed { idx, (tx, tz) ->
            placeTree(w, tx, tz, isCherry = idx % 3 == 0)
        }

        // Collectible golden stars spread across the huge island
        w.addStar(42.5f, 12.6f, 64.5f)
        w.addStar(76.5f, 12.0f, 75.5f)
        w.addStar(60.5f, 12.6f, 50.5f)
        w.addStar(92.5f, 24.4f, 32.5f)
        w.addStar(35.5f, 12.6f, 39.5f)
        w.addStar(81.5f, 11.8f, 52.5f)
        w.addStar(64.5f, 13.0f, 96.5f)

        w.spawnX = 63.5f
        w.spawnY = 12.0f
        w.spawnZ = 65.5f
    }

    private fun buildDreamCity(w: VoxelWorld, rng: Random) {
        val mid = 64
        for (x in 8 until 120) {
            for (z in 8 until 120) {
                w.setBlockRaw(x, 3, z, BlockType.STONE.id)
                w.setBlockRaw(x, 4, z, BlockType.STONE.id)
                w.setBlockRaw(x, 5, z, BlockType.DIRT.id)
                val onMainRoad = x in (mid - 4)..(mid + 4) || z in (mid - 4)..(mid + 4)
                val onRingRoad = ((x in 28..33 || x in 94..99) && z in 28..99) ||
                        ((z in 28..33 || z in 94..99) && x in 28..99)
                val isLine = ((x == mid && z % 4 != 0 && !((z in (mid - 4)..(mid + 4)))) ||
                        (z == mid && x % 4 != 0 && !((x in (mid - 4)..(mid + 4)))))
                val block = when {
                    isLine -> BlockType.ROAD_STRIPE
                    onMainRoad || onRingRoad -> BlockType.ASPHALT
                    x in (mid - 6)..(mid + 6) || z in (mid - 6)..(mid + 6) -> BlockType.PATH_STONE
                    else -> BlockType.GRASS
                }
                w.setBlockRaw(x, 6, z, block.id)
            }
        }
        // Central Grand Plaza Fountain
        for (x in 38..52) for (z in 38..52) w.setBlockRaw(x, 6, z, BlockType.PATH_STONE.id)
        for (x in 42..48) for (z in 42..48) w.setBlockRaw(x, 7, z, BlockType.STONE.id)
        for (x in 43..47) for (z in 43..47) w.setBlockRaw(x, 7, z, BlockType.WATER.id)
        for (y in 8..11) w.setBlockRaw(45, y, 45, BlockType.CRYSTAL_TEAL.id)
        w.setBlockRaw(45, 12, 45, BlockType.WATER.id)

        // Multi-story Skyscrapers, Shops & Houses across all 4 city districts
        buildHouse(w, 72, 7, 38, 12, 10, BlockType.CREAM_WALL, BlockType.ROOF_CORAL, floors = 3)
        buildHouse(w, 74, 7, 74, 14, 12, BlockType.LAVENDER_CASTLE, BlockType.ROOF_BLUE, floors = 3)
        buildHouse(w, 38, 7, 74, 12, 10, BlockType.WOOD_PLANKS, BlockType.ROOF_CORAL, floors = 2)
        buildHouse(w, 102, 7, 40, 10, 10, BlockType.BRICK, BlockType.GOLD_BLOCK, floors = 3)
        buildHouse(w, 14, 7, 40, 10, 10, BlockType.CREAM_WALL, BlockType.ROOF_BLUE, floors = 2)
        buildHouse(w, 40, 7, 14, 10, 10, BlockType.BRICK, BlockType.ROOF_CORAL, floors = 2)
        buildHouse(w, 74, 7, 14, 10, 10, BlockType.LAVENDER_CASTLE, BlockType.GOLD_BLOCK, floors = 2)
        buildHouse(w, 14, 7, 74, 10, 10, BlockType.WOOD_PLANKS, BlockType.ROOF_BLUE, floors = 2)

        // Workshop bench in city plaza
        w.setBlockRaw(57, 7, 57, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(58, 7, 57, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(59, 7, 57, BlockType.METAL_CRATE.id)

        // Boulevard trees & glowing lamps
        for (i in listOf(22, 48, 78, 106)) {
            placeTree(w, i, 56, isCherry = i % 2 == 0)
            placeTree(w, i, 72, isCherry = i % 4 == 0)
        }
        for (c in listOf(58 to 58, 70 to 58, 58 to 70, 70 to 70)) {
            w.setBlockRaw(c.first, 7, c.second, BlockType.OAK_LOG.id)
            w.setBlockRaw(c.first, 8, c.second, BlockType.OAK_LOG.id)
            w.setBlockRaw(c.first, 9, c.second, BlockType.LANTERN.id)
        }

        w.addStar(45.5f, 13.5f, 45.5f)
        w.addStar(64.5f, 8.6f, 22.5f)
        w.addStar(78.5f, 8.6f, 64.5f)
        w.addStar(64.5f, 8.6f, 104.5f)
        w.addStar(22.5f, 8.6f, 64.5f)
        w.addStar(106.5f, 8.6f, 45.5f)

        w.spawnX = 64.5f
        w.spawnY = 8.0f
        w.spawnZ = 64.5f
    }

    private fun buildFantasyWorld(w: VoxelWorld, rng: Random) {
        floatingIsland(w, 64, 64, 24, 12, BlockType.GRASS, BlockType.LAVENDER_CASTLE)
        floatingIsland(w, 26, 34, 13, 15, BlockType.SNOW, BlockType.STONE)
        floatingIsland(w, 102, 34, 13, 14, BlockType.RAINBOW_MINT, BlockType.STONE)
        floatingIsland(w, 28, 94, 13, 12, BlockType.GRASS, BlockType.DIRT)
        floatingIsland(w, 100, 94, 13, 14, BlockType.GRASS, BlockType.DIRT)

        buildCastle(w, 56, 13, 54)
        w.setBlockRaw(64, 13, 72, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(65, 13, 72, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(66, 13, 72, BlockType.METAL_CRATE.id)

        buildBridge(w, 44, 13, 50, 34, 15, 42, BlockType.CHERRY_LEAVES)
        buildBridge(w, 84, 13, 50, 94, 14, 42, BlockType.CRYSTAL_TEAL)
        buildBridge(w, 48, 13, 80, 36, 12, 88, BlockType.RAINBOW_MINT)
        buildBridge(w, 80, 13, 80, 92, 14, 88, BlockType.GOLD_BLOCK)

        for (y in 16..22) w.setBlockRaw(26, y, 34, BlockType.CRYSTAL_ORE.id)
        for (y in 15..21) w.setBlockRaw(102, y, 34, BlockType.CRYSTAL_ORE.id)
        for (t in listOf(24 to 92, 32 to 98, 98 to 92, 104 to 96, 52 to 68, 76 to 68)) {
            placeTree(w, t.first, t.second, isCherry = true)
        }
        w.setBlockRaw(64, 13, 78, BlockType.TRAMPOLINE.id)

        w.addStar(64.5f, 22.0f, 60.5f)
        w.addStar(26.5f, 23.5f, 34.5f)
        w.addStar(102.5f, 22.5f, 34.5f)
        w.addStar(28.5f, 14.5f, 94.5f)
        w.addStar(100.5f, 16.5f, 94.5f)

        w.spawnX = 64.5f
        w.spawnY = 14.0f
        w.spawnZ = 75.5f
    }

    private fun buildPetWorld(w: VoxelWorld, rng: Random) {
        for (x in 12 until 116) for (z in 12 until 116) {
            val dx = (x - 64) / 50f
            val dz = (z - 64) / 50f
            if (dx * dx + dz * dz > 1.0f) continue
            w.setBlockRaw(x, 3, z, BlockType.STONE.id)
            w.setBlockRaw(x, 4, z, BlockType.STONE.id)
            w.setBlockRaw(x, 5, z, BlockType.DIRT.id)
            w.setBlockRaw(x, 6, z, BlockType.GRASS.id)
            if (rng.nextInt(18) == 0) {
                w.setBlockRaw(x, 7, z, (if (rng.nextBoolean()) BlockType.FLOWER_CORAL else BlockType.FLOWER_SUN).id)
            }
        }
        buildHouse(w, 38, 7, 38, 8, 7, BlockType.WOOD_PLANKS, BlockType.ROOF_CORAL)
        buildHouse(w, 82, 7, 38, 8, 7, BlockType.WHITE_WOOL, BlockType.ROOF_BLUE)
        buildHouse(w, 40, 7, 80, 8, 7, BlockType.CREAM_WALL, BlockType.GOLD_BLOCK)
        buildHouse(w, 80, 7, 80, 8, 7, BlockType.LAVENDER_CASTLE, BlockType.ROOF_CORAL)

        w.setBlockRaw(62, 7, 60, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(63, 7, 60, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(64, 7, 60, BlockType.METAL_CRATE.id)

        for (x in 68..84) for (z in 58..74) {
            val d = (x - 76f) * (x - 76f) + (z - 66f) * (z - 66f)
            if (d < 49f) {
                w.setBlockRaw(x, 5, z, BlockType.SAND.id)
                w.setBlockRaw(x, 6, z, BlockType.WATER.id)
            }
        }
        for (x in 56..60) for (z in 48..52) w.setBlockRaw(x, 6, z, BlockType.TRAMPOLINE.id)

        for (t in listOf(48 to 32, 84 to 58, 28 to 64, 96 to 62, 54 to 98, 72 to 26, 30 to 44)) {
            placeTree(w, t.first, t.second, isCherry = t.first % 2 == 0)
        }

        w.addStar(58.5f, 9.5f, 50.5f)
        w.addStar(42.5f, 12.2f, 41.5f)
        w.addStar(86.5f, 12.2f, 41.5f)
        w.addStar(76.5f, 8.2f, 66.5f)
        w.addStar(44.5f, 12.2f, 83.5f)

        w.spawnX = 62.5f
        w.spawnY = 8.0f
        w.spawnZ = 64.5f
    }

    private fun buildAdventureWorld(w: VoxelWorld, rng: Random) {
        floatingIsland(w, 34, 90, 14, 7, BlockType.GRASS, BlockType.DIRT)
        w.setBlockRaw(34, 8, 86, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(35, 8, 86, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(36, 8, 86, BlockType.METAL_CRATE.id)
        val steps = listOf(
            Triple(44, 8, 80), Triple(52, 9, 72), Triple(58, 10, 64),
            Triple(50, 11, 52), Triple(62, 12, 44), Triple(74, 13, 42),
            Triple(84, 14, 52), Triple(90, 15, 64), Triple(92, 16, 76)
        )
        steps.forEachIndexed { idx, (sx, sy, sz) ->
            val top = when {
                idx % 3 == 0 -> BlockType.TRAMPOLINE
                idx % 3 == 1 -> BlockType.GOLD_BLOCK
                else -> BlockType.WOOD_PLANKS
            }
            for (dx in -3..3) for (dz in -3..3) {
                w.setBlockRaw(sx + dx, sy - 1, sz + dz, BlockType.STONE.id)
                w.setBlockRaw(sx + dx, sy, sz + dz, if (dx == 0 && dz == 0) top.id else BlockType.GRASS.id)
            }
            if (idx % 2 == 1) w.addStar(sx + 0.5f, sy + 1.8f, sz + 0.5f)
        }
        floatingIsland(w, 92, 88, 14, 17, BlockType.SNOW, BlockType.STONE)
        for (y in 18..21) w.setBlockRaw(92, y, 88, BlockType.GOLD_BLOCK.id)
        w.setBlockRaw(92, 22, 88, BlockType.CRYSTAL_ORE.id)
        w.addStar(92.5f, 23.8f, 88.5f)

        // Bonus crystal island
        floatingIsland(w, 28, 32, 12, 14, BlockType.RAINBOW_MINT, BlockType.STONE)
        w.setBlockRaw(28, 15, 32, BlockType.METAL_CRATE.id)
        w.setBlockRaw(29, 15, 32, BlockType.CRYSTAL_ORE.id)

        placeTree(w, 28, 92, isCherry = false)
        placeTree(w, 40, 94, isCherry = true)
        w.spawnX = 34.5f
        w.spawnY = 9.0f
        w.spawnZ = 90.5f
    }

    private fun buildRacingWorld(w: VoxelWorld, rng: Random) {
        for (x in 8 until 120) for (z in 8 until 120) {
            w.setBlockRaw(x, 3, z, BlockType.STONE.id)
            w.setBlockRaw(x, 4, z, BlockType.STONE.id)
            w.setBlockRaw(x, 5, z, BlockType.DIRT.id)
            val onOuter = x in 20..108 && z in 20..108
            val onInner = x in 34..94 && z in 34..94
            val isTrack = onOuter && !onInner
            val isStart = isTrack && x in 61..65 && z in 94..108
            val isBoost = isTrack && ((z in 24..28 && x in 46..50) || (x in 98..102 && z in 58..62) || (x in 24..28 && z in 62..66))
            val block = when {
                isStart -> if ((x + z) % 2 == 0) BlockType.CHECKER else BlockType.WHITE_WOOL
                isBoost -> BlockType.TURBO_ORANGE
                isTrack -> BlockType.ASPHALT
                else -> BlockType.GRASS
            }
            w.setBlockRaw(x, 6, z, block.id)
        }
        w.setBlockRaw(62, 7, 88, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(64, 7, 88, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(66, 7, 88, BlockType.METAL_CRATE.id)

        // Checkpoints & grand arches
        buildArch(w, 63, 7, 20, 34, alongZ = true, BlockType.ROOF_BLUE)
        buildArch(w, 20, 7, 63, 77, alongZ = false, BlockType.CRYSTAL_TEAL)
        buildArch(w, 94, 7, 63, 77, alongZ = false, BlockType.ROOF_CORAL)
        for (t in listOf(50 to 50, 78 to 50, 50 to 78, 78 to 78, 64 to 64)) {
            placeTree(w, t.first, t.second, isCherry = t.first == 64)
        }

        w.addStar(63.5f, 8.6f, 102.5f)
        w.addStar(25.5f, 8.6f, 63.5f)
        w.addStar(63.5f, 8.6f, 25.5f)
        w.addStar(102.5f, 8.6f, 63.5f)
        w.addStar(64.5f, 10.6f, 64.5f)

        w.spawnX = 56.5f
        w.spawnY = 8.0f
        w.spawnZ = 102.5f
    }

    private fun buildFarmWorld(w: VoxelWorld, rng: Random) {
        for (x in 8 until 120) for (z in 8 until 120) {
            w.setBlockRaw(x, 3, z, BlockType.STONE.id)
            w.setBlockRaw(x, 4, z, BlockType.STONE.id)
            w.setBlockRaw(x, 5, z, BlockType.DIRT.id)
            w.setBlockRaw(x, 6, z, BlockType.GRASS.id)
        }
        buildHouse(w, 34, 7, 34, 14, 10, BlockType.BARN_RED, BlockType.ROOF_CORAL, floors = 2)
        buildHouse(w, 84, 7, 36, 10, 8, BlockType.CREAM_WALL, BlockType.ROOF_BLUE)

        w.setBlockRaw(60, 7, 60, BlockType.CRAFT_TABLE.id)
        w.setBlockRaw(61, 7, 60, BlockType.FURNACE_BLOCK.id)
        w.setBlockRaw(62, 7, 60, BlockType.METAL_CRATE.id)

        // Huge golden wheat fields with twin irrigation canals
        for (x in 64..102) for (z in 48..94) {
            if (x == 76 || x == 90) {
                w.setBlockRaw(x, 6, z, BlockType.WATER.id)
                w.setBlockRaw(x, 5, z, BlockType.SAND.id)
            } else if (x % 2 == 0) {
                w.setBlockRaw(x, 6, z, BlockType.DIRT.id)
                w.setBlockRaw(x, 7, z, BlockType.WHEAT.id)
            } else {
                w.setBlockRaw(x, 6, z, BlockType.PATH_STONE.id)
            }
        }
        for (x in 63..103) {
            w.setBlockRaw(x, 7, 47, BlockType.WOOD_FENCE.id)
            w.setBlockRaw(x, 7, 95, BlockType.WOOD_FENCE.id)
        }
        for (t in listOf(22 to 54, 48 to 24, 96 to 22, 24 to 92, 52 to 98, 108 to 64)) {
            placeTree(w, t.first, t.second, isCherry = t.first % 3 == 0)
        }

        w.addStar(76.5f, 8.8f, 65.5f)
        w.addStar(41.5f, 16.5f, 39.5f)
        w.addStar(90.5f, 9.0f, 84.5f)
        w.addStar(89.5f, 12.5f, 40.5f)
        w.addStar(24.5f, 10.5f, 92.5f)

        w.spawnX = 56.5f
        w.spawnY = 8.0f
        w.spawnZ = 64.5f
    }

    /** Scatter ore clusters and surface Supply Crates across the giant world so players can mine & craft tools + Blasters! */
    private fun scatterOresAndCrates(w: VoxelWorld, rng: Random) {
        val sx = w.worldSizeX
        val sz = w.worldSizeZ

        // 1. Subterranean & hillside ore veins
        for (i in 0 until 260) {
            val ox = rng.nextInt(12, sx - 12)
            val oz = rng.nextInt(12, sz - 12)
            val oy = rng.nextInt(3, 14)
            if (w.getBlock(ox, oy, oz) != BlockType.STONE) continue
            val roll = rng.nextInt(100)
            val ore = when {
                roll < 28 -> BlockType.COAL_ORE
                roll < 52 -> BlockType.COPPER_ORE
                roll < 72 -> BlockType.IRON_ORE
                roll < 84 -> BlockType.FLINT_STONE
                roll < 93 -> BlockType.GOLD_ORE
                else -> BlockType.CRYSTAL_ORE
            }
            for (k in 0..3) {
                val tx = ox + rng.nextInt(-1, 2)
                val ty = (oy + rng.nextInt(-1, 2)).coerceIn(2, 20)
                val tz = oz + rng.nextInt(-1, 2)
                if (w.getBlock(tx, ty, tz) == BlockType.STONE) {
                    w.setBlockRaw(tx, ty, tz, ore.id)
                }
            }
        }

        // 2. Visible surface rock outcrops with ores + Supply Crates for instant discovery!
        for (i in 0 until 26) {
            val rx = rng.nextInt(18, sx - 18)
            val rz = rng.nextInt(18, sz - 18)
            var gy = -1
            for (y in 26 downTo 5) {
                val b = w.getBlock(rx, y, rz)
                if (b == BlockType.GRASS || b == BlockType.SAND || b == BlockType.STONE || b == BlockType.SNOW || b == BlockType.PATH_STONE) {
                    gy = y
                    break
                }
            }
            if (gy < 5) continue
            if (i % 3 == 0) {
                w.setBlockRaw(rx, gy + 1, rz, BlockType.METAL_CRATE.id)
            } else {
                val ore = when (i % 5) {
                    0 -> BlockType.CRYSTAL_ORE
                    1 -> BlockType.IRON_ORE
                    2 -> BlockType.COPPER_ORE
                    3 -> BlockType.GOLD_ORE
                    else -> BlockType.COAL_ORE
                }
                w.setBlockRaw(rx, gy + 1, rz, ore.id)
                w.setBlockRaw(rx + 1, gy + 1, rz, BlockType.STONE.id)
                w.setBlockRaw(rx, gy + 1, rz + 1, BlockType.FLINT_STONE.id)
            }
        }
    }

    /** Carve scenic glowing underground crystal caverns with glowstone, lava crystals & loot crates. */
    private fun carveCrystalCaves(w: VoxelWorld, theme: WorldTheme, rng: Random) {
        val chambers = listOf(
            Triple(50, 5, 80) to 5,
            Triple(86, 5, 42) to 5,
            Triple(36, 5, 46) to 4,
            Triple(78, 5, 92) to 5
        )
        for ((center, rad) in chambers) {
            val (cx, cy, cz) = center
            for (x in (cx - rad)..(cx + rad)) {
                for (z in (cz - rad)..(cz + rad)) {
                    for (y in (cy - 2)..(cy + 3)) {
                        if (!w.isInBounds(x, y, z) || y < 2) continue
                        val dx = (x - cx).toFloat() / rad
                        val dy = (y - cy).toFloat() / 2.6f
                        val dz = (z - cz).toFloat() / rad
                        val d = dx * dx + dy * dy + dz * dz
                        if (d < 0.85f) {
                            w.setBlockRaw(x, y, z, BlockType.AIR.id)
                        } else if (d < 1.25f && w.getBlock(x, y, z) == BlockType.STONE) {
                            val decor = when {
                                y >= cy + 2 && rng.nextInt(5) == 0 -> BlockType.GLOWSTONE
                                y <= cy - 1 && rng.nextInt(7) == 0 -> BlockType.LAVA_CRYSTAL
                                rng.nextInt(6) == 0 -> BlockType.CRYSTAL_ORE
                                rng.nextInt(9) == 0 -> BlockType.GOLD_ORE
                                else -> BlockType.STONE
                            }
                            w.setBlockRaw(x, y, z, decor.id)
                        }
                    }
                }
            }
            // Place a glowing beacon & reward crate inside each cavern
            w.setBlockRaw(cx, cy - 1, cz, BlockType.GLOWSTONE.id)
            w.setBlockRaw(cx + 1, cy - 1, cz, BlockType.CHEST_BLOCK.id)
            w.setBlockRaw(cx - 1, cy - 1, cz, BlockType.METAL_CRATE.id)
        }

        // Open a clearly visible stepped cave entrance in Home World near spawn plaza!
        if (theme == WorldTheme.HOME) {
            for (step in 0..5) {
                val ez = 72 + step
                val ey = 10 - step
                for (ex in 49..51) {
                    for (y in ey..(ey + 4)) {
                        if (w.isInBounds(ex, y, ez)) {
                            w.setBlockRaw(ex, y, ez, BlockType.AIR.id)
                        }
                    }
                    if (w.isInBounds(ex, ey - 1, ez)) {
                        w.setBlockRaw(ex, ey - 1, ez, BlockType.PATH_STONE.id)
                    }
                }
            }
            w.setBlockRaw(48, 11, 72, BlockType.GLOWSTONE.id)
            w.setBlockRaw(52, 11, 72, BlockType.GLOWSTONE.id)
            w.setBlockRaw(50, 9, 75, BlockType.LAVA_CRYSTAL.id)
            w.setBlockRaw(50, 6, 78, BlockType.GLOWSTONE.id)
        }
    }

    // --- Helper structures ---

    private fun flattenPad(w: VoxelWorld, x0: Int, z0: Int, x1: Int, z1: Int, y: Int, top: BlockType) {
        for (x in x0..x1) for (z in z0..z1) {
            w.setBlockRaw(x, y - 2, z, BlockType.STONE.id)
            w.setBlockRaw(x, y - 1, z, BlockType.DIRT.id)
            w.setBlockRaw(x, y, z, top.id)
            for (cy in (y + 1)..(y + 10)) w.setBlockRaw(x, cy, z, BlockType.AIR.id)
        }
    }

    private fun setSurfaceBlock(w: VoxelWorld, x: Int, z: Int, block: BlockType) {
        for (y in 26 downTo 4) {
            val id = w.getBlockId(x, y, z)
            if (id != BlockType.AIR.id && id != BlockType.WATER.id) {
                w.setBlockRaw(x, y, z, block.id)
                return
            }
        }
    }

    private fun placeTree(w: VoxelWorld, x: Int, z: Int, isCherry: Boolean) {
        var groundY = -1
        for (y in 26 downTo 4) {
            val id = w.getBlockId(x, y, z)
            if (id == BlockType.GRASS.id || id == BlockType.DIRT.id) {
                groundY = y
                break
            }
        }
        if (groundY < 0) return
        for (y in (groundY + 1)..(groundY + 4)) {
            w.setBlockRaw(x, y, z, BlockType.OAK_LOG.id)
        }
        val leaf = if (isCherry) BlockType.CHERRY_LEAVES else BlockType.OAK_LEAVES
        for (dy in 3..5) {
            val r = if (dy == 5) 1 else 2
            for (dx in -r..r) for (dz in -r..r) {
                if (abs(dx) == r && abs(dz) == r && dy == 4) continue
                if (dx == 0 && dz == 0 && dy == 3) continue
                w.setBlockRaw(x + dx, groundY + dy, z + dz, leaf.id)
            }
        }
        w.setBlockRaw(x, groundY + 6, z, leaf.id)
    }

    private fun buildHouse(
        w: VoxelWorld, x0: Int, y0: Int, z0: Int, width: Int, depth: Int,
        wall: BlockType, roof: BlockType, floors: Int = 1
    ) {
        val h = floors * 4
        for (x in x0 until x0 + width) {
            for (z in z0 until z0 + depth) {
                w.setBlockRaw(x, y0 - 1, z, BlockType.WOOD_PLANKS.id)
                for (y in y0 until y0 + h) {
                    val onEdge = x == x0 || x == x0 + width - 1 || z == z0 || z == z0 + depth - 1
                    if (!onEdge) {
                        w.setBlockRaw(x, y, z, BlockType.AIR.id)
                        continue
                    }
                    val isDoor = z == z0 + depth - 1 && x == x0 + width / 2 && y in y0..(y0 + 1)
                    val isWindow = (y == y0 + 2 || y == y0 + 5 || y == y0 + 9) &&
                            ((x - x0) % 3 == 1 || (z - z0) % 3 == 1) && !isDoor
                    val b = when {
                        isDoor -> BlockType.AIR
                        isWindow -> BlockType.GLASS
                        else -> wall
                    }
                    w.setBlockRaw(x, y, z, b.id)
                }
            }
        }
        val roofLayers = (depth + 1) / 2
        for (layer in 0..roofLayers) {
            val y = y0 + h + layer
            for (x in (x0 - 1)..(x0 + width)) {
                for (z in (z0 - 1 + layer)..(z0 + depth - layer)) {
                    w.setBlockRaw(x, y, z, roof.id)
                }
            }
        }
        w.setBlockRaw(x0 + width / 2, y0 + 1, z0 + depth - 2, BlockType.LANTERN.id)
    }

    private fun buildCastle(w: VoxelWorld, x0: Int, y0: Int, z0: Int) {
        val size = 16
        for (x in x0 until x0 + size) for (z in z0 until z0 + size) {
            for (y in y0 until y0 + 7) {
                val edge = x == x0 || x == x0 + size - 1 || z == z0 || z == z0 + size - 1
                if (edge) {
                    val isGate = z == z0 + size - 1 && x in (x0 + 6)..(x0 + 9) && y < y0 + 4
                    w.setBlockRaw(x, y, z, if (isGate) BlockType.AIR.id else BlockType.LAVENDER_CASTLE.id)
                }
            }
        }
        val corners = listOf(x0 to z0, (x0 + size - 3) to z0, x0 to (z0 + size - 3), (x0 + size - 3) to (z0 + size - 3))
        for ((cx, cz) in corners) {
            for (y in y0 until y0 + 11) for (dx in 0..2) for (dz in 0..2) {
                w.setBlockRaw(cx + dx, y, cz + dz, BlockType.WHITE_WOOL.id)
            }
            w.setBlockRaw(cx + 1, y0 + 11, cz + 1, BlockType.GOLD_BLOCK.id)
            w.setBlockRaw(cx + 1, y0 + 12, cz + 1, BlockType.CRYSTAL_TEAL.id)
        }
    }

    private fun floatingIsland(
        w: VoxelWorld, cx: Int, cz: Int, radius: Int, topY: Int,
        top: BlockType, under: BlockType
    ) {
        for (x in (cx - radius)..(cx + radius)) {
            for (z in (cz - radius)..(cz + radius)) {
                val dx = (x - cx).toFloat() / radius
                val dz = (z - cz).toFloat() / radius
                val d = sqrt(dx * dx + dz * dz)
                if (d > 1.0f) continue
                val depth = ((1.0f - d) * 7f).toInt().coerceAtLeast(1)
                for (y in (topY - depth)..topY) {
                    val block = if (y == topY) top else if (y >= topY - 1) under else BlockType.STONE
                    w.setBlockRaw(x, y, z, block.id)
                }
            }
        }
    }

    private fun buildBridge(w: VoxelWorld, x0: Int, y0: Int, z0: Int, x1: Int, y1: Int, z1: Int, block: BlockType) {
        val steps = maxOf(abs(x1 - x0), abs(z1 - z0)).coerceAtLeast(1)
        for (i in 0..steps) {
            val t = i.toFloat() / steps
            val x = (x0 + (x1 - x0) * t).toInt()
            val y = (y0 + (y1 - y0) * t + sin(t * Math.PI) * 2.0f).toInt()
            val z = (z0 + (z1 - z0) * t).toInt()
            w.setBlockRaw(x, y, z, block.id)
            w.setBlockRaw(x + 1, y, z, block.id)
        }
    }

    private fun buildArch(w: VoxelWorld, x: Int, y: Int, z0: Int, z1: Int, alongZ: Boolean, block: BlockType) {
        for (h in 0..5) {
            if (alongZ) {
                w.setBlockRaw(x, y + h, z0, block.id)
                w.setBlockRaw(x, y + h, z1, block.id)
            } else {
                w.setBlockRaw(x, y + h, z0, block.id)
                w.setBlockRaw(x + (z1 - z0), y + h, z0, block.id)
            }
        }
        for (d in 0..(z1 - z0)) {
            if (alongZ) w.setBlockRaw(x, y + 5, z0 + d, block.id)
            else w.setBlockRaw(x + d, y + 5, z0, block.id)
        }
    }
}
