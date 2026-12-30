package com.example.engine

import com.example.model.BlockType
import com.example.model.VehicleMode
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Third-person player & pet controller with Fly Mode, camera zoom, boost pads,
 * checkpoints, crouch/sprint/swim, and smooth voxel collision physics.
 */
class PlayerController {
    @Volatile var x: Float = 32.5f
    @Volatile var y: Float = 12.0f
    @Volatile var z: Float = 32.5f

    var vx: Float = 0f
    var vy: Float = 0f
    var vz: Float = 0f

    @Volatile var yaw: Float = 0.4f
    @Volatile var pitch: Float = 0.34f
    @Volatile var bodyYaw: Float = 0.4f
    @Volatile var cameraZoom: Float = 6.4f

    @Volatile var isGrounded: Boolean = false
    @Volatile var isInWater: Boolean = false
    @Volatile var isCrouching: Boolean = false
    @Volatile var isSprinting: Boolean = false
    @Volatile var isFlying: Boolean = false
    @Volatile var flyVerticalInput: Float = 0f
    @Volatile var boostTimer: Float = 0f

    @Volatile var walkPhase: Float = 0f
    @Volatile var emoteTimer: Float = 0f
    @Volatile var swingTimer: Float = 0f
    @Volatile var muzzleFlashTimer: Float = 0f
    @Volatile var hurtFlashTimer: Float = 0f
    @Volatile var stepTimer: Float = 0f
    @Volatile var vehicleMode: VehicleMode = VehicleMode.NONE
    @Volatile var adsZoomActive: Boolean = false
    @Volatile var isFirstPerson: Boolean = false
    @Volatile var buildRotationSteps: Int = 0

    // Pet companion smoothly hops behind player
    @Volatile var petX: Float = 30.8f
    @Volatile var petY: Float = 12.0f
    @Volatile var petZ: Float = 31.2f
    @Volatile var petYaw: Float = 0.4f
    @Volatile var petHopPhase: Float = 0f

    // Input controls
    @Volatile var moveInputX: Float = 0f
    @Volatile var moveInputY: Float = 0f
    @Volatile var jumpRequested: Boolean = false

    @Volatile var currentTarget: RaycastHit? = null
    @Volatile var nearbyQuizChest: QuizChest? = null

    fun resetToSpawn(world: VoxelWorld) {
        x = world.spawnX
        y = world.spawnY
        z = world.spawnZ
        vx = 0f; vy = 0f; vz = 0f
        petX = x - 1.5f
        petY = y
        petZ = z - 1.2f
        isGrounded = false
        isFlying = false
        vehicleMode = VehicleMode.NONE
        adsZoomActive = false
        boostTimer = 0f
        hurtFlashTimer = 0f
    }

    fun rotateCamera(deltaX: Float, deltaY: Float, sensitivity: Float, invertY: Boolean) {
        val signY = if (invertY) -1f else 1f
        yaw += deltaX * 0.0052f * sensitivity
        pitch = (pitch + deltaY * 0.0042f * sensitivity * signY).coerceIn(-0.14f, 1.06f)
    }

    fun adjustZoom(factor: Float) {
        cameraZoom = (cameraZoom * factor).coerceIn(3.8f, 12.5f)
    }

    fun triggerJump() {
        jumpRequested = true
    }

    fun triggerEmoteWave() {
        emoteTimer = 2.2f
    }

    fun triggerToolSwing() {
        swingTimer = 0.28f
    }

    fun triggerMuzzleFlash() {
        muzzleFlashTimer = 0.14f
        swingTimer = 0.18f
    }

    fun teleportTo(world: VoxelWorld, tx: Float, ty: Float, tz: Float) {
        world.ensureChunkAt(tx, tz)
        val groundY = world.findGroundTopPublic(floor(tx).toInt(), floor(tz).toInt()).toFloat()
        x = tx
        y = maxOf(ty, groundY + 0.1f)
        z = tz
        vx = 0f; vy = 0f; vz = 0f
        petX = x - 1.4f
        petY = y
        petZ = z - 1.1f
        isGrounded = false
        world.spawnBurst(x, y + 0.8f, z, 0x3DF5E0, count = 16)
    }

