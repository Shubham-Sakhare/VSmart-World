package com.example.engine

import com.example.model.BlockType

/**
 * Optimized 16 x 32 x 16 voxel chunk using a flat ByteArray (8 KB per chunk).
 * Avoids thousands of GameObjects/Entity allocations on Android.
 */
class VoxelChunk(val chunkX: Int, val chunkZ: Int) {
    val blocks = ByteArray(SIZE_X * SIZE_Y * SIZE_Z)
    @Volatile var dirty: Boolean = true

    // Packed vertex buffers: x, y, z, r, g, b, nx, ny, nz, ao (10 floats per vertex)
    @Volatile var opaqueVertices: FloatArray = FloatArray(0)
    @Volatile var opaqueVertexCount: Int = 0
    @Volatile var waterVertices: FloatArray = FloatArray(0)
    @Volatile var waterVertexCount: Int = 0

    // Version counter so GL renderer only re-uploads VBO when mesh actually rebuilt
    @Volatile var meshVersion: Int = 0

    fun getLocal(x: Int, y: Int, z: Int): Byte {
        if (x !in 0 until SIZE_X || y !in 0 until SIZE_Y || z !in 0 until SIZE_Z) return 0
        return blocks[index(x, y, z)]
    }

    fun setLocal(x: Int, y: Int, z: Int, id: Byte) {
        if (x !in 0 until SIZE_X || y !in 0 until SIZE_Y || z !in 0 until SIZE_Z) return
        val idx = index(x, y, z)
        if (blocks[idx] != id) {
            blocks[idx] = id
            dirty = true
        }
    }

    private fun index(x: Int, y: Int, z: Int): Int = (y * SIZE_Z + z) * SIZE_X + x

    companion object {
        const val SIZE_X = 16
        const val SIZE_Y = 32
        const val SIZE_Z = 16
        const val FLOATS_PER_VERTEX = 10 // pos(3) + color(3) + normal(3) + ao(1)
    }
}

/**
 * True Greedy Meshing builder for voxel chunks.
 * Merges coplanar adjacent faces with matching block type and ambient occlusion level
 * into larger quads, dramatically reducing triangle counts and draw calls on mobile GPUs.
 */
object VoxelChunkMesher {

    private class FloatAccumulator(initialCapacity: Int = 4096) {
        var data = FloatArray(initialCapacity)
        var size = 0

        fun ensure(extra: Int) {
            if (size + extra > data.size) {
                var newLen = data.size * 2
                while (newLen < size + extra) newLen *= 2
                data = data.copyOf(newLen)
            }
        }

        fun vertex(
            x: Float, y: Float, z: Float,
            r: Float, g: Float, b: Float,
            nx: Float, ny: Float, nz: Float,
            ao: Float
        ) {
            ensure(10)
            val i = size
            data[i] = x
            data[i + 1] = y
            data[i + 2] = z
            data[i + 3] = r
            data[i + 4] = g
            data[i + 5] = b
            data[i + 6] = nx
            data[i + 7] = ny
            data[i + 8] = nz
            data[i + 9] = ao
            size = i + 10
        }

        fun toArray(): FloatArray = data.copyOf(size)
    }

    private data class CellKey(val blockId: Byte, val ao0: Int, val ao1: Int, val ao2: Int, val ao3: Int)

    fun rebuildMesh(chunk: VoxelChunk, world: VoxelWorld) {
        val opaque = FloatAccumulator(8192)
        val water = FloatAccumulator(1024)

        val ox = chunk.chunkX * VoxelChunk.SIZE_X
        val oz = chunk.chunkZ * VoxelChunk.SIZE_Z

        // Reusable mask arrays for each slice
        val maxDim = 32
        val mask = IntArray(maxDim * maxDim) // encodes blockId + quantized AO signature

        // Pass 1: Opaque faces (+Y, -Y, +X, -X, +Z, -Z) using Greedy Meshing
        meshAxisY(chunk, world, ox, oz, mask, isTop = true, opaque, water)
        meshAxisY(chunk, world, ox, oz, mask, isTop = false, opaque, water)
        meshAxisX(chunk, world, ox, oz, mask, isPos = true, opaque, water)
        meshAxisX(chunk, world, ox, oz, mask, isPos = false, opaque, water)
        meshAxisZ(chunk, world, ox, oz, mask, isPos = true, opaque, water)
        meshAxisZ(chunk, world, ox, oz, mask, isPos = false, opaque, water)

        chunk.opaqueVertices = opaque.toArray()
        chunk.opaqueVertexCount = opaque.size / VoxelChunk.FLOATS_PER_VERTEX
        chunk.waterVertices = water.toArray()
        chunk.waterVertexCount = water.size / VoxelChunk.FLOATS_PER_VERTEX
        chunk.dirty = false
        chunk.meshVersion++
    }

