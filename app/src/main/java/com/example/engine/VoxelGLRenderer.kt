package com.example.engine

import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.util.Log
import com.example.model.AccessoryStyle
import com.example.model.AvatarConfig
import com.example.model.BlockType
import com.example.model.GameMode
import com.example.model.GraphicsQuality
import com.example.model.HairStyle
import com.example.model.HatStyle
import com.example.model.ItemId
import com.example.model.PetType
import com.example.model.TimeOfDay
import com.example.model.ToolRole
import com.example.model.VehicleMode
import com.example.model.WaypointPin
import com.example.model.WeatherType
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

enum class CameraViewMode {
    GAMEPLAY,
    LOBBY_ORBIT,
    AVATAR_PREVIEW
}

/**
 * High-level OpenGL ES 2.0 3D Voxel Renderer for VSMART WORLD.
 * Features:
 * - Multi-stop dynamic sky horizon gradient shader
 * - Greedy-meshed voxel chunks with warm directional sunlight + hemisphere fill + AO
 * - Grounded contact shadows beneath player, pet, and NPCs
 * - Gentle animated water wave shimmer
 * - Live translucent ghost block & multi-block BuildStamp preview
 * - Twinkling night starfield, sun/moon orb, drifting clouds, 3D particles & checkpoints
 * - Real-time FPS sampling & optional automatic day/night cycle
 */