    /**
     * Computes a collision-free camera position!
     * - In First-Person View: right at the player's eye level looking forward.
     * - In Third-Person View: steps back smoothly along the boom vector and pulls forward
     *   with extra clearance so walls and hills never clip or flicker the view.
     */
    fun computeSafeCameraPosition(world: VoxelWorld): Triple<Float, Float, Float> {
        val eyeX = x
        val eyeY = y + (if (isCrouching) 1.18f else 1.62f)
        val eyeZ = z
        if (isFirstPerson) {
            return Triple(eyeX, eyeY, eyeZ)
        }
        val sinY = sin(yaw)
        val cosY = cos(yaw)
        val targetDist = cameraZoom
        val dirX = sinY * cos(pitch)
        val dirY = sin(pitch)
        val dirZ = cosY * cos(pitch)

        val steps = 18
        var safeDist = targetDist
        for (i in 1..steps) {
            val d = (targetDist * i) / steps
            val sx = eyeX + dirX * d
            val sy = (eyeY + 0.28f) + dirY * d
            val sz = eyeZ + dirZ * d
            // Check small safety cube so diagonal edges never clip near-plane
            val hit = world.isSolid(floor(sx).toInt(), floor(sy).toInt(), floor(sz).toInt()) ||
                world.isSolid(floor(sx).toInt(), floor(sy - 0.28f).toInt(), floor(sz).toInt())
            if (hit) {
                safeDist = (d - 0.48f).coerceAtLeast(1.05f)
                break
            }
        }
        val camX = eyeX + dirX * safeDist
        val camZ = eyeZ + dirZ * safeDist
        val rawCamY = (eyeY + 0.28f) + dirY * safeDist
        val camGround = if (world.hasChunkAtWorld(camX, camZ)) {
            world.findGroundTopPublic(floor(camX).toInt(), floor(camZ).toInt()).toFloat()
        } else 0f
        val safeCamY = if (rawCamY < camGround + 0.55f && camGround < eyeY + 1.5f) {
            camGround + 0.55f
        } else rawCamY
        return Triple(camX, safeCamY.coerceAtLeast(1.4f), camZ)
    }

    fun getAimDirection(): Triple<Float, Float, Float> {
        val sinY = sin(yaw)
        val cosY = cos(yaw)
        if (isFirstPerson) {
            val lx = -sinY * cos(pitch)
            val ly = -sin(pitch)
            val lz = -cosY * cos(pitch)
            val len = sqrt(lx * lx + ly * ly + lz * lz).coerceAtLeast(0.001f)
            return Triple(lx / len, ly / len, lz / len)
        }
        val dist = cameraZoom
        val camX = x + sinY * cos(pitch) * dist
        val camY = y + 1.8f + sin(pitch) * dist
        val camZ = z + cosY * cos(pitch) * dist
        val lookX = x - camX
        val lookY = (y + 1.15f) - camY
        val lookZ = z - camZ
        val len = sqrt(lookX * lookX + lookY * lookY + lookZ * lookZ).coerceAtLeast(0.001f)
        return Triple(lookX / len, lookY / len, lookZ / len)
    }