    private fun packKey(blockId: Byte, ao: Float): Int {
        // Quantize AO to 0..3 so greedy meshing only merges evenly-lit faces
        val aoBucket = ((ao - 0.52f) / 0.16f).toInt().coerceIn(0, 3)
        return (blockId.toInt() and 0xFF) or (aoBucket shl 8)
    }

    private fun isFaceVisible(self: BlockType, neighbor: BlockType): Boolean {
        if (self == BlockType.AIR) return false
        if (self.isLiquid) return neighbor == BlockType.AIR
        if (self.isTransparent) return neighbor != self && !neighbor.isSolid
        return neighbor.isTransparent || neighbor == BlockType.AIR
    }

    private fun computeSimpleAo(world: VoxelWorld, wx: Int, wy: Int, wz: Int): Float {
        // Fast soft corner ambient occlusion check above/beside face
        var occ = 0
        if (world.isOpaqueSolid(wx - 1, wy, wz)) occ++
        if (world.isOpaqueSolid(wx + 1, wy, wz)) occ++
        if (world.isOpaqueSolid(wx, wy, wz - 1)) occ++
        if (world.isOpaqueSolid(wx, wy, wz + 1)) occ++
        return when (occ) {
            0 -> 1.0f
            1 -> 0.88f
            2 -> 0.76f
            3 -> 0.65f
            else -> 0.56f
        }
    }

    private fun colorR(c: Int) = ((c shr 16) and 0xFF) / 255f
    private fun colorG(c: Int) = ((c shr 8) and 0xFF) / 255f
    private fun colorB(c: Int) = (c and 0xFF) / 255f

    private fun emitQuad(
        buf: FloatAccumulator,
        x0: Float, y0: Float, z0: Float,
        x1: Float, y1: Float, z1: Float,
        x2: Float, y2: Float, z2: Float,
        x3: Float, y3: Float, z3: Float,
        nx: Float, ny: Float, nz: Float,
        colorHex: Int,
        ao: Float,
        emissive: Boolean
    ) {
        val r = colorR(colorHex)
        val g = colorG(colorHex)
        val b = colorB(colorHex)
        val shade = if (emissive) 1.12f else ao
        buf.vertex(x0, y0, z0, r, g, b, nx, ny, nz, shade)
        buf.vertex(x1, y1, z1, r, g, b, nx, ny, nz, shade)
        buf.vertex(x2, y2, z2, r, g, b, nx, ny, nz, shade)
        buf.vertex(x0, y0, z0, r, g, b, nx, ny, nz, shade)
        buf.vertex(x2, y2, z2, r, g, b, nx, ny, nz, shade)
        buf.vertex(x3, y3, z3, r, g, b, nx, ny, nz, shade)
    }

