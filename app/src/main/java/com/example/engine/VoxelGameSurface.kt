package com.example.engine

import android.annotation.SuppressLint
import android.opengl.GLSurfaceView
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.model.ActiveMission
import com.example.model.AvatarConfig
import com.example.model.BlockType
import com.example.model.GameMode
import com.example.model.GraphicsQuality
import com.example.model.ItemId
import com.example.model.PetType
import com.example.model.TimeOfDay
import com.example.model.WaypointPin
import kotlin.math.abs

/**
 * Jetpack Compose wrapper around OpenGL ES 2.0 GLSurfaceView with drag-to-orbit,
 * pinch-to-zoom, tap-to-build, and lifecycle pause/resume.
 */
@SuppressLint("ClickableViewAccessibility")
@Composable
fun VoxelGameSurface(
    world: VoxelWorld,
    player: PlayerController,
    cameraMode: CameraViewMode,
    avatarConfig: AvatarConfig,
    activePet: PetType,
    timeOfDay: TimeOfDay,
    graphicsQuality: GraphicsQuality,
    gameMode: GameMode,
    cameraSensitivity: Float,
    invertY: Boolean,
    onStarCollected: (StarCollectible) -> Unit,
    selectedBlock: BlockType = BlockType.WOOD_PLANKS,
    activeStamp: BuildStamp? = null,
    activeCheckpointIndex: Int = 0,
    autoDayNight: Boolean = false,
    equippedTool: ItemId? = null,
    waypoints: List<WaypointPin> = emptyList(),
    activeMission: ActiveMission? = null,
    onFpsSample: (Int) -> Unit = {},
    onJumpSound: () -> Unit = {},
    onBounceSound: () -> Unit = {},
    onFootstepSound: () -> Unit = {},
    onSplashSound: () -> Unit = {},
    onThunderSound: () -> Unit = {},
    onCheckpointHit: (CheckpointGate) -> Unit = {},
    onTapWorld: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    val renderer = remember(world, player) {
        VoxelGLRenderer(
            world,
            player,
            onStarCollected,
            onJumpSound,
            onBounceSound,
            onCheckpointHit,
            onFpsSample,
            onFootstepSound,
            onSplashSound,
            onThunderSound
        )
    }

    renderer.cameraMode = cameraMode
    renderer.avatarConfig = avatarConfig
    renderer.activePet = activePet
    renderer.timeOfDay = timeOfDay
    renderer.graphicsQuality = graphicsQuality
    renderer.gameMode = gameMode
    renderer.selectedBlock = selectedBlock
    renderer.activeStamp = activeStamp
    renderer.activeCheckpointIndex = activeCheckpointIndex
    renderer.autoDayNight = autoDayNight
    renderer.equippedTool = equippedTool
    renderer.waypoints = waypoints
    renderer.missionTargetActive = activeMission?.hasGpsTarget == true
    if (activeMission != null && activeMission.hasGpsTarget) {
        renderer.missionTargetX = activeMission.targetX
        renderer.missionTargetZ = activeMission.targetZ
        renderer.missionTargetColorHex = (activeMission.type.accentHex and 0xFFFFFFL).toInt()
    }

    val glView = remember {
        GLSurfaceView(context).apply {
            setEGLContextClientVersion(2)
            preserveEGLContextOnPause = true
            setRenderer(renderer)
            renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
        }
    }

    DisposableEffect(lifecycleOwner, glView) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> glView.onResume()
                Lifecycle.Event.ON_PAUSE -> glView.onPause()
                else -> {}
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            glView.onPause()
        }
    }

    AndroidView(
        factory = {
            var lastX = 0f
            var lastY = 0f
            var downX = 0f
            var downY = 0f
            var moved = false

            val scaleDetector = ScaleGestureDetector(
                context,
                object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
                    override fun onScale(detector: ScaleGestureDetector): Boolean {
                        if (cameraMode == CameraViewMode.GAMEPLAY) {
                            player.adjustZoom(1f / detector.scaleFactor.coerceIn(0.85f, 1.15f))
                        }
                        return true
                    }
                }
            )

            glView.setOnTouchListener { _, event ->
                scaleDetector.onTouchEvent(event)
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        lastX = event.x
                        lastY = event.y
                        downX = event.x
                        downY = event.y
                        moved = false
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        if (event.pointerCount == 1 && !scaleDetector.isInProgress) {
                            val dx = event.x - lastX
                            val dy = event.y - lastY
                            lastX = event.x
                            lastY = event.y
                            if (abs(event.x - downX) > 14f || abs(event.y - downY) > 14f) {
                                moved = true
                            }
                            if (cameraMode == CameraViewMode.GAMEPLAY) {
                                player.rotateCamera(-dx, dy, cameraSensitivity, invertY)
                            } else if (cameraMode == CameraViewMode.AVATAR_PREVIEW) {
                                renderer.avatarSpinYaw += dx * 0.012f
                            }
                        }
                        true
                    }
                    MotionEvent.ACTION_UP -> {
                        if (!moved && !scaleDetector.isInProgress && cameraMode == CameraViewMode.GAMEPLAY) {
                            onTapWorld()
                        }
                        true
                    }
                    else -> false
                }
            }
            glView
        },
        update = {
            renderer.cameraMode = cameraMode
            renderer.avatarConfig = avatarConfig
            renderer.activePet = activePet
            renderer.timeOfDay = timeOfDay
            renderer.graphicsQuality = graphicsQuality
            renderer.gameMode = gameMode
            renderer.selectedBlock = selectedBlock
            renderer.activeStamp = activeStamp
            renderer.activeCheckpointIndex = activeCheckpointIndex
            renderer.autoDayNight = autoDayNight
            renderer.equippedTool = equippedTool
            renderer.waypoints = waypoints
            renderer.missionTargetActive = activeMission?.hasGpsTarget == true
            if (activeMission != null && activeMission.hasGpsTarget) {
                renderer.missionTargetX = activeMission.targetX
                renderer.missionTargetZ = activeMission.targetZ
                renderer.missionTargetColorHex = (activeMission.type.accentHex and 0xFFFFFFL).toInt()
            }
        },
        modifier = modifier
    )
}