    fun update(
        dt: Float,
        world: VoxelWorld,
        onStarCollected: (StarCollectible) -> Unit,
        onJump: () -> Unit = {},
        onBounce: () -> Unit = {},
        onCheckpointHit: (CheckpointGate) -> Unit = {},
        onFootstep: () -> Unit = {},
        onSplash: () -> Unit = {}
    ) {
        val clampedDt = dt.coerceIn(0.001f, 0.05f)
        if (emoteTimer > 0f) emoteTimer = (emoteTimer - clampedDt).coerceAtLeast(0f)
        if (swingTimer > 0f) swingTimer = (swingTimer - clampedDt).coerceAtLeast(0f)
        if (muzzleFlashTimer > 0f) muzzleFlashTimer = (muzzleFlashTimer - clampedDt).coerceAtLeast(0f)
        if (hurtFlashTimer > 0f) hurtFlashTimer = (hurtFlashTimer - clampedDt).coerceAtLeast(0f)
        if (boostTimer > 0f) boostTimer = (boostTimer - clampedDt).coerceAtLeast(0f)

        val sinY = sin(yaw)
        val cosY = cos(yaw)
        val fwdX = -sinY
        val fwdZ = -cosY
        val rightX = cosY
        val rightZ = -sinY

        val ix = moveInputX
        val iy = -moveInputY
        var wishX = fwdX * iy + rightX * ix
        var wishZ = fwdZ * iy + rightZ * ix
        val wishLen = sqrt(wishX * wishX + wishZ * wishZ)
        if (wishLen > 1f) {
            wishX /= wishLen
            wishZ /= wishLen
        }

        // Ensure the chunk under the player is loaded immediately so gravity never drops into void
        world.ensureChunkAt(x, z)

        // Environment checks
        isInWater = world.isWater(floor(x).toInt(), floor(y + 0.35f).toInt(), floor(z).toInt())
        val waterAtFeet = world.isWater(floor(x).toInt(), floor(y).toInt(), floor(z).toInt()) || isInWater
        val blockBelow = world.getBlock(floor(x).toInt(), floor(y - 0.1f).toInt(), floor(z).toInt())

        val baseSpeed = when (vehicleMode) {
            VehicleMode.CAR -> if (waterAtFeet) 5.5f else 14.2f
            VehicleMode.BOAT -> if (waterAtFeet) 12.8f else 3.8f
            VehicleMode.DRAGON -> 13.0f
            VehicleMode.NONE -> when {
                isFlying -> 9.6f
                isInWater -> 3.8f
                isCrouching -> 3.0f
                isSprinting -> 8.8f
                else -> 5.8f
            }
        }
        val speed = if (boostTimer > 0f) baseSpeed * 1.55f else baseSpeed
        vx = wishX * speed
        vz = wishZ * speed

        if (wishLen > 0.08f) {
            val targetYaw = atan2(-wishX, -wishZ)
            var diff = targetYaw - bodyYaw
            while (diff > Math.PI) diff -= (2 * Math.PI).toFloat()
            while (diff < -Math.PI) diff += (2 * Math.PI).toFloat()
            bodyYaw += diff * (clampedDt * 12f).coerceAtMost(1f)
            walkPhase += clampedDt * speed * 1.9f

            stepTimer -= clampedDt
            if (stepTimer <= 0f) {
                if (vehicleMode == VehicleMode.NONE && !isFlying) {
                    if (isInWater) onSplash() else if (isGrounded) onFootstep()
                } else if (vehicleMode == VehicleMode.BOAT && waterAtFeet) {
                    onSplash()
                }
                stepTimer = if (isSprinting || vehicleMode != VehicleMode.NONE) 0.24f else 0.38f
            }
        }

        val flyingNow = isFlying || vehicleMode == VehicleMode.DRAGON
        if (!flyingNow) {
            if (blockBelow == BlockType.TRAMPOLINE && isGrounded) {
                vy = 13.8f
                isGrounded = false
                world.spawnBurst(x, y, z, 0xFF4FB8, count = 8)
                onBounce()
            } else if (blockBelow == BlockType.TURBO_ORANGE && isGrounded) {
                boostTimer = 2.2f
                world.spawnBurst(x, y + 0.2f, z, 0xFF9329, count = 4)
            }
        }

        if (flyingNow) {
            vy = flyVerticalInput * 8.2f
            isGrounded = false
        } else if (vehicleMode == VehicleMode.BOAT && waterAtFeet) {
            // Smoothly float boats right on top of lakes & canals!
            val targetWaterY = floor(y + 0.45f) + 0.2f
            vy = (targetWaterY - y) * 6.0f
            isGrounded = true
            if (jumpRequested) {
                jumpRequested = false
                vy = 6.0f
                onJump()
            }
        } else {
            if (jumpRequested) {
                jumpRequested = false
                if (isInWater) {
                    vy = 5.4f
                    onJump()
                } else if (isGrounded) {
                    vy = if (vehicleMode == VehicleMode.CAR) 9.8f else 8.4f
                    isGrounded = false
                    onJump()
                }
            }
            vy += if (isInWater) -6.5f * clampedDt else -21.5f * clampedDt
            if (isInWater && vy < -3.0f) vy = -3.0f
            if (vy < -28f) vy = -28f
        }

        // Voxel collision move across UNLIMITED ±X / ±Z space
        val radius = 0.28f
        val height = if (isCrouching) 1.25f else 1.65f

        val nextX = x + vx * clampedDt
        if (!world.hasChunkAtWorld(nextX, z)) world.ensureChunkAt(nextX, z)
        if (!collides(world, nextX, y, z, radius, height)) x = nextX else vx = 0f

        val nextZ = z + vz * clampedDt
        if (!world.hasChunkAtWorld(x, nextZ)) world.ensureChunkAt(x, nextZ)
        if (!collides(world, x, y, nextZ, radius, height)) z = nextZ else vz = 0f

        val nextY = (y + vy * clampedDt).coerceAtMost(world.worldSizeY - 2f)
        if (world.hasChunkAtWorld(x, z)) {
            if (vy <= 0f) {
                if (collides(world, x, nextY, z, radius, height)) {
                    y = floor(y + 0.01f)
                    vy = 0f
                    isGrounded = true
                } else {
                    y = nextY
                    isGrounded = false
                }
            } else {
                if (collides(world, x, nextY, z, radius, height)) {
                    vy = 0f
                } else {
                    y = nextY
                    isGrounded = false
                }
            }
        }

        // Safety recovery only if somehow beneath bedrock layer
        if (y < -4f) {
            resetToSpawn(world)
        }

        // Follow pet companion
        val targetPetX = x - cosY * 1.45f - fwdX * 0.9f
        val targetPetZ = z - sinY * 1.45f - fwdZ * 0.9f
        val pdx = targetPetX - petX
        val pdz = targetPetZ - petZ
        val pDist = sqrt(pdx * pdx + pdz * pdz)
        if (pDist > 0.2f) {
            petX += pdx * (clampedDt * 3.8f).coerceAtMost(1f)
            petZ += pdz * (clampedDt * 3.8f).coerceAtMost(1f)
            petYaw = atan2(-pdx, -pdz)
            petHopPhase += clampedDt * 9.5f
        } else {
            petHopPhase += clampedDt * 2.2f
        }
        val petTargetY = if (isFlying) y + 0.35f else findSurfaceY(world, floor(petX).toInt(), floor(petZ).toInt(), y.toInt() + 2)
        petY += (petTargetY - petY) * (clampedDt * 6.5f).coerceAtMost(1f)

        // Check golden stars
        for (star in world.collectibles) {
            if (star.collected) continue
            val dx = star.x - x
            val dy = star.y - (y + 0.9f)
            val dz = star.z - z
            if (dx * dx + dy * dy + dz * dz < 2.3f) {
                star.collected = true
                world.spawnBurst(star.x, star.y, star.z, 0xFFD23F, count = 14)
                onStarCollected(star)
            }
        }

        // Check mini-game checkpoints
        for (cp in world.checkpoints) {
            val dx = cp.x - x
            val dz = cp.z - z
            if (dx * dx + dz * dz < cp.radius * cp.radius) {
                onCheckpointHit(cp)
            }
        }

        // Check nearest unopened 3D Quiz Chest within interaction reach
        var nearestChest: QuizChest? = null
        var bestDistSq = 4.4f * 4.4f
        for (chest in world.quizChests) {
            if (chest.opened) continue
            val dx = chest.x - x
            val dy = chest.y - y
            val dz = chest.z - z
            val d2 = dx * dx + dy * dy + dz * dz
            if (d2 < bestDistSq) {
                bestDistSq = d2
                nearestChest = chest
            }
        }
        nearbyQuizChest = nearestChest

        // Raycast from collision-safe camera (or eye in First-Person View)
        val (camX, camY, camZ) = computeSafeCameraPosition(world)
        val (aimX, aimY, aimZ) = getAimDirection()
        currentTarget = world.raycast(camX, camY, camZ, aimX, aimY, aimZ, if (isFirstPerson) 12f else 20f)
    }

    private fun collides(world: VoxelWorld, px: Float, py: Float, pz: Float, r: Float, h: Float): Boolean {
        val minX = floor(px - r).toInt()
        val maxX = floor(px + r).toInt()
        val minY = floor(py).toInt()
        val maxY = floor(py + h - 0.05f).toInt()
        val minZ = floor(pz - r).toInt()
        val maxZ = floor(pz + r).toInt()
        for (bx in minX..maxX) {
            for (by in minY..maxY) {
                for (bz in minZ..maxZ) {
                    if (world.isSolid(bx, by, bz)) return true
                }
            }
        }
        return false
    }

    private fun findSurfaceY(world: VoxelWorld, bx: Int, bz: Int, startY: Int): Float {
        val top = startY.coerceIn(2, world.worldSizeY - 1)
        for (cy in top downTo 1) {
            if (world.isSolid(bx, cy, bz)) return (cy + 1).toFloat()
        }
        return y
    }
}