    private fun meshAxisY(
        chunk: VoxelChunk, world: VoxelWorld, ox: Int, oz: Int,
        mask: IntArray, isTop: Boolean,
        opaque: FloatAccumulator, water: FloatAccumulator
    ) {
        val sx = VoxelChunk.SIZE_X
        val sz = VoxelChunk.SIZE_Z
        val dy = if (isTop) 1 else -1

        for (y in 0 until VoxelChunk.SIZE_Y) {
            mask.fill(0)
            var hasAny = false
            for (z in 0 until sz) {
                for (x in 0 until sx) {
                    val id = chunk.getLocal(x, y, z)
                    if (id == 0.toByte()) continue
                    val self = BlockType.fromId(id)
                    val neighbor = BlockType.fromId(world.getBlockId(ox + x, y + dy, oz + z))
                    if (isFaceVisible(self, neighbor)) {
                        val ao = if (self.isLiquid || self.isEmissive) 1.0f
                        else computeSimpleAo(world, ox + x, y + dy, oz + z)
                        mask[z * sx + x] = packKey(id, ao)
                        hasAny = true
                    }
                }
            }
            if (!hasAny) continue

            // Greedy merge 2D rectangle (u=x, v=z)
            for (z in 0 until sz) {
                var x = 0
                while (x < sx) {
                    val key = mask[z * sx + x]
                    if (key == 0) { x++; continue }
                    var w = 1
                    while (x + w < sx && mask[z * sx + x + w] == key) w++
                    var h = 1
                    outer@ while (z + h < sz) {
                        for (k in 0 until w) {
                            if (mask[(z + h) * sx + x + k] != key) break@outer
                        }
                        h++
                    }
                    // Clear merged area
                    for (dz in 0 until h) {
                        for (dx in 0 until w) {
                            mask[(z + dz) * sx + x + dx] = 0
                        }
                    }

                    val block = BlockType.fromId((key and 0xFF).toByte())
                    val aoBucket = (key ushr 8) and 0x3
                    val ao = 0.58f + aoBucket * 0.14f
                    val target = if (block.isLiquid) water else opaque
                    val x0 = (ox + x).toFloat()
                    val x1 = x0 + w
                    val z0 = (oz + z).toFloat()
                    val z1 = z0 + h
                    if (isTop) {
                        val py = if (block.isLiquid) y + 0.88f else (y + 1).toFloat()
                        emitQuad(
                            target,
                            x0, py, z0, x0, py, z1, x1, py, z1, x1, py, z0,
                            0f, 1f, 0f, block.topColor, ao, block.isEmissive
                        )
                    } else {
                        val py = y.toFloat()
                        emitQuad(
                            target,
                            x0, py, z0, x1, py, z0, x1, py, z1, x0, py, z1,
                            0f, -1f, 0f, block.bottomColor, ao * 0.9f, block.isEmissive
                        )
                    }
                    x += w
                }
            }
        }
    }

    private fun meshAxisX(
        chunk: VoxelChunk, world: VoxelWorld, ox: Int, oz: Int,
        mask: IntArray, isPos: Boolean,
        opaque: FloatAccumulator, water: FloatAccumulator
    ) {
        val sy = VoxelChunk.SIZE_Y
        val sz = VoxelChunk.SIZE_Z
        val dx = if (isPos) 1 else -1

        for (x in 0 until VoxelChunk.SIZE_X) {
            mask.fill(0)
            var hasAny = false
            for (y in 0 until sy) {
                for (z in 0 until sz) {
                    val id = chunk.getLocal(x, y, z)
                    if (id == 0.toByte()) continue
                    val self = BlockType.fromId(id)
                    val neighbor = BlockType.fromId(world.getBlockId(ox + x + dx, y, oz + z))
                    if (isFaceVisible(self, neighbor)) {
                        val ao = if (self.isLiquid || self.isEmissive) 1.0f
                        else if (world.isOpaqueSolid(ox + x + dx, y - 1, oz + z)) 0.86f else 1.0f
                        mask[y * sz + z] = packKey(id, ao)
                        hasAny = true
                    }
                }
            }
            if (!hasAny) continue

            // Greedy merge (u=z, v=y)
            for (y in 0 until sy) {
                var z = 0
                while (z < sz) {
                    val key = mask[y * sz + z]
                    if (key == 0) { z++; continue }
                    var w = 1
                    while (z + w < sz && mask[y * sz + z + w] == key) w++
                    var h = 1
                    outer@ while (y + h < sy) {
                        for (k in 0 until w) {
                            if (mask[(y + h) * sz + z + k] != key) break@outer
                        }
                        h++
                    }
                    for (dy in 0 until h) {
                        for (dz in 0 until w) {
                            mask[(y + dy) * sz + z + dz] = 0
                        }
                    }

                    val block = BlockType.fromId((key and 0xFF).toByte())
                    val aoBucket = (key ushr 8) and 0x3
                    val ao = 0.60f + aoBucket * 0.13f
                    val target = if (block.isLiquid) water else opaque
                    val z0 = (oz + z).toFloat()
                    val z1 = z0 + w
                    val y0 = y.toFloat()
                    val y1 = if (block.isLiquid) y0 + h - 0.12f else y0 + h
                    if (isPos) {
                        val px = (ox + x + 1).toFloat()
                        emitQuad(
                            target,
                            px, y0, z0, px, y1, z0, px, y1, z1, px, y0, z1,
                            1f, 0f, 0f, block.sideColor, ao, block.isEmissive
                        )
                    } else {
                        val px = (ox + x).toFloat()
                        emitQuad(
                            target,
                            px, y0, z1, px, y1, z1, px, y1, z0, px, y0, z0,
                            -1f, 0f, 0f, block.sideColor, ao, block.isEmissive
                        )
                    }
                    z += w
                }
            }
        }
    }