class VoxelGLRenderer(
    private val world: VoxelWorld,
    private val player: PlayerController,
    private val onStarCollected: (StarCollectible) -> Unit,
    private val onJumpSound: () -> Unit = {},
    private val onBounceSound: () -> Unit = {},
    private val onCheckpointHit: (CheckpointGate) -> Unit = {},
    private val onFpsSample: (Int) -> Unit = {},
    private val onFootstepSound: () -> Unit = {},
    private val onSplashSound: () -> Unit = {},
    private val onThunderSound: () -> Unit = {}
) : GLSurfaceView.Renderer {

    @Volatile var cameraMode: CameraViewMode = CameraViewMode.GAMEPLAY
    @Volatile var avatarConfig: AvatarConfig = AvatarConfig()
    @Volatile var activePet: PetType = PetType.SUNNY_PUP
    @Volatile var timeOfDay: TimeOfDay = TimeOfDay.DAY
    @Volatile var graphicsQuality: GraphicsQuality = GraphicsQuality.MEDIUM
    @Volatile var gameMode: GameMode = GameMode.PLAY
    @Volatile var selectedBlock: BlockType = BlockType.WOOD_PLANKS
    @Volatile var activeStamp: BuildStamp? = null
    @Volatile var activeCheckpointIndex: Int = 0
    @Volatile var autoDayNight: Boolean = false
    @Volatile var equippedTool: ItemId? = null
    @Volatile var avatarSpinYaw: Float = 0.45f
    @Volatile var waypoints: List<WaypointPin> = emptyList()
    @Volatile var missionTargetActive: Boolean = false
    @Volatile var missionTargetX: Float = 0f
    @Volatile var missionTargetZ: Float = 0f
    @Volatile var missionTargetColorHex: Int = 0x00E5FF

    private var camSmoothInit = false
    private var camSmoothX = 0f
    private var camSmoothY = 0f
    private var camSmoothZ = 0f
    private var lookSmoothX = 0f
    private var lookSmoothY = 0f
    private var lookSmoothZ = 0f

    // World shader handles
    private var program = 0
    private var uMvp = 0
    private var uModel = 0
    private var uSunDir = 0
    private var uFogColor = 0
    private var uFogEnd = 0
    private var uAlpha = 0
    private var uSunColor = 0
    private var uTime = 0
    private var uVoxelDetail = 0
    private var uLightCount = 0
    private var uLightPos = 0
    private var uLightColor = 0
    private val lightPosBuf = FloatArray(12)
    private val lightColBuf = FloatArray(12)
    private var aPos = 0
    private var aColor = 0
    private var aNormal = 0
    private var aAo = 0

    // Sky gradient shader handles
    private var skyProgram = 0
    private var uSkyTop = 0
    private var uSkyHorizon = 0
    private var aSkyPos = 0
    private var skyQuadVbo = 0

    private val projMatrix = FloatArray(16)
    private val viewMatrix = FloatArray(16)
    private val vpMatrix = FloatArray(16)
    private val modelMatrix = FloatArray(16)
    private val mvpMatrix = FloatArray(16)
    // Reusable scratch matrices eliminate hundreds of per-frame GC allocations for silky-smooth FPS
    private val scratchBase = FloatArray(16)
    private val scratchPart = FloatArray(16)
    private val cloudX = floatArrayOf(-44f, -12f, 26f, -30f, 12f, 42f, -4f, -40f, 34f)
    private val cloudY = floatArrayOf(28f, 30f, 29f, 27f, 31f, 28f, 32f, 29f, 27f)
    private val cloudZ = floatArrayOf(-38f, -24f, -10f, 16f, -42f, 24f, 38f, 44f, -34f)

    private var unitCubeVbo = 0
    private var unitCubeVertexCount = 0
    private var lineCubeVbo = 0

    private val nightStarOffsets = List(64) { idx ->
        val angle = idx * 2.39996f
        val r = 46f + (idx % 7) * 8.2f
        Triple(cos(angle) * r, 34f + (idx % 6) * 3.8f, sin(angle) * r)
    }

    private class ChunkGpuBuffer {
        var opaqueVbo = 0
        var opaqueCount = 0
        var waterVbo = 0
        var waterCount = 0
        var version = -1
    }
    private val chunkBuffers = HashMap<Long, ChunkGpuBuffer>()
    private var lastResetToken = -1

    private var lastFrameNs = System.nanoTime()
    private var elapsedSec = 0f
    private var fpsAccumFrames = 0
    private var fpsAccumSec = 0f
    private var surfaceAspect = 1.77f
    private var currentFov = 62f
    private var lightningTimer = 6.5f
    private var lightningFlash = 0f

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glCullFace(GLES20.GL_BACK)
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)

        program = buildProgram(VERTEX_SHADER, FRAGMENT_SHADER)
        uMvp = GLES20.glGetUniformLocation(program, "uMvp")
        uModel = GLES20.glGetUniformLocation(program, "uModel")
        uSunDir = GLES20.glGetUniformLocation(program, "uSunDir")
        uFogColor = GLES20.glGetUniformLocation(program, "uFogColor")
        uFogEnd = GLES20.glGetUniformLocation(program, "uFogEnd")
        uAlpha = GLES20.glGetUniformLocation(program, "uAlpha")
        uSunColor = GLES20.glGetUniformLocation(program, "uSunColor")
        uTime = GLES20.glGetUniformLocation(program, "uTime")
        uVoxelDetail = GLES20.glGetUniformLocation(program, "uVoxelDetail")
        uLightCount = GLES20.glGetUniformLocation(program, "uLightCount")
        uLightPos = GLES20.glGetUniformLocation(program, "uLightPos")
        uLightColor = GLES20.glGetUniformLocation(program, "uLightColor")
        aPos = GLES20.glGetAttribLocation(program, "aPos")
        aColor = GLES20.glGetAttribLocation(program, "aColor")
        aNormal = GLES20.glGetAttribLocation(program, "aNormal")
        aAo = GLES20.glGetAttribLocation(program, "aAo")

        skyProgram = buildProgram(SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER)
        uSkyTop = GLES20.glGetUniformLocation(skyProgram, "uSkyTop")
        uSkyHorizon = GLES20.glGetUniformLocation(skyProgram, "uSkyHorizon")
        aSkyPos = GLES20.glGetAttribLocation(skyProgram, "aPos")

        createSkyQuadVbo()
        createUnitCubeVbo()
        createWireframeCubeVbo()
        chunkBuffers.clear()
        lastResetToken = world.worldResetToken
        lastFrameNs = System.nanoTime()
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        surfaceAspect = width.toFloat() / height.coerceAtLeast(1).toFloat()
        val baseFov = if (surfaceAspect > 1.35f) 62f else 56f
        currentFov = baseFov
        Matrix.perspectiveM(projMatrix, 0, currentFov, surfaceAspect, 0.35f, 240f)
    }

    override fun onDrawFrame(gl: GL10?) {
        val now = System.nanoTime()
        val dt = ((now - lastFrameNs) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
        lastFrameNs = now
        elapsedSec += dt

        // Live FPS sampler (reports once per second)
        fpsAccumFrames++
        fpsAccumSec += dt
        if (fpsAccumSec >= 1.0f) {
            onFpsSample((fpsAccumFrames / fpsAccumSec).toInt().coerceIn(1, 120))
            fpsAccumFrames = 0
            fpsAccumSec = 0f
        }

        // Smooth ADS scope FOV zoom
        val targetFov = when {
            player.adsZoomActive && cameraMode == CameraViewMode.GAMEPLAY -> 36f
            surfaceAspect > 1.35f -> 62f
            else -> 56f
        }
        if (abs(currentFov - targetFov) > 0.05f) {
            currentFov += (targetFov - currentFov) * (dt * 12f).coerceAtMost(1f)
            Matrix.perspectiveM(projMatrix, 0, currentFov, surfaceAspect, 0.35f, 240f)
        }

        // Rain storm gentle lightning flash & thunder
        if (world.weather == WeatherType.RAIN && cameraMode == CameraViewMode.GAMEPLAY) {
            lightningTimer -= dt
            if (lightningTimer <= 0f) {
                lightningFlash = 1.0f
                lightningTimer = 7.5f + (elapsedSec % 4.0f)
                onThunderSound()
            }
        }
        if (lightningFlash > 0f) {
            lightningFlash = (lightningFlash - dt * 2.8f).coerceAtLeast(0f)
        }

        // Sync GPU buffer lifecycle with world resets & unloaded streaming chunks (zero VBO leak!)
        val resetToken = world.worldResetToken
        if (resetToken != lastResetToken) {
            deleteAllChunkBuffers()
            lastResetToken = resetToken
        }
        while (true) {
            val evictedKey = world.unloadedChunkKeys.poll() ?: break
            val gpu = chunkBuffers.remove(evictedKey)
            if (gpu != null) deleteChunkBuffer(gpu)
        }

        if (world.isLoading) {
            val atm = computeAtmosphere()
            GLES20.glClearColor(atm.horR, atm.horG, atm.horB, 1f)
            GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)
            drawSkyGradient(atm)
            return
        }

        if (cameraMode == CameraViewMode.GAMEPLAY) {
            val loadRad = if (graphicsQuality == GraphicsQuality.LOW) 3 else 4
            world.ensureChunksAround(player.x, player.z, loadRadius = loadRad, unloadRadius = loadRad + 2, maxGenPerCall = 2)
        }

        world.updateDynamicWorld(dt, player.x, player.y, player.z)
        if (cameraMode == CameraViewMode.GAMEPLAY) {
            player.update(
                dt, world, onStarCollected, onJumpSound, onBounceSound,
                onCheckpointHit, onFootstepSound, onSplashSound
            )
            if (player.boostTimer > 0f && (fpsAccumFrames % 3 == 0)) {
                world.spawnBurst(player.x, player.y + 0.35f, player.z, 0xFFFF9329.toInt(), count = 1)
            }
        } else if (cameraMode == CameraViewMode.AVATAR_PREVIEW) {
            avatarSpinYaw += dt * 0.45f
        }

        val rawAtm = computeAtmosphere()
        val atm = if (lightningFlash > 0.02f) {
            val f = lightningFlash * 0.65f
            rawAtm.copy(
                topR = (rawAtm.topR + f).coerceAtMost(1f),
                topG = (rawAtm.topG + f).coerceAtMost(1f),
                topB = (rawAtm.topB + f * 1.15f).coerceAtMost(1f),
                horR = (rawAtm.horR + f).coerceAtMost(1f),
                horG = (rawAtm.horG + f).coerceAtMost(1f),
                horB = (rawAtm.horB + f * 1.1f).coerceAtMost(1f)
            )
        } else if (world.weather == WeatherType.RAIN) {
            rawAtm.copy(
                topR = rawAtm.topR * 0.62f, topG = rawAtm.topG * 0.66f, topB = rawAtm.topB * 0.78f,
                horR = rawAtm.horR * 0.70f, horG = rawAtm.horG * 0.74f, horB = rawAtm.horB * 0.84f
            )
        } else rawAtm
        GLES20.glClearColor(atm.horR, atm.horG, atm.horB, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        // Pass 0: Smooth full-screen sky horizon gradient backdrop
        drawSkyGradient(atm)

        if (program == 0) return
        GLES20.glUseProgram(program)
        GLES20.glUniform3f(uSunDir, atm.sunX, atm.sunY, atm.sunZ)
        GLES20.glUniform3f(uFogColor, atm.horR, atm.horG, atm.horB)
        GLES20.glUniform3f(uSunColor, atm.tintR, atm.tintG, atm.tintB)
        GLES20.glUniform1f(uFogEnd, graphicsQuality.fogEnd)
        GLES20.glUniform1f(uTime, elapsedSec)
        GLES20.glUniform1f(uVoxelDetail, 0.0f)

        // Upload up to 4 dynamic warm glow lights (Glowstone, Lava Crystal, Crystal Ore, Quiz Chests!)
        val glowLights = world.getGlowLights()
        val lCount = glowLights.size.coerceAtMost(4)
        for (i in 0 until lCount) {
            val l = glowLights[i]
            lightPosBuf[i * 3] = l.x
            lightPosBuf[i * 3 + 1] = l.y
            lightPosBuf[i * 3 + 2] = l.z
            lightColBuf[i * 3] = l.r
            lightColBuf[i * 3 + 1] = l.g
            lightColBuf[i * 3 + 2] = l.b
        }
        if (uLightCount >= 0) {
            GLES20.glUniform1i(uLightCount, lCount)
        }
        if (lCount > 0 && uLightPos >= 0 && uLightColor >= 0) {
            GLES20.glUniform3fv(uLightPos, lCount, lightPosBuf, 0)
            GLES20.glUniform3fv(uLightColor, lCount, lightColBuf, 0)
        }

        setupCamera()
        Matrix.multiplyMM(vpMatrix, 0, projMatrix, 0, viewMatrix, 0)

        if (cameraMode == CameraViewMode.AVATAR_PREVIEW) {
            Matrix.setIdentityM(modelMatrix, 0)
            drawColoredBox(0f, -0.35f, 0f, 3.6f, 0.35f, 3.6f, 0x4BD457)
            drawColoredBox(0f, -0.78f, 0f, 3.35f, 0.48f, 3.35f, 0x8F643E)
            drawContactShadow(0f, 0.04f, 0f, 0.65f)
            drawContactShadow(1.15f, 0.04f, 0.35f, 0.42f)
            drawAvatar(0f, 0f, 0f, avatarSpinYaw, walking = false, walkPhase = elapsedSec * 2.2f, waving = true)
            drawPet(1.15f, 0f, 0.35f, avatarSpinYaw - 0.25f, elapsedSec * 4.5f)
            return
        }

        val focusX = if (cameraMode == CameraViewMode.LOBBY_ORBIT) world.worldSizeX * 0.5f else player.x
        val focusZ = if (cameraMode == CameraViewMode.LOBBY_ORBIT) world.worldSizeZ * 0.5f else player.z

        // Celestial sun/moon with glow halo + twinkling night stars anchored to camera focus
        drawSkyCelestials(atm, focusX, focusZ)

        // Opaque greedy-meshed voxel world chunks with procedural voxel grain & bevel edges!
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.multiplyMM(mvpMatrix, 0, vpMatrix, 0, modelMatrix, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvpMatrix, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, modelMatrix, 0)
        GLES20.glUniform1f(uAlpha, 1.0f)
        GLES20.glUniform1f(uVoxelDetail, 1.0f)

        val cullDist = graphicsQuality.fogEnd + 22f
        val cullSq = cullDist * cullDist
        val fwdRawX = lookSmoothX - camSmoothX
        val fwdRawZ = lookSmoothZ - camSmoothZ
        val fwdLen = kotlin.math.sqrt(fwdRawX * fwdRawX + fwdRawZ * fwdRawZ).coerceAtLeast(0.001f)
        val fwdX = fwdRawX / fwdLen
        val fwdZ = fwdRawZ / fwdLen
        val useFrustumCull = cameraMode == CameraViewMode.GAMEPLAY

        val chunks = world.allChunks()
        for (chunk in chunks) {
            val cx = chunk.chunkX * VoxelChunk.SIZE_X + 8f
            val cz = chunk.chunkZ * VoxelChunk.SIZE_Z + 8f
            val ddx = cx - focusX
            val ddz = cz - focusZ
            val distSq = ddx * ddx + ddz * ddz
            if (distSq > cullSq) continue
            if (useFrustumCull && distSq > 676f && (cx - camSmoothX) * fwdX + (cz - camSmoothZ) * fwdZ < -16f) continue
            val key = VoxelWorld.chunkKey(chunk.chunkX, chunk.chunkZ)
            val gpu = chunkBuffers.getOrPut(key) { ChunkGpuBuffer() }
            if (gpu.version != chunk.meshVersion) {
                uploadChunkToGpu(chunk, gpu)
            }
            if (gpu.opaqueCount > 0 && gpu.opaqueVbo != 0) {
                drawChunkVbo(gpu.opaqueVbo, gpu.opaqueCount)
            }
        }
        GLES20.glUniform1f(uVoxelDetail, 0.0f)

        // Grounded contact shadows lifted slightly (+0.045f) to eliminate z-fighting
        val hideSelf = cameraMode == CameraViewMode.GAMEPLAY && player.isFirstPerson
        if (!hideSelf) {
            drawContactShadow(player.x, player.y + 0.045f, player.z, 0.56f)
        }
        drawContactShadow(player.petX, player.petY + 0.045f, player.petZ, 0.36f)
        for (npc in world.npcs) {
            val r = if (npc.kind == NpcKind.CAR) 1.25f else 0.42f
            drawContactShadow(npc.x, npc.y + 0.045f, npc.z, r)
        }

        // Dynamic entities + rideable 3D vehicles
        val rideLift = when (player.vehicleMode) {
            VehicleMode.CAR -> 0.42f
            VehicleMode.BOAT -> 0.36f
            VehicleMode.DRAGON -> 0.68f
            VehicleMode.NONE -> 0f
        }
        if (!hideSelf) {
            if (player.vehicleMode != VehicleMode.NONE && cameraMode == CameraViewMode.GAMEPLAY) {
                drawPlayerVehicle(player.x, player.y, player.z, player.bodyYaw, player.vehicleMode)
            }
            drawAvatar(
                px = player.x,
                py = player.y + rideLift,
                pz = player.z,
                facingYaw = player.bodyYaw,
                walking = player.vehicleMode == VehicleMode.NONE && abs(player.vx) + abs(player.vz) > 0.35f,
                walkPhase = player.walkPhase,
                waving = player.emoteTimer > 0f
            )
        }
        drawPet(player.petX, player.petY, player.petZ, player.petYaw, player.petHopPhase)
        drawNpcs()
        drawSlimeBots()
        drawCollectibleStars()
        drawQuizChests()
        drawTargetDrones()
        drawBlasterBolts()
        drawParticles()
        drawWeatherDrops()
        drawMiningCrack()
        if (graphicsQuality.drawClouds) drawClouds(focusX, focusZ)
        drawCheckpoints()
        drawWaypointBeacons()
        drawMissionBeacon()

        // Ghost preview for single block OR multi-block BuildStamp prefab
        if (cameraMode == CameraViewMode.GAMEPLAY) {
            val target = player.currentTarget
            if (target != null) {
                if (gameMode == GameMode.BUILD) {
                    val stamp = activeStamp
                    if (stamp != null) {
                        GLES20.glUniform1f(uAlpha, 0.42f)
                        for ((offset, block, _) in stamp.offsets(player.buildRotationSteps)) {
                            drawColoredBox(
                                target.placeX + offset.first + 0.5f,
                                target.placeY + offset.second + 0.5f,
                                target.placeZ + offset.third + 0.5f,
                                0.96f, 0.96f, 0.96f,
                                block.topColor
                            )
                        }
                        GLES20.glUniform1f(uAlpha, 1.0f)
                        drawSelectionBox(target.placeX, target.placeY, target.placeZ, 0xFFB71B)
                    } else {
                        GLES20.glUniform1f(uAlpha, 0.52f)
                        drawColoredBox(
                            target.placeX + 0.5f,
                            target.placeY + 0.5f,
                            target.placeZ + 0.5f,
                            0.98f, 0.98f, 0.98f,
                            selectedBlock.topColor
                        )
                        GLES20.glUniform1f(uAlpha, 1.0f)
                        drawSelectionBox(target.placeX, target.placeY, target.placeZ, 0xFFB71B)
                    }
                } else {
                    drawSelectionBox(target.x, target.y, target.z, 0xFFFFFF)
                }
            }
        }

        // Translucent shimmering water pass last
        val waveBob = sin(elapsedSec * 2.2f) * 0.045f
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, 0f, waveBob, 0f)
        Matrix.multiplyMM(mvpMatrix, 0, vpMatrix, 0, modelMatrix, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvpMatrix, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, modelMatrix, 0)
        GLES20.glUniform1f(uAlpha, 0.72f)
        GLES20.glUniform1f(uVoxelDetail, 2.0f)
        GLES20.glDepthMask(false)
        for (chunk in chunks) {
            val cx = chunk.chunkX * VoxelChunk.SIZE_X + 8f
            val cz = chunk.chunkZ * VoxelChunk.SIZE_Z + 8f
            val ddx = cx - focusX
            val ddz = cz - focusZ
            val distSq = ddx * ddx + ddz * ddz
            if (distSq > cullSq) continue
            if (useFrustumCull && distSq > 676f && (cx - camSmoothX) * fwdX + (cz - camSmoothZ) * fwdZ < -16f) continue
            val gpu = chunkBuffers[VoxelWorld.chunkKey(chunk.chunkX, chunk.chunkZ)] ?: continue
            if (gpu.waterCount > 0 && gpu.waterVbo != 0) {
                drawChunkVbo(gpu.waterVbo, gpu.waterCount)
            }
        }
        GLES20.glDepthMask(true)
        GLES20.glUniform1f(uVoxelDetail, 0.0f)
    }

    private data class Atmosphere(
        val topR: Float, val topG: Float, val topB: Float,
        val horR: Float, val horG: Float, val horB: Float,
        val sunX: Float, val sunY: Float, val sunZ: Float,
        val tintR: Float, val tintG: Float, val tintB: Float,
        val isNight: Boolean
    )

    private fun computeAtmosphere(): Atmosphere {
        val themeTop = world.theme.skyTopDay
        val themeHor = world.theme.skyHorizonDay
        val tr = ((themeTop shr 16) and 0xFF) / 255f
        val tg = ((themeTop shr 8) and 0xFF) / 255f
        val tb = (themeTop and 0xFF) / 255f
        val hr = ((themeHor shr 16) and 0xFF) / 255f
        val hg = ((themeHor shr 8) and 0xFF) / 255f
        val hb = (themeHor and 0xFF) / 255f

        if (autoDayNight) {
            val phase = (elapsedSec * 0.08f) % (Math.PI * 2.0).toFloat()
            val sunY = sin(phase) * 0.85f + 0.15f
            val sunX = cos(phase) * 0.85f
            val daylight = ((sunY + 0.2f) / 1.0f).coerceIn(0f, 1f)
            return Atmosphere(
                topR = 0.05f + (tr - 0.05f) * daylight,
                topG = 0.09f + (tg - 0.09f) * daylight,
                topB = 0.22f + (tb - 0.22f) * daylight,
                horR = 0.10f + (hr - 0.10f) * daylight + (1f - abs(sunY)) * 0.22f,
                horG = 0.14f + (hg - 0.14f) * daylight,
                horB = 0.28f + (hb - 0.28f) * daylight,
                sunX = sunX, sunY = sunY.coerceAtLeast(0.1f), sunZ = 0.35f,
                tintR = 1.0f, tintG = 0.82f + daylight * 0.18f, tintB = 0.68f + daylight * 0.32f,
                isNight = daylight < 0.35f
            )
        }

        return when (timeOfDay) {
            TimeOfDay.MORNING -> Atmosphere(0.38f, 0.66f, 0.98f, 0.94f, 0.90f, 0.84f, 0.72f, 0.60f, 0.30f, 1.0f, 0.95f, 0.86f, false)
            TimeOfDay.DAY -> Atmosphere(tr, tg, tb, hr, hg, hb, 0.45f, 0.86f, 0.38f, 1.0f, 0.98f, 0.93f, false)
            TimeOfDay.SUNSET -> Atmosphere(0.34f, 0.26f, 0.64f, 1.0f, 0.62f, 0.46f, -0.78f, 0.36f, 0.35f, 1.0f, 0.78f, 0.62f, false)
            TimeOfDay.NIGHT -> Atmosphere(0.03f, 0.06f, 0.16f, 0.09f, 0.16f, 0.30f, -0.35f, 0.76f, -0.45f, 0.72f, 0.82f, 1.0f, true)
        }
    }

    private fun drawSkyGradient(atm: Atmosphere) {
        if (skyProgram == 0 || skyQuadVbo == 0) return
        GLES20.glDisable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthMask(false)
        GLES20.glUseProgram(skyProgram)
        GLES20.glUniform3f(uSkyTop, atm.topR, atm.topG, atm.topB)
        GLES20.glUniform3f(uSkyHorizon, atm.horR, atm.horG, atm.horB)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, skyQuadVbo)
        GLES20.glEnableVertexAttribArray(aSkyPos)
        GLES20.glVertexAttribPointer(aSkyPos, 2, GLES20.GL_FLOAT, false, 8, 0)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, 6)
        GLES20.glDepthMask(true)
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
    }

    private fun drawSkyCelestials(atm: Atmosphere, focusX: Float, focusZ: Float) {
        val sx = focusX + atm.sunX * 68f
        val sy = 26f + atm.sunY * 32f
        val sz = focusZ + atm.sunZ * 68f
        // Outer soft sun/moon halo glow
        GLES20.glUniform1f(uAlpha, 0.28f)
        val haloColor = if (atm.isNight) 0x9CD0FF else 0xFFF2A8
        drawColoredBox(sx, sy, sz, 11.5f, 11.5f, 11.5f, haloColor)
        GLES20.glUniform1f(uAlpha, 1.0f)
        val orbColor = if (atm.isNight) 0xE8F2FF else 0xFFE578
        drawColoredBox(sx, sy, sz, 6.2f, 6.2f, 6.2f, orbColor)

        if (atm.isNight) {
            nightStarOffsets.forEachIndexed { i, (ox, sty, oz) ->
                val pulse = 0.28f + abs(sin(elapsedSec * 2.4f + i)) * 0.36f
                drawColoredBox(focusX + ox, sty, focusZ + oz, pulse, pulse, pulse, 0xFFF4B8)
            }
        }
    }

    private fun drawContactShadow(x: Float, y: Float, z: Float, radius: Float) {
        GLES20.glUniform1f(uAlpha, 0.24f)
        drawColoredBox(x, y, z, radius * 1.6f, 0.03f, radius * 1.6f, 0x0A1628)
        GLES20.glUniform1f(uAlpha, 1.0f)
    }

    private fun drawNpcs() {
        val base = scratchBase
        for (npc in world.npcs) {
            Matrix.setIdentityM(base, 0)
            if (npc.kind == NpcKind.CAR) {
                Matrix.translateM(base, 0, npc.x, npc.y + 0.36f, npc.z)
                Matrix.rotateM(base, 0, Math.toDegrees(npc.yaw.toDouble()).toFloat(), 0f, 1f, 0f)
                drawPart(base, 0f, 0f, 0f, 1.4f, 0.55f, 2.5f, npc.colorHex)
                drawPart(base, 0f, 0.46f, 0.1f, 1.2f, 0.46f, 1.25f, npc.accentHex)
                drawPart(base, -0.72f, -0.18f, -0.75f, 0.24f, 0.36f, 0.36f, 0x252D3A)
                drawPart(base, 0.72f, -0.18f, -0.75f, 0.24f, 0.36f, 0.36f, 0x252D3A)
                drawPart(base, -0.72f, -0.18f, 0.75f, 0.24f, 0.36f, 0.36f, 0x252D3A)
                drawPart(base, 0.72f, -0.18f, 0.75f, 0.24f, 0.36f, 0.36f, 0x252D3A)
            } else {
                val hop = abs(sin(npc.phase)) * 0.12f
                val s = if (npc.kind == NpcKind.CHICKEN) 0.55f else 0.88f
                Matrix.translateM(base, 0, npc.x, npc.y + hop, npc.z)
                Matrix.rotateM(base, 0, Math.toDegrees(npc.yaw.toDouble()).toFloat(), 0f, 1f, 0f)
                drawPart(base, 0f, 0.32f * s, 0f, 0.52f * s, 0.42f * s, 0.68f * s, npc.colorHex)
                drawPart(base, 0f, 0.48f * s, -0.34f * s, 0.36f * s, 0.34f * s, 0.34f * s, npc.accentHex)
            }
        }
    }

    private fun drawCheckpoints() {
        if (world.checkpoints.isEmpty()) return
        GLES20.glUniform1f(uAlpha, 0.36f)
        for (cp in world.checkpoints) {
            val isNext = cp.index == activeCheckpointIndex
            val col = if (isNext) 0xFFD23F else 0x3DF5E0
            val beamH = if (isNext) 7.5f + sin(elapsedSec * 5f) * 0.8f else 3.2f
            drawColoredBox(cp.x, 7.0f + beamH / 2f, cp.z, if (isNext) 0.75f else 0.35f, beamH, if (isNext) 0.75f else 0.35f, col)
        }
        GLES20.glUniform1f(uAlpha, 1.0f)
    }

    private fun drawParticles() {
        if (world.particles.isEmpty()) return
        for (p in world.particles) {
            val scale = (p.life / p.maxLife).coerceIn(0f, 1f) * p.size
            drawColoredBox(p.x, p.y, p.z, scale, scale, scale, p.colorHex)
        }
    }

    private fun drawQuizChests() {
        if (world.quizChests.isEmpty()) return
        val base = scratchBase
        for (chest in world.quizChests) {
            if (chest.opened) continue
            val dx = chest.x - player.x
            val dz = chest.z - player.z
            if (dx * dx + dz * dz > 90f * 90f) continue
            // Ornate purple-gold Quiz Chest body
            Matrix.setIdentityM(base, 0)
            Matrix.translateM(base, 0, chest.x, chest.y, chest.z)
            drawPart(base, 0f, 0.34f, 0f, 0.96f, 0.62f, 0.72f, 0x6C48D9)
            drawPart(base, 0f, 0.68f, 0f, 1.02f, 0.24f, 0.78f, 0x8F6BFF)
            // Gold trim + clasp
            drawPart(base, 0f, 0.44f, -0.38f, 0.22f, 0.24f, 0.08f, 0xFFD23F)
            drawPart(base, 0f, 0.60f, 0f, 1.04f, 0.08f, 0.80f, 0xFFD23F)
            // Floating rotating brain crystal beacon above chest
            val bob = sin(elapsedSec * 3.4f + chest.x) * 0.18f
            val spin = elapsedSec * 90f
            Matrix.translateM(base, 0, 0f, 1.38f + bob, 0f)
            Matrix.rotateM(base, 0, spin, 0f, 1f, 0f)
            drawPart(base, 0f, 0f, 0f, 0.32f, 0.32f, 0.32f, 0x40F7FF, 45f, 45f)
            // Soft vertical glowing sky beam so players spot Quiz Chests across hills!
            GLES20.glUniform1f(uAlpha, 0.18f + 0.07f * sin(elapsedSec * 4f + chest.z))
            drawColoredBox(chest.x, chest.y + 4.8f, chest.z, 0.32f, 7.6f, 0.32f, 0xB894FF)
            GLES20.glUniform1f(uAlpha, 1.0f)
        }
    }

    private fun drawWaypointBeacons() {
        val list = waypoints
        if (list.isEmpty()) return
        GLES20.glUniform1f(uAlpha, 0.24f)
        for (wp in list) {
            val dx = wp.x - player.x
            val dz = wp.z - player.z
            if (dx * dx + dz * dz > 160f * 160f) continue
            drawColoredBox(wp.x, wp.y + 18f, wp.z, 0.45f, 36f, 0.45f, wp.colorHex)
        }
        GLES20.glUniform1f(uAlpha, 1.0f)
    }

    private fun drawMissionBeacon() {
        if (!missionTargetActive || cameraMode != CameraViewMode.GAMEPLAY) return
        val mx = missionTargetX
        val mz = missionTargetZ
        val my = if (world.hasChunkAtWorld(mx, mz)) {
            world.findGroundTopPublic(kotlin.math.floor(mx).toInt(), kotlin.math.floor(mz).toInt()).toFloat()
        } else {
            player.y
        }
        val color = missionTargetColorHex
        val pulse = 0.24f + 0.12f * sin(elapsedSec * 4.5f)
        val ringScale = 2.6f + 0.5f * sin(elapsedSec * 3.8f)

        // Glowing ground drop zone pad (lifted to avoid z-fighting)
        GLES20.glUniform1f(uAlpha, pulse + 0.14f)
        drawColoredBox(mx, my + 0.08f, mz, ringScale, 0.08f, ringScale, color)
        GLES20.glUniform1f(uAlpha, pulse + 0.32f)
        drawColoredBox(mx, my + 0.13f, mz, 1.35f, 0.08f, 1.35f, 0xFFFFFF)

        // Tall vertical GPS sky beam visible across the whole map!
        GLES20.glUniform1f(uAlpha, pulse)
        drawColoredBox(mx, my + 24f, mz, 0.72f, 48f, 0.72f, color)
        GLES20.glUniform1f(uAlpha, 0.52f)
        drawColoredBox(mx, my + 24f, mz, 0.26f, 48f, 0.26f, 0xFFFFFF)

        // Floating rotating diamond marker
        GLES20.glUniform1f(uAlpha, 1.0f)
        val bob = sin(elapsedSec * 3.6f) * 0.45f
        val base = scratchBase
        Matrix.setIdentityM(base, 0)
        Matrix.translateM(base, 0, mx, my + 3.4f + bob, mz)
        Matrix.rotateM(base, 0, elapsedSec * 110f, 0f, 1f, 0f)
        drawPart(base, 0f, 0f, 0f, 0.85f, 0.85f, 0.85f, color, 45f, 45f)
        drawPart(base, 0f, 0f, 0f, 0.48f, 0.48f, 0.48f, 0xFFFFFF, 45f, 45f)
    }

    private fun setupCamera() {
        when (cameraMode) {
            CameraViewMode.GAMEPLAY -> {
                val (rawX, rawY, rawZ) = player.computeSafeCameraPosition(world)
                if (player.isFirstPerson) {
                    camSmoothInit = false
                    val (ax, ay, az) = player.getAimDirection()
                    Matrix.setLookAtM(
                        viewMatrix, 0,
                        rawX, rawY, rawZ,
                        rawX + ax * 6f, rawY + ay * 6f, rawZ + az * 6f,
                        0f, 1f, 0f
                    )
                } else {
                    val targetLookX = player.x
                    val targetLookY = player.y + 1.25f
                    val targetLookZ = player.z
                    val jumpDistSq = (rawX - camSmoothX) * (rawX - camSmoothX) +
                        (rawY - camSmoothY) * (rawY - camSmoothY) +
                        (rawZ - camSmoothZ) * (rawZ - camSmoothZ)
                    if (!camSmoothInit || jumpDistSq > 48f) {
                        camSmoothX = rawX; camSmoothY = rawY; camSmoothZ = rawZ
                        lookSmoothX = targetLookX; lookSmoothY = targetLookY; lookSmoothZ = targetLookZ
                        camSmoothInit = true
                    } else {
                        // Ultra-smooth damped chase camera prevents snapping/flicker on steps
                        val lerp = 0.24f
                        camSmoothX += (rawX - camSmoothX) * lerp
                        camSmoothY += (rawY - camSmoothY) * lerp
                        camSmoothZ += (rawZ - camSmoothZ) * lerp
                        val lookLerp = 0.30f
                        lookSmoothX += (targetLookX - lookSmoothX) * lookLerp
                        lookSmoothY += (targetLookY - lookSmoothY) * lookLerp
                        lookSmoothZ += (targetLookZ - lookSmoothZ) * lookLerp
                    }
                    Matrix.setLookAtM(
                        viewMatrix, 0,
                        camSmoothX, camSmoothY, camSmoothZ,
                        lookSmoothX, lookSmoothY, lookSmoothZ,
                        0f, 1f, 0f
                    )
                }
            }
            CameraViewMode.LOBBY_ORBIT -> {
                val angle = elapsedSec * 0.12f + 0.55f
                val radius = 34f
                val cx = world.worldSizeX * 0.5f
                val cz = world.worldSizeZ * 0.5f
                val camX = cx + cos(angle) * radius
                val camZ = cz + sin(angle) * radius
                Matrix.setLookAtM(
                    viewMatrix, 0,
                    camX, 24f + sin(elapsedSec * 0.35f) * 1.8f, camZ,
                    cx, 10.5f, cz,
                    0f, 1f, 0f
                )
            }
            CameraViewMode.AVATAR_PREVIEW -> {
                Matrix.setLookAtM(
                    viewMatrix, 0,
                    0f, 1.25f, 3.65f,
                    0.18f, 0.85f, 0f,
                    0f, 1f, 0f
                )
            }
        }
    }

    private fun uploadChunkToGpu(chunk: VoxelChunk, gpu: ChunkGpuBuffer) {
        if (gpu.opaqueVbo == 0) {
            val ids = IntArray(2)
            GLES20.glGenBuffers(2, ids, 0)
            gpu.opaqueVbo = ids[0]
            gpu.waterVbo = ids[1]
        }
        uploadFloatBuffer(gpu.opaqueVbo, chunk.opaqueVertices)
        gpu.opaqueCount = chunk.opaqueVertexCount
        uploadFloatBuffer(gpu.waterVbo, chunk.waterVertices)
        gpu.waterCount = chunk.waterVertexCount
        gpu.version = chunk.meshVersion
    }

    private fun deleteChunkBuffer(gpu: ChunkGpuBuffer) {
        val ids = intArrayOf(gpu.opaqueVbo, gpu.waterVbo).filter { it != 0 }.toIntArray()
        if (ids.isNotEmpty()) {
            GLES20.glDeleteBuffers(ids.size, ids, 0)
        }
        gpu.opaqueVbo = 0
        gpu.waterVbo = 0
    }

    private fun deleteAllChunkBuffers() {
        for (gpu in chunkBuffers.values) {
            deleteChunkBuffer(gpu)
        }
        chunkBuffers.clear()
    }

    private fun uploadFloatBuffer(vbo: Int, data: FloatArray) {
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, vbo)
        if (data.isEmpty()) {
            GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, 0, null, GLES20.GL_STATIC_DRAW)
            return
        }
        val bb = ByteBuffer.allocateDirect(data.size * 4).order(ByteOrder.nativeOrder())
        val fb = bb.asFloatBuffer()
        fb.put(data).position(0)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, data.size * 4, fb, GLES20.GL_STATIC_DRAW)
    }

    private fun drawChunkVbo(vbo: Int, vertexCount: Int) {
        val stride = VoxelChunk.FLOATS_PER_VERTEX * 4
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, vbo)
        GLES20.glEnableVertexAttribArray(aPos)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, stride, 0)
        GLES20.glEnableVertexAttribArray(aColor)
        GLES20.glVertexAttribPointer(aColor, 3, GLES20.GL_FLOAT, false, stride, 12)
        GLES20.glEnableVertexAttribArray(aNormal)
        GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, stride, 24)
        GLES20.glEnableVertexAttribArray(aAo)
        GLES20.glVertexAttribPointer(aAo, 1, GLES20.GL_FLOAT, false, stride, 36)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, vertexCount)
    }

    private fun drawAvatar(
        px: Float, py: Float, pz: Float,
        facingYaw: Float, walking: Boolean, walkPhase: Float, waving: Boolean
    ) {
        val av = avatarConfig
        val tw = (av.bodyStyle.torsoWidth * 0.92f).coerceIn(0.46f, 0.64f)
        val th = (av.bodyStyle.torsoHeight * 1.12f).coerceIn(0.62f, 0.78f)
        val speedFactor = if (walking) (abs(player.vx) + abs(player.vz)).coerceIn(0.6f, 7f) / 4.5f else 0f
        val legSwing = if (walking) sin(walkPhase) * (24f + speedFactor * 12f) else 0f
        val airPose = !player.isGrounded && player.vehicleMode == VehicleMode.NONE && cameraMode == CameraViewMode.GAMEPLAY
        val crouchOffset = if (player.isCrouching && cameraMode == CameraViewMode.GAMEPLAY) -0.18f else 0f
        val bob = if (walking) abs(cos(walkPhase)) * 0.05f else sin(elapsedSec * 2.4f) * 0.018f
        val leanDeg = when {
            waving -> 0f
            walking -> 6f + speedFactor * 5f
            else -> 0f
        }

        val base = scratchBase
        Matrix.setIdentityM(base, 0)
        Matrix.translateM(base, 0, px, py + crouchOffset + bob, pz)
        Matrix.rotateM(base, 0, Math.toDegrees(facingYaw.toDouble()).toFloat(), 0f, 1f, 0f)
        if (leanDeg != 0f) {
            Matrix.rotateM(base, 0, -leanDeg, 1f, 0f, 0f)
        }

        val lLegSwing = if (airPose) -24f else legSwing
        val rLegSwing = if (airPose) 18f else -legSwing

        // Athletic sculpted legs: thighs + knee pads + tall tapered boots + rubber soles
        val legX = tw * 0.25f
        drawPart(base, -legX, 0.44f, 0f, 0.19f, 0.34f, 0.20f, av.pantsColor, lLegSwing, 0f, 0.17f)
        drawPart(base, legX, 0.44f, 0f, 0.19f, 0.34f, 0.20f, av.pantsColor, rLegSwing, 0f, 0.17f)
        // Knee guards
        drawPart(base, -legX, 0.31f, -0.09f, 0.16f, 0.10f, 0.06f, 0x243447, lLegSwing, 0f, 0.30f)
        drawPart(base, legX, 0.31f, -0.09f, 0.16f, 0.10f, 0.06f, 0x243447, rLegSwing, 0f, 0.30f)
        // Shins / tall armored boots
        drawPart(base, -legX, 0.18f, 0.01f, 0.18f, 0.28f, 0.19f, av.shoeColor, lLegSwing, 0f, 0.40f)
        drawPart(base, legX, 0.18f, 0.01f, 0.18f, 0.28f, 0.19f, av.shoeColor, rLegSwing, 0f, 0.40f)
        // Boot toe + bright athletic sole
        drawPart(base, -legX, 0.06f, -0.06f, 0.18f, 0.10f, 0.28f, av.shoeColor, lLegSwing, 0f, 0.50f)
        drawPart(base, legX, 0.06f, -0.06f, 0.18f, 0.10f, 0.28f, av.shoeColor, rLegSwing, 0f, 0.50f)
        drawPart(base, -legX, 0.025f, -0.05f, 0.19f, 0.04f, 0.29f, 0xDCE6F2, lLegSwing, 0f, 0.53f)
        drawPart(base, legX, 0.025f, -0.05f, 0.19f, 0.04f, 0.29f, 0xDCE6F2, rLegSwing, 0f, 0.53f)

        // Tapered stylized jacket torso: hips + utility belt + sculpted chest + collar + shoulder pads
        val hipY = 0.63f
        drawPart(base, 0f, hipY, 0f, tw * 0.88f, 0.16f, 0.27f, av.pantsColor)
        drawPart(base, 0f, hipY + 0.06f, 0f, tw * 0.94f, 0.08f, 0.30f, 0x202D3D)
        drawPart(base, 0f, hipY + 0.06f, -0.155f, 0.13f, 0.09f, 0.04f, 0xFFD23F)

        val waistY = hipY + 0.24f
        drawPart(base, 0f, waistY, 0f, tw * 0.86f, th * 0.44f, 0.26f, av.shirtColor)
        val chestY = waistY + th * 0.36f
        drawPart(base, 0f, chestY, 0f, tw * 1.06f, th * 0.56f, 0.31f, av.shirtColor)
        // Jacket center accent + subtle glowing chest trim
        drawPart(base, 0f, chestY - 0.06f, -0.16f, 0.08f, th * 0.88f, 0.03f, 0xEEF4FB)
        drawPart(base, 0f, chestY + 0.04f, -0.168f, 0.24f, 0.07f, 0.03f, 0x3DF5E0)
        // Sculpted shoulder armor pauldrons
        drawPart(base, -tw * 0.58f, chestY + 0.10f, 0f, 0.22f, 0.16f, 0.28f, 0x243447)
        drawPart(base, tw * 0.58f, chestY + 0.10f, 0f, 0.22f, 0.16f, 0.28f, 0x243447)
        // Raised jacket collar + neck
        val neckY = chestY + th * 0.30f
        drawPart(base, 0f, neckY + 0.03f, 0.02f, 0.28f, 0.10f, 0.26f, 0x1E2D3F)
        drawPart(base, 0f, neckY + 0.08f, 0f, 0.18f, 0.14f, 0.18f, av.skinColor)

        // Athletic arms + wrist cuffs + fingerless gloves
        val armY = chestY - 0.02f
        val swingAmt = if (player.swingTimer > 0f && cameraMode == CameraViewMode.GAMEPLAY) {
            sin((1f - player.swingTimer / 0.28f) * Math.PI.toFloat()) * -78f
        } else 0f
        val rightArmSwing = when {
            waving -> -135f + sin(elapsedSec * 12f) * 26f
            equippedTool?.role == ToolRole.BLASTER && cameraMode == CameraViewMode.GAMEPLAY -> -84f + swingAmt * 0.22f
            swingAmt != 0f -> -25f + swingAmt
            airPose -> -32f
            else -> legSwing * 0.9f
        }
        val leftArmSwing = if (airPose) 26f else -legSwing * 0.9f

        drawPart(base, -tw * 0.65f, armY, 0f, 0.16f, th * 0.48f, 0.17f, av.shirtColor, leftArmSwing, 0f, th * 0.20f)
        drawPart(base, -tw * 0.65f, armY - th * 0.34f, -0.02f, 0.14f, th * 0.40f, 0.15f, av.skinColor, leftArmSwing, 0f, th * 0.50f)
        drawPart(base, -tw * 0.65f, armY - th * 0.52f, -0.02f, 0.15f, 0.12f, 0.15f, 0x243447, leftArmSwing, 0f, th * 0.68f)

        drawPart(base, tw * 0.65f, armY, 0f, 0.16f, th * 0.48f, 0.17f, av.shirtColor, rightArmSwing, 0f, th * 0.20f)
        drawPart(base, tw * 0.65f, armY - th * 0.34f, -0.02f, 0.14f, th * 0.40f, 0.15f, av.skinColor, rightArmSwing, 0f, th * 0.50f)
        drawPart(base, tw * 0.65f, armY - th * 0.52f, -0.02f, 0.15f, 0.12f, 0.15f, 0x243447, rightArmSwing, 0f, th * 0.68f)

        // Render 3D held Tool or Sci-Fi Blaster in player's right hand!
        equippedTool?.let { tool ->
            if (cameraMode != CameraViewMode.AVATAR_PREVIEW) {
                drawHeldItem(base, tw * 0.68f, armY - 0.14f, -0.34f, tool, rightArmSwing)
            }
        }

        // Refined stylized head (softer proportions + jaw + ears + expressive eyes & brows!)
        val headY = neckY + 0.32f
        drawPart(base, 0f, headY, 0f, 0.42f, 0.43f, 0.41f, av.skinColor)
        drawPart(base, 0f, headY - 0.16f, -0.01f, 0.34f, 0.14f, 0.36f, av.skinColor) // Tapered chin/jaw
        drawPart(base, -0.22f, headY - 0.01f, 0.02f, 0.06f, 0.11f, 0.08f, av.skinColor) // Left ear
        drawPart(base, 0.22f, headY - 0.01f, 0.02f, 0.06f, 0.11f, 0.08f, av.skinColor) // Right ear
        // Subtle nose bridge
        drawPart(base, 0f, headY - 0.03f, -0.215f, 0.055f, 0.075f, 0.055f, av.skinColor)
        // Expressive eyes: white sclera + dark iris + tiny glint
        drawPart(base, -0.095f, headY + 0.025f, -0.205f, 0.09f, 0.068f, 0.03f, 0xFFFFFF)
        drawPart(base, 0.095f, headY + 0.025f, -0.205f, 0.09f, 0.068f, 0.03f, 0xFFFFFF)
        drawPart(base, -0.092f, headY + 0.022f, -0.214f, 0.052f, 0.056f, 0.02f, 0x1A3B66)
        drawPart(base, 0.092f, headY + 0.022f, -0.214f, 0.052f, 0.056f, 0.02f, 0x1A3B66)
        drawPart(base, -0.080f, headY + 0.038f, -0.220f, 0.020f, 0.020f, 0.012f, 0xFFFFFF)
        drawPart(base, 0.104f, headY + 0.038f, -0.220f, 0.020f, 0.020f, 0.012f, 0xFFFFFF)
        // Eyebrows
        drawPart(base, -0.095f, headY + 0.088f, -0.212f, 0.10f, 0.028f, 0.025f, av.hairColor)
        drawPart(base, 0.095f, headY + 0.088f, -0.212f, 0.10f, 0.028f, 0.025f, av.hairColor)
        // Confident smile
        drawPart(base, 0f, headY - 0.115f, -0.206f, 0.12f, 0.032f, 0.025f, 0xC95656)

        when (av.hairStyle) {
            HairStyle.SPIKY -> {
                drawPart(base, 0f, headY + 0.21f, 0.02f, 0.45f, 0.14f, 0.45f, av.hairColor)
                drawPart(base, 0f, headY + 0.06f, 0.20f, 0.43f, 0.28f, 0.10f, av.hairColor)
                drawPart(base, -0.13f, headY + 0.29f, -0.06f, 0.13f, 0.13f, 0.18f, av.hairColor, -14f)
                drawPart(base, 0.02f, headY + 0.31f, -0.08f, 0.14f, 0.14f, 0.20f, av.hairColor, -18f)
                drawPart(base, 0.14f, headY + 0.28f, -0.02f, 0.12f, 0.12f, 0.18f, av.hairColor, -12f)
            }
            HairStyle.BOB -> {
                drawPart(base, 0f, headY + 0.20f, 0.04f, 0.47f, 0.15f, 0.46f, av.hairColor)
                drawPart(base, 0f, headY + 0.00f, 0.20f, 0.46f, 0.36f, 0.12f, av.hairColor)
                drawPart(base, -0.21f, headY + 0.04f, 0.02f, 0.08f, 0.28f, 0.32f, av.hairColor)
                drawPart(base, 0.21f, headY + 0.04f, 0.02f, 0.08f, 0.28f, 0.32f, av.hairColor)
            }
            HairStyle.PONYTAIL -> {
                drawPart(base, 0f, headY + 0.21f, 0.02f, 0.45f, 0.14f, 0.44f, av.hairColor)
                drawPart(base, 0f, headY + 0.04f, 0.20f, 0.42f, 0.24f, 0.10f, av.hairColor)
                drawPart(base, 0f, headY - 0.06f, 0.31f, 0.14f, 0.32f, 0.14f, av.hairColor, 18f)
            }
            HairStyle.FLAT -> {
                drawPart(base, 0f, headY + 0.20f, 0.01f, 0.44f, 0.13f, 0.44f, av.hairColor)
                drawPart(base, 0f, headY + 0.07f, 0.20f, 0.42f, 0.24f, 0.09f, av.hairColor)
            }
        }

        when (av.hatStyle) {
            HatStyle.NONE -> {}
            HatStyle.CAP -> {
                drawPart(base, 0f, headY + 0.25f, 0f, 0.47f, 0.12f, 0.47f, 0xFF6652)
                drawPart(base, 0f, headY + 0.21f, -0.29f, 0.38f, 0.05f, 0.24f, 0xFFB71B)
            }
            HatStyle.BEANIE -> {
                drawPart(base, 0f, headY + 0.27f, 0f, 0.48f, 0.18f, 0.48f, 0x1CB85A)
                drawPart(base, 0f, headY + 0.39f, 0f, 0.13f, 0.13f, 0.13f, 0xFFFFFF)
            }
            HatStyle.CROWN -> {
                drawPart(base, 0f, headY + 0.28f, 0f, 0.44f, 0.10f, 0.44f, 0xFFD23F)
                drawPart(base, -0.14f, headY + 0.36f, -0.14f, 0.08f, 0.11f, 0.08f, 0xFF6652)
                drawPart(base, 0f, headY + 0.38f, -0.14f, 0.08f, 0.14f, 0.08f, 0x3DF5E0)
                drawPart(base, 0.14f, headY + 0.36f, -0.14f, 0.08f, 0.11f, 0.08f, 0xFF6652)
            }
            HatStyle.WIZARD -> {
                drawPart(base, 0f, headY + 0.26f, 0f, 0.62f, 0.05f, 0.62f, 0x7B61FF)
                drawPart(base, 0f, headY + 0.38f, 0f, 0.38f, 0.22f, 0.38f, 0x7B61FF)
                drawPart(base, 0f, headY + 0.55f, 0f, 0.18f, 0.18f, 0.18f, 0xFFD23F)
            }
        }

        when (av.accessoryStyle) {
            AccessoryStyle.NONE -> {}
            AccessoryStyle.BACKPACK -> {
                drawPart(base, 0f, chestY - 0.04f, 0.22f, 0.38f, 0.46f, 0.18f, 0x243447)
                drawPart(base, 0f, chestY + 0.06f, 0.31f, 0.24f, 0.14f, 0.04f, 0xFFB71B)
                // Twin jetpack thruster accents
                drawPart(base, -0.12f, chestY - 0.24f, 0.26f, 0.09f, 0.14f, 0.09f, 0x3DF5E0)
                drawPart(base, 0.12f, chestY - 0.24f, 0.26f, 0.09f, 0.14f, 0.09f, 0x3DF5E0)
            }
            AccessoryStyle.WINGS -> {
                val flap = sin(elapsedSec * 6f) * 14f
                drawPart(base, -0.34f, chestY + 0.04f, 0.19f, 0.48f, 0.30f, 0.05f, 0xFFFFFF, 0f, 18f + flap)
                drawPart(base, 0.34f, chestY + 0.04f, 0.19f, 0.48f, 0.30f, 0.05f, 0xFFFFFF, 0f, -18f - flap)
            }
            AccessoryStyle.CAPE -> drawPart(base, 0f, chestY - 0.18f, 0.20f, 0.44f, 0.72f, 0.05f, 0xFF6652, -14f)
        }
    }

    private fun drawPet(px: Float, py: Float, pz: Float, yaw: Float, hopPhase: Float) {
        val pet = activePet
        val hop = abs(sin(hopPhase)) * 0.18f
        val base = scratchBase
        Matrix.setIdentityM(base, 0)
        Matrix.translateM(base, 0, px, py + hop, pz)
        Matrix.rotateM(base, 0, Math.toDegrees(yaw.toDouble()).toFloat(), 0f, 1f, 0f)

        drawPart(base, 0f, 0.28f, 0f, 0.42f, 0.34f, 0.56f, pet.bodyColor)
        drawPart(base, 0f, 0.50f, -0.22f, 0.38f, 0.34f, 0.36f, pet.bodyColor)
        drawPart(base, 0f, 0.44f, -0.42f, 0.16f, 0.11f, 0.10f, pet.accentColor)
        drawPart(base, -0.10f, 0.54f, -0.405f, 0.06f, 0.07f, 0.04f, 0x162235)
        drawPart(base, 0.10f, 0.54f, -0.405f, 0.06f, 0.07f, 0.04f, 0x162235)
        val earH = if (pet == PetType.CLOUD_BUNNY) 0.28f else 0.14f
        drawPart(base, -0.13f, 0.68f + earH * 0.35f, -0.20f, 0.10f, earH, 0.10f, pet.accentColor)
        drawPart(base, 0.13f, 0.68f + earH * 0.35f, -0.20f, 0.10f, earH, 0.10f, pet.accentColor)
        drawPart(base, 0f, 0.38f, 0.32f, 0.12f, 0.12f, 0.18f, pet.accentColor, sin(elapsedSec * 9f) * 20f)
    }

    private fun drawCollectibleStars() {
        val base = scratchBase
        for (star in world.collectibles) {
            if (star.collected) continue
            val bob = sin(elapsedSec * 3.2f + star.id) * 0.22f
            Matrix.setIdentityM(base, 0)
            Matrix.translateM(base, 0, star.x, star.y + bob, star.z)
            Matrix.rotateM(base, 0, elapsedSec * 95f + star.id * 40f, 0f, 1f, 0f)
            drawPart(base, 0f, 0f, 0f, 0.44f, 0.44f, 0.44f, 0xFFD23F, 45f, 35f)
            drawPart(base, 0f, 0f, 0f, 0.52f, 0.18f, 0.52f, 0xFFF399, 0f, 45f)
        }
    }

    private fun drawHeldItem(parent: FloatArray, hx: Float, hy: Float, hz: Float, item: ItemId, armPitch: Float) {
        when (item.role) {
            ToolRole.PICKAXE -> {
                drawPart(parent, hx, hy, hz, 0.07f, 0.62f, 0.07f, item.handleColor, armPitch + 62f)
                drawPart(parent, hx, hy + 0.12f, hz - 0.24f, 0.54f, 0.12f, 0.12f, item.headColor, armPitch + 62f)
            }
            ToolRole.AXE -> {
                drawPart(parent, hx, hy, hz, 0.07f, 0.58f, 0.07f, item.handleColor, armPitch + 62f)
                drawPart(parent, hx + 0.11f, hy + 0.12f, hz - 0.22f, 0.26f, 0.24f, 0.10f, item.headColor, armPitch + 62f)
            }
            ToolRole.SHOVEL -> {
                drawPart(parent, hx, hy, hz, 0.07f, 0.58f, 0.07f, item.handleColor, armPitch + 62f)
                drawPart(parent, hx, hy + 0.14f, hz - 0.26f, 0.22f, 0.07f, 0.24f, item.headColor, armPitch + 62f)
            }
            ToolRole.BLASTER -> {
                val len = if (item == ItemId.STAR_CANNON) 0.78f else if (item == ItemId.HYPER_BLASTER) 0.66f else 0.56f
                // Grip + Main Chassis + Glowing Energy Barrel + Optical Scope!
                drawPart(parent, hx, hy + 0.04f, hz - 0.02f, 0.12f, 0.22f, 0.12f, 0x3A4556)
                drawPart(parent, hx, hy + 0.16f, hz - 0.22f, 0.16f, 0.17f, len, item.handleColor)
                drawPart(parent, hx, hy + 0.18f, hz - len * 0.62f, 0.10f, 0.10f, 0.34f, item.headColor)
                if (item != ItemId.PULSE_BLASTER) {
                    drawPart(parent, hx, hy + 0.30f, hz - 0.20f, 0.09f, 0.09f, 0.26f, 0x57B8FF)
                }
                if (player.muzzleFlashTimer > 0f) {
                    val flash = 0.24f + sin(elapsedSec * 60f) * 0.06f
                    drawPart(parent, hx, hy + 0.16f, hz - len * 0.92f, flash, flash, flash, item.headColor)
                }
            }
            else -> {}
        }
    }

    private fun drawTargetDrones() {
        if (world.targetDrones.isEmpty()) return
        val base = scratchBase
        for (drone in world.targetDrones) {
            if (drone.popped) continue
            Matrix.setIdentityM(base, 0)
            Matrix.translateM(base, 0, drone.x, drone.y, drone.z)
            Matrix.rotateM(base, 0, elapsedSec * 85f + drone.id * 45f, 0f, 1f, 0f)
            drawPart(base, 0f, 0f, 0f, 0.92f, 0.92f, 0.92f, drone.colorHex, 20f, 20f)
            drawPart(base, 0f, 0f, 0f, 1.38f, 0.14f, 1.38f, 0xFFFFFF, 0f, 0f)
            drawPart(base, 0f, 0.92f, 0f, (drone.hp.toFloat() / drone.maxHp) * 1.1f, 0.14f, 0.14f, 0x42E67B)
        }
    }

    private fun drawBlasterBolts() {
        if (world.blasterBolts.isEmpty()) return
        for (bolt in world.blasterBolts) {
            drawColoredBox(bolt.x, bolt.y, bolt.z, 0.34f, 0.34f, 0.34f, bolt.colorHex)
            drawColoredBox(bolt.x, bolt.y, bolt.z, 0.18f, 0.18f, 0.18f, 0xFFFFFF)
        }
    }

    private fun drawPlayerVehicle(px: Float, py: Float, pz: Float, yaw: Float, mode: VehicleMode) {
        val base = scratchBase
        Matrix.setIdentityM(base, 0)
        Matrix.translateM(base, 0, px, py + 0.32f, pz)
        Matrix.rotateM(base, 0, Math.toDegrees(yaw.toDouble()).toFloat(), 0f, 1f, 0f)
        when (mode) {
            VehicleMode.CAR -> {
                // Sporty Turbo Kart chassis + spoiler + glowing headlights + 4 wheels
                drawPart(base, 0f, 0.08f, 0f, 1.28f, 0.38f, 2.25f, 0xFF7B29)
                drawPart(base, 0f, 0.38f, -0.35f, 1.04f, 0.32f, 0.85f, 0x9CE8FF)
                drawPart(base, 0f, 0.42f, 1.02f, 1.24f, 0.14f, 0.28f, 0x222C3C)
                drawPart(base, -0.38f, 0.12f, -1.14f, 0.22f, 0.14f, 0.08f, 0xFFF285)
                drawPart(base, 0.38f, 0.12f, -1.14f, 0.22f, 0.14f, 0.08f, 0xFFF285)
                drawPart(base, -0.68f, -0.14f, -0.68f, 0.24f, 0.34f, 0.34f, 0x1F2633)
                drawPart(base, 0.68f, -0.14f, -0.68f, 0.24f, 0.34f, 0.34f, 0x1F2633)
                drawPart(base, -0.68f, -0.14f, 0.68f, 0.24f, 0.34f, 0.34f, 0x1F2633)
                drawPart(base, 0.68f, -0.14f, 0.68f, 0.24f, 0.34f, 0.34f, 0x1F2633)
            }
            VehicleMode.BOAT -> {
                val bob = sin(elapsedSec * 4f) * 0.06f
                Matrix.translateM(base, 0, 0f, bob, 0f)
                drawPart(base, 0f, 0f, 0f, 1.48f, 0.38f, 2.45f, 0x9E6434)
                drawPart(base, 0f, 0.22f, 0f, 1.22f, 0.22f, 2.05f, 0x28B8FF)
                drawPart(base, 0f, 0.95f, -0.4f, 0.10f, 1.3f, 0.10f, 0xEED8B5)
                drawPart(base, 0f, 1.22f, -0.25f, 0.95f, 0.72f, 0.08f, 0xFFFFFF)
            }
            VehicleMode.DRAGON -> {
                val flap = sin(elapsedSec * 8.5f) * 28f
                val bob = sin(elapsedSec * 4.5f) * 0.12f
                Matrix.translateM(base, 0, 0f, 0.18f + bob, 0f)
                drawPart(base, 0f, 0.06f, 0f, 0.92f, 0.56f, 1.75f, 0x2CD4B0)
                drawPart(base, 0f, 0.34f, -1.08f, 0.62f, 0.50f, 0.72f, 0x2CD4B0)
                drawPart(base, 0f, 0.28f, -1.48f, 0.38f, 0.26f, 0.36f, 0xFFD23F)
                drawPart(base, 0f, 0.04f, 1.15f, 0.34f, 0.28f, 0.88f, 0xFFD23F)
                drawPart(base, -1.10f, 0.24f, -0.05f, 1.45f, 0.12f, 0.85f, 0x45F2CC, 0f, 14f + flap)
                drawPart(base, 1.10f, 0.24f, -0.05f, 1.45f, 0.12f, 0.85f, 0x45F2CC, 0f, -14f - flap)
            }
            VehicleMode.NONE -> {}
        }
    }

    private fun drawSlimeBots() {
        if (world.slimeBots.isEmpty()) return
        val base = scratchBase
        for (bot in world.slimeBots) {
            if (bot.popped) continue
            val hop = abs(sin(bot.phase)) * if (bot.kind == BotKind.GOLEM) 0.14f else 0.38f
            val squash = 1.0f - abs(sin(bot.phase)) * 0.14f
            Matrix.setIdentityM(base, 0)
            Matrix.translateM(base, 0, bot.x, bot.y + hop, bot.z)
            if (bot.kind == BotKind.GOLEM) {
                // Crystal Guardian Golem (broad shoulders + glowing core!)
                drawPart(base, 0f, 0.95f, 0f, 1.35f, 1.15f, 0.92f, 0x52607A)
                drawPart(base, 0f, 1.05f, -0.48f, 0.42f, 0.42f, 0.12f, 0x40F7FF)
                drawPart(base, -0.88f, 0.82f, 0f, 0.40f, 1.05f, 0.45f, bot.colorHex, sin(bot.phase) * 20f)
                drawPart(base, 0.88f, 0.82f, 0f, 0.40f, 1.05f, 0.45f, bot.colorHex, -sin(bot.phase) * 20f)
                drawPart(base, 0f, 1.72f, 0f, 0.72f, 0.62f, 0.68f, 0x6A7894)
                drawPart(base, -0.16f, 1.76f, -0.35f, 0.14f, 0.12f, 0.08f, 0x40F7FF)
                drawPart(base, 0.16f, 1.76f, -0.35f, 0.14f, 0.12f, 0.08f, 0x40F7FF)
                drawPart(base, 0f, 2.38f, 0f, (bot.hp.toFloat() / bot.maxHp) * 1.4f, 0.15f, 0.14f, 0xFF6B8B)
            } else {
                // Cute bouncy cartoon Slime Bot
                GLES20.glUniform1f(uAlpha, 0.88f)
                drawPart(base, 0f, 0.42f * squash, 0f, 0.92f, 0.84f * squash, 0.92f, bot.colorHex)
                GLES20.glUniform1f(uAlpha, 1.0f)
                drawPart(base, -0.20f, 0.48f * squash, -0.47f, 0.14f, 0.16f, 0.08f, 0x162235)
                drawPart(base, 0.20f, 0.48f * squash, -0.47f, 0.14f, 0.16f, 0.08f, 0x162235)
                drawPart(base, 0f, 1.08f, 0f, (bot.hp.toFloat() / bot.maxHp) * 0.95f, 0.13f, 0.12f, 0x42E67B)
            }
        }
    }

    private fun drawWeatherDrops() {
        val weather = world.weather
        if (weather == WeatherType.CLEAR || world.weatherDrops.isEmpty()) return
        val fx: Float
        val fy: Float
        val fz: Float
        val cHex: Int
        when (weather) {
            WeatherType.RAIN -> { fx = 0.04f; fy = 0.58f; fz = 0.04f; cHex = 0x80D8FF }
            WeatherType.SNOW -> { fx = 0.14f; fy = 0.14f; fz = 0.14f; cHex = 0xFFFFFF }
            WeatherType.PETALS -> { fx = 0.18f; fy = 0.06f; fz = 0.16f; cHex = 0xFFA3D1 }
            WeatherType.CLEAR -> return
        }
        GLES20.glUniform1f(uAlpha, if (weather == WeatherType.RAIN) 0.58f else 0.86f)
        for (d in world.weatherDrops) {
            drawColoredBox(d.x, d.y, d.z, fx, fy, fz, cHex)
        }
        GLES20.glUniform1f(uAlpha, 1.0f)
    }

    private fun drawMiningCrack() {
        val p = world.miningProgress
        if (p <= 0.05f || world.miningY < 0) return
        GLES20.glUniform1f(uAlpha, (0.18f + p * 0.48f).coerceAtMost(0.72f))
        drawColoredBox(
            world.miningX + 0.5f,
            world.miningY + 0.5f,
            world.miningZ + 0.5f,
            1.04f, 1.04f, 1.04f,
            0x181B22
        )
        GLES20.glUniform1f(uAlpha, 1.0f)
        drawSelectionBox(world.miningX, world.miningY, world.miningZ, 0xFF8844)
    }

    private fun drawClouds(focusX: Float, focusZ: Float) {
        val drift = elapsedSec * 0.72f
        GLES20.glUniform1f(uAlpha, 0.90f)
        for (i in cloudX.indices) {
            val relX = (((cloudX[i] + drift + 64f) % 128f) + 128f) % 128f - 64f
            val wx = focusX + relX
            val cy = cloudY[i]
            val wz = focusZ + cloudZ[i]
            drawColoredBox(wx, cy, wz, 7.2f, 1.5f, 4.2f, 0xFFFFFF)
            drawColoredBox(wx + 1.4f, cy + 1.2f, wz + 0.6f, 4.4f, 1.2f, 2.8f, 0xFFFFFF)
            drawColoredBox(wx - 1.6f, cy + 0.7f, wz - 0.5f, 3.6f, 0.9f, 2.4f, 0xEBF4FF)
        }
        GLES20.glUniform1f(uAlpha, 1.0f)
    }

    private fun drawPart(
        parent: FloatArray,
        tx: Float, ty: Float, tz: Float,
        sx: Float, sy: Float, sz: Float,
        colorHex: Int,
        rotX: Float = 0f,
        rotZ: Float = 0f,
        pivotY: Float = 0f
    ) {
        val m = scratchPart
        System.arraycopy(parent, 0, m, 0, 16)
        Matrix.translateM(m, 0, tx, ty + pivotY, tz)
        if (rotX != 0f) Matrix.rotateM(m, 0, rotX, 1f, 0f, 0f)
        if (rotZ != 0f) Matrix.rotateM(m, 0, rotZ, 0f, 0f, 1f)
        Matrix.translateM(m, 0, 0f, -pivotY, 0f)
        Matrix.scaleM(m, 0, sx, sy, sz)

        Matrix.multiplyMM(mvpMatrix, 0, vpMatrix, 0, m, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvpMatrix, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, m, 0)

        val r = ((colorHex shr 16) and 0xFF) / 255f
        val g = ((colorHex shr 8) and 0xFF) / 255f
        val b = (colorHex and 0xFF) / 255f

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, unitCubeVbo)
        val stride = 6 * 4
        GLES20.glEnableVertexAttribArray(aPos)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, stride, 0)
        GLES20.glDisableVertexAttribArray(aColor)
        GLES20.glVertexAttrib3f(aColor, r, g, b)
        GLES20.glEnableVertexAttribArray(aNormal)
        GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, stride, 12)
        GLES20.glDisableVertexAttribArray(aAo)
        GLES20.glVertexAttrib1f(aAo, 1.0f)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, unitCubeVertexCount)
    }

    private fun drawColoredBox(x: Float, y: Float, z: Float, sx: Float, sy: Float, sz: Float, colorHex: Int) {
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, x, y, z)
        Matrix.scaleM(modelMatrix, 0, sx, sy, sz)
        Matrix.multiplyMM(mvpMatrix, 0, vpMatrix, 0, modelMatrix, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvpMatrix, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, modelMatrix, 0)

        val r = ((colorHex shr 16) and 0xFF) / 255f
        val g = ((colorHex shr 8) and 0xFF) / 255f
        val b = (colorHex and 0xFF) / 255f

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, unitCubeVbo)
        val stride = 6 * 4
        GLES20.glEnableVertexAttribArray(aPos)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, stride, 0)
        GLES20.glDisableVertexAttribArray(aColor)
        GLES20.glVertexAttrib3f(aColor, r, g, b)
        GLES20.glEnableVertexAttribArray(aNormal)
        GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, stride, 12)
        GLES20.glDisableVertexAttribArray(aAo)
        GLES20.glVertexAttrib1f(aAo, 1.0f)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, unitCubeVertexCount)
    }

    private fun drawSelectionBox(bx: Int, by: Int, bz: Int, colorHex: Int) {
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, bx + 0.5f, by + 0.5f, bz + 0.5f)
        Matrix.scaleM(modelMatrix, 0, 1.03f, 1.03f, 1.03f)
        Matrix.multiplyMM(mvpMatrix, 0, vpMatrix, 0, modelMatrix, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvpMatrix, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, modelMatrix, 0)
        GLES20.glUniform1f(uAlpha, 0.94f)
        GLES20.glLineWidth(3.5f)

        val r = ((colorHex shr 16) and 0xFF) / 255f
        val g = ((colorHex shr 8) and 0xFF) / 255f
        val b = (colorHex and 0xFF) / 255f

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, lineCubeVbo)
        GLES20.glEnableVertexAttribArray(aPos)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, 12, 0)
        GLES20.glDisableVertexAttribArray(aColor)
        GLES20.glVertexAttrib3f(aColor, r, g, b)
        GLES20.glDisableVertexAttribArray(aNormal)
        GLES20.glVertexAttrib3f(aNormal, 0f, 1f, 0f)
        GLES20.glDisableVertexAttribArray(aAo)
        GLES20.glVertexAttrib1f(aAo, 1.35f)
        GLES20.glDrawArrays(GLES20.GL_LINES, 0, 24)
    }

    private fun createSkyQuadVbo() {
        val v = floatArrayOf(-1f, -1f, 1f, -1f, 1f, 1f, -1f, -1f, 1f, 1f, -1f, 1f)
        val ids = IntArray(1)
        GLES20.glGenBuffers(1, ids, 0)
        skyQuadVbo = ids[0]
        val fb = ByteBuffer.allocateDirect(v.size * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()
        fb.put(v).position(0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, skyQuadVbo)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, v.size * 4, fb, GLES20.GL_STATIC_DRAW)
    }

    private fun createUnitCubeVbo() {
        val v = floatArrayOf(
            -0.5f, 0.5f, -0.5f, 0f, 1f, 0f, -0.5f, 0.5f, 0.5f, 0f, 1f, 0f, 0.5f, 0.5f, 0.5f, 0f, 1f, 0f,
            -0.5f, 0.5f, -0.5f, 0f, 1f, 0f, 0.5f, 0.5f, 0.5f, 0f, 1f, 0f, 0.5f, 0.5f, -0.5f, 0f, 1f, 0f,
            -0.5f, -0.5f, -0.5f, 0f, -1f, 0f, 0.5f, -0.5f, -0.5f, 0f, -1f, 0f, 0.5f, -0.5f, 0.5f, 0f, -1f, 0f,
            -0.5f, -0.5f, -0.5f, 0f, -1f, 0f, 0.5f, -0.5f, 0.5f, 0f, -1f, 0f, -0.5f, -0.5f, 0.5f, 0f, -1f, 0f,
            -0.5f, -0.5f, 0.5f, 0f, 0f, 1f, 0.5f, -0.5f, 0.5f, 0f, 0f, 1f, 0.5f, 0.5f, 0.5f, 0f, 0f, 1f,
            -0.5f, -0.5f, 0.5f, 0f, 0f, 1f, 0.5f, 0.5f, 0.5f, 0f, 0f, 1f, -0.5f, 0.5f, 0.5f, 0f, 0f, 1f,
            0.5f, -0.5f, -0.5f, 0f, 0f, -1f, -0.5f, -0.5f, -0.5f, 0f, 0f, -1f, -0.5f, 0.5f, -0.5f, 0f, 0f, -1f,
            0.5f, -0.5f, -0.5f, 0f, 0f, -1f, -0.5f, 0.5f, -0.5f, 0f, 0f, -1f, 0.5f, 0.5f, -0.5f, 0f, 0f, -1f,
            0.5f, -0.5f, -0.5f, 1f, 0f, 0f, 0.5f, 0.5f, -0.5f, 1f, 0f, 0f, 0.5f, 0.5f, 0.5f, 1f, 0f, 0f,
            0.5f, -0.5f, -0.5f, 1f, 0f, 0f, 0.5f, 0.5f, 0.5f, 1f, 0f, 0f, 0.5f, -0.5f, 0.5f, 1f, 0f, 0f,
            -0.5f, -0.5f, 0.5f, -1f, 0f, 0f, -0.5f, 0.5f, 0.5f, -1f, 0f, 0f, -0.5f, 0.5f, -0.5f, -1f, 0f, 0f,
            -0.5f, -0.5f, 0.5f, -1f, 0f, 0f, -0.5f, 0.5f, -0.5f, -1f, 0f, 0f, -0.5f, -0.5f, -0.5f, -1f, 0f, 0f
        )
        val ids = IntArray(1)
        GLES20.glGenBuffers(1, ids, 0)
        unitCubeVbo = ids[0]
        unitCubeVertexCount = v.size / 6
        val fb: FloatBuffer = ByteBuffer.allocateDirect(v.size * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()
        fb.put(v).position(0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, unitCubeVbo)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, v.size * 4, fb, GLES20.GL_STATIC_DRAW)
    }

    private fun createWireframeCubeVbo() {
        val h = 0.5f
        val v = floatArrayOf(
            -h,-h,-h, h,-h,-h,  h,-h,-h, h,-h,h,  h,-h,h, -h,-h,h,  -h,-h,h, -h,-h,-h,
            -h,h,-h,  h,h,-h,   h,h,-h,  h,h,h,   h,h,h,  -h,h,h,   -h,h,h,  -h,h,-h,
            -h,-h,-h, -h,h,-h,  h,-h,-h, h,h,-h,  h,-h,h, h,h,h,    -h,-h,h, -h,h,h
        )
        val ids = IntArray(1)
        GLES20.glGenBuffers(1, ids, 0)
        lineCubeVbo = ids[0]
        val fb = ByteBuffer.allocateDirect(v.size * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()
        fb.put(v).position(0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, lineCubeVbo)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, v.size * 4, fb, GLES20.GL_STATIC_DRAW)
    }

    private fun buildProgram(vs: String, fs: String): Int {
        val v = compileShader(GLES20.GL_VERTEX_SHADER, vs)
        val f = compileShader(GLES20.GL_FRAGMENT_SHADER, fs)
        if (v == 0 || f == 0) {
            if (v != 0) GLES20.glDeleteShader(v)
            if (f != 0) GLES20.glDeleteShader(f)
            return 0
        }
        val p = GLES20.glCreateProgram()
        GLES20.glAttachShader(p, v)
        GLES20.glAttachShader(p, f)
        GLES20.glLinkProgram(p)
        val linked = IntArray(1)
        GLES20.glGetProgramiv(p, GLES20.GL_LINK_STATUS, linked, 0)
        GLES20.glDeleteShader(v)
        GLES20.glDeleteShader(f)
        if (linked[0] == 0) {
            Log.e("VoxelGLRenderer", "Program link failed: ${GLES20.glGetProgramInfoLog(p)}")
            GLES20.glDeleteProgram(p)
            return 0
        }
        return p
    }

    private fun compileShader(type: Int, src: String): Int {
        val s = GLES20.glCreateShader(type)
        if (s == 0) return 0
        GLES20.glShaderSource(s, src)
        GLES20.glCompileShader(s)
        val compiled = IntArray(1)
        GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, compiled, 0)
        if (compiled[0] == 0) {
            Log.e("VoxelGLRenderer", "Shader compile failed ($type): ${GLES20.glGetShaderInfoLog(s)}")
            GLES20.glDeleteShader(s)
            return 0
        }
        return s
    }

    companion object {
        private const val SKY_VERTEX_SHADER = """
            attribute vec2 aPos;
            varying float vGrad;
            void main() {
                gl_Position = vec4(aPos, 0.999, 1.0);
                vGrad = clamp((aPos.y + 1.0) * 0.5, 0.0, 1.0);
            }
        """

        private const val SKY_FRAGMENT_SHADER = """
            precision mediump float;
            uniform vec3 uSkyTop;
            uniform vec3 uSkyHorizon;
            varying float vGrad;
            void main() {
                float t = smoothstep(0.08, 0.92, vGrad);
                gl_FragColor = vec4(mix(uSkyHorizon, uSkyTop, t), 1.0);
            }
        """

        private const val VERTEX_SHADER = """
            uniform mat4 uMvp;
            uniform mat4 uModel;
            uniform vec3 uSunDir;
            uniform vec3 uSunColor;
            attribute vec3 aPos;
            attribute vec3 aColor;
            attribute vec3 aNormal;
            attribute float aAo;
            varying vec3 vColor;
            varying float vDist;
            varying vec3 vWorldPos;
            varying vec3 vNormal;
            void main() {
                vec4 worldPos = uModel * vec4(aPos, 1.0);
                vWorldPos = worldPos.xyz;
                gl_Position = uMvp * vec4(aPos, 1.0);
                vDist = length(gl_Position.xyz);
                vec3 n = normalize(mat3(uModel) * aNormal);
                vNormal = n;
                float ndl = max(dot(n, normalize(uSunDir)), 0.0);
                float hemi = 0.52 + 0.24 * n.y;
                float rim = pow(1.0 - abs(n.y), 2.0) * 0.12;
                vec3 skyTint = mix(vec3(0.86, 0.88, 0.95), vec3(1.0, 1.02, 1.06), clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
                vec3 light = (skyTint * (hemi + rim) + uSunColor * ndl * 0.62) * aAo;
                vColor = aColor * clamp(light, vec3(0.32), vec3(1.38));
            }
        """

        private const val FRAGMENT_SHADER = """
            precision mediump float;
            uniform vec3 uFogColor;
            uniform float uFogEnd;
            uniform float uAlpha;
            uniform float uTime;
            uniform float uVoxelDetail;
            uniform int uLightCount;
            uniform vec3 uLightPos[4];
            uniform vec3 uLightColor[4];
            varying vec3 vColor;
            varying float vDist;
            varying vec3 vWorldPos;
            varying vec3 vNormal;
            float hash2(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }
            void main() {
                vec3 col = vColor;
                if (uVoxelDetail > 0.5 && uVoxelDetail < 1.5) {
                    // Crisp stylized block bevel border + subtle pixel-grain texture!
                    vec2 uv;
                    if (abs(vNormal.y) > 0.6) uv = vWorldPos.xz;
                    else if (abs(vNormal.x) > 0.6) uv = vWorldPos.zy;
                    else uv = vWorldPos.xy;
                    vec2 f = fract(uv);
                    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
                    float bevel = smoothstep(0.0, 0.075, edge);
                    vec2 pix = floor(uv * 4.0) + floor(vWorldPos.y * 2.0);
                    float grain = (hash2(pix) - 0.5) * 0.07;
                    col = col * (0.91 + 0.09 * bevel) + vec3(grain);

                    // Dynamic warm torch / glowstone / lava / crystal cave lighting (unrolled for GLSL ES 1.00 drivers!)
                    if (uLightCount > 0) {
                        vec3 glowAdd = vec3(0.0);
                        float d0 = length(vWorldPos - uLightPos[0]);
                        float a0 = clamp(1.0 - d0 / 9.0, 0.0, 1.0);
                        glowAdd += uLightColor[0] * (a0 * a0 * 0.42);
                        if (uLightCount > 1) {
                            float d1 = length(vWorldPos - uLightPos[1]);
                            float a1 = clamp(1.0 - d1 / 9.0, 0.0, 1.0);
                            glowAdd += uLightColor[1] * (a1 * a1 * 0.42);
                        }
                        if (uLightCount > 2) {
                            float d2 = length(vWorldPos - uLightPos[2]);
                            float a2 = clamp(1.0 - d2 / 9.0, 0.0, 1.0);
                            glowAdd += uLightColor[2] * (a2 * a2 * 0.42);
                        }
                        if (uLightCount > 3) {
                            float d3 = length(vWorldPos - uLightPos[3]);
                            float a3 = clamp(1.0 - d3 / 9.0, 0.0, 1.0);
                            glowAdd += uLightColor[3] * (a3 * a3 * 0.42);
                        }
                        col += glowAdd;
                    }
                } else if (uVoxelDetail >= 1.5) {
                    // Animated shimmering crystal water caustics
                    float wave = sin(vWorldPos.x * 1.8 + uTime * 3.0) * cos(vWorldPos.z * 1.8 - uTime * 2.4);
                    col += vec3(0.06, 0.11, 0.14) * max(wave, 0.0);
                }
                // Gentle crisp saturation & sunlight punch so voxels pop vividly!
                float luma = dot(col, vec3(0.299, 0.587, 0.114));
                col = mix(vec3(luma), col, 1.14);
                float fogFactor = clamp((vDist - uFogEnd * 0.48) / (uFogEnd * 0.52), 0.0, 1.0);
                fogFactor = fogFactor * fogFactor;
                vec3 finalCol = mix(col, uFogColor, fogFactor * 0.86);
                gl_FragColor = vec4(finalCol, uAlpha);
            }
        """
    }
}