    private fun meshAxisZ(
        chunk: VoxelChunk, world: VoxelWorld, ox: Int, oz: Int,
        mask: IntArray, isPos: Boolean,
        opaque: FloatAccumulator, water: FloatAccumulator
    ) {
        val sx = VoxelChunk.SIZE_X
        val sy = VoxelChunk.SIZE_Y
        val dz = if (isPos) 1 else -1

        for (z in 0 until VoxelChunk.SIZE_Z) {
            mask.fill(0)
            var hasAny = false
            for (y in 0 until sy) {
                for (x in 0 until sx) {
                    val id = chunk.getLocal(x, y, z)
                    if (id == 0.toByte()) continue
                    val self = BlockType.fromId(id)
                    val neighbor = BlockType.fromId(world.getBlockId(ox + x, y, oz + z + dz))
                    if (isFaceVisible(self, neighbor)) {
                        val ao = if (self.isLiquid || self.isEmissive) 1.0f
                        else if (world.isOpaqueSolid(ox + x, y - 1, oz + z + dz)) 0.86f else 1.0f
                        mask[y * sx + x] = packKey(id, ao)
                        hasAny = true
                    }
                }
            }
            if (!hasAny) continue

            // Greedy merge (u=x, v=y)
            for (y in 0 until sy) {
                var x = 0
                while (x < sx) {
                    val key = mask[y * sx + x]
                    if (key == 0) { x++; continue }
                    var w = 1
                    while (x + w < sx && mask[y * sx + x + w] == key) w++
                    var h = 1
                    outer@ while (y + h < sy) {
                        for (k in 0 until w) {
                            if (mask[(y + h) * sx + x + k] != key) break@outer
                        }
                        h++
                    }
                    for (dy in 0 until h) {
                        for (dx in 0 until w) {
                            mask[(y + dy) * sx + x + dx] = 0
                        }
                    }

                    val block = BlockType.fromId((key and 0xFF).toByte())
                    val aoBucket = (key ushr 8) and 0x3
                    val ao = 0.60f + aoBucket * 0.13f
                    val target = if (block.isLiquid) water else opaque
                    val x0 = (ox + x).toFloat()
                    val x1 = x0 + w
                    val y0 = y.toFloat()
                    val y1 = if (block.isLiquid) y0 + h - 0.12f else y0 + h
                    if (isPos) {
                        val pz = (oz + z + 1).toFloat()
                        emitQuad(
                            target,
                            x0, y0, pz, x1, y0, pz, x1, y1, pz, x0, y1, pz,
                            0f, 0f, 1f, block.sideColor, ao, block.isEmissive
                        )
                    } else {
                        val pz = (oz + z).toFloat()
                        emitQuad(
                            target,
                            x1, y0, pz, x0, y0, pz, x0, y1, pz, x1, y1, pz,
                            0f, 0f, -1f, block.sideColor, ao, block.isEmissive
                        )
                    }
                    x += w
                }
            }
        }
    }
}
