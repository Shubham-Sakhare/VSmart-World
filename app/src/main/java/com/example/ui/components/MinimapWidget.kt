package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.example.engine.PlayerController
import com.example.engine.VoxelWorld
import com.example.model.ActiveMission
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Live top-down 32x32 sampled minimap showing terrain colors, uncollected golden stars,
 * saved waypoints, player arrow, and a live GTA-style GPS route line to the active mission.
 */
@Composable
fun WorldMinimap(
    world: VoxelWorld,
    player: PlayerController,
    refreshTick: Int,
    waypoints: List<com.example.model.WaypointPin> = emptyList(),
    activeMission: ActiveMission? = null,
    modifier: Modifier = Modifier
) {
    val mapGrid = world.minimapColors
    val gridSize = VoxelWorld.MINIMAP_RES

    Box(
        modifier = modifier
            .size(92.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(Color(0xD00D1B2E))
            .border(1.8.dp, if (activeMission?.hasGpsTarget == true) Color(activeMission.type.accentHex).copy(alpha = 0.8f) else Color.White.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
    ) {
        Canvas(modifier = Modifier.size(92.dp)) {
            val _tick = refreshTick // trigger redraw on edits/movement
            val cellW = size.width / gridSize
            val cellH = size.height / gridSize

            for (gz in 0 until gridSize) {
                for (gx in 0 until gridSize) {
                    val colInt = mapGrid[gz * gridSize + gx]
                    if (colInt != 0) {
                        drawRect(
                            color = Color(colInt or (0xFF shl 24)),
                            topLeft = Offset(gx * cellW, gz * cellH),
                            size = Size(cellW + 0.5f, cellH + 0.5f)
                        )
                    }
                }
            }

            // Golden stars inside current radar range
            val span = VoxelWorld.MINIMAP_RANGE * 2f
            val minX = world.minimapCenterX - VoxelWorld.MINIMAP_RANGE
            val minZ = world.minimapCenterZ - VoxelWorld.MINIMAP_RANGE
            for (star in world.collectibles) {
                if (star.collected) continue
                val nx = (star.x - minX) / span
                val nz = (star.z - minZ) / span
                if (nx in 0f..1f && nz in 0f..1f) {
                    drawCircle(
                        Color(0xFFFFD23F),
                        radius = 2.8.dp.toPx(),
                        center = Offset(nx * size.width, nz * size.height)
                    )
                }
            }

            // Unopened 3D Quiz Chests as glowing violet gems
            for (chest in world.quizChests) {
                if (chest.opened) continue
                val nx = (chest.x - minX) / span
                val nz = (chest.z - minZ) / span
                if (nx in 0f..1f && nz in 0f..1f) {
                    drawCircle(
                        Color(0xFFB894FF),
                        radius = 3.5.dp.toPx(),
                        center = Offset(nx * size.width, nz * size.height)
                    )
                    drawCircle(
                        Color(0xFF40F7FF),
                        radius = 1.5.dp.toPx(),
                        center = Offset(nx * size.width, nz * size.height)
                    )
                }
            }

            // Saved Waypoints (clamped to radar edge so far-away pins stay trackable!)
            for (wp in waypoints) {
                val nx = ((wp.x - minX) / span).coerceIn(0.06f, 0.94f)
                val nz = ((wp.z - minZ) / span).coerceIn(0.06f, 0.94f)
                val cx = nx * size.width
                val cy = nz * size.height
                drawCircle(
                    Color(wp.colorHex or (0xFF shl 24)),
                    radius = 3.5.dp.toPx(),
                    center = Offset(cx, cy)
                )
                drawCircle(
                    Color.White,
                    radius = 1.3.dp.toPx(),
                    center = Offset(cx, cy)
                )
            }

            val px = (((player.x - minX) / span).coerceIn(0.06f, 0.94f)) * size.width
            val pz = (((player.z - minZ) / span).coerceIn(0.06f, 0.94f)) * size.height

            // Active GTA-style GPS mission route line + pulsing destination pin!
            if (activeMission != null && activeMission.hasGpsTarget) {
                val mCol = Color(activeMission.type.accentHex)
                val rawTx = ((activeMission.targetX - minX) / span) * size.width
                val rawTz = ((activeMission.targetZ - minZ) / span) * size.height
                val margin = 7.dp.toPx()
                val tx = rawTx.coerceIn(margin, size.width - margin)
                val tz = rawTz.coerceIn(margin, size.height - margin)

                // Soft glow line + crisp dashed GPS path
                drawLine(
                    color = mCol.copy(alpha = 0.35f),
                    start = Offset(px, pz),
                    end = Offset(tx, tz),
                    strokeWidth = 5.dp.toPx(),
                    cap = StrokeCap.Round
                )
                drawLine(
                    color = mCol,
                    start = Offset(px, pz),
                    end = Offset(tx, tz),
                    strokeWidth = 2.2.dp.toPx(),
                    cap = StrokeCap.Round,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 6f), 0f)
                )

                val offEdge = rawTx < margin || rawTx > size.width - margin || rawTz < margin || rawTz > size.height - margin
                val pulse = if ((refreshTick % 2) == 0) 1.0f else 1.35f
                drawCircle(
                    color = mCol.copy(alpha = 0.38f),
                    radius = (6.5.dp.toPx() * pulse),
                    center = Offset(tx, tz)
                )
                if (offEdge) {
                    // Directional edge arrow pointing toward far-away mission target
                    val dx = rawTx - px
                    val dy = rawTz - pz
                    val len = sqrt(dx * dx + dy * dy).coerceAtLeast(1f)
                    val ux = dx / len
                    val uy = dy / len
                    val perpX = -uy
                    val perpY = ux
                    val edgeArrow = Path().apply {
                        moveTo(tx + ux * 5.dp.toPx(), tz + uy * 5.dp.toPx())
                        lineTo(tx - ux * 3.dp.toPx() + perpX * 4.dp.toPx(), tz - uy * 3.dp.toPx() + perpY * 4.dp.toPx())
                        lineTo(tx - ux * 3.dp.toPx() - perpX * 4.dp.toPx(), tz - uy * 3.dp.toPx() - perpY * 4.dp.toPx())
                        close()
                    }
                    drawPath(edgeArrow, mCol)
                } else {
                    drawCircle(color = mCol, radius = 4.4.dp.toPx(), center = Offset(tx, tz))
                    drawCircle(
                        color = Color.White,
                        radius = 4.4.dp.toPx(),
                        center = Offset(tx, tz),
                        style = Stroke(width = 1.4.dp.toPx())
                    )
                    drawCircle(color = Color.White, radius = 1.5.dp.toPx(), center = Offset(tx, tz))
                }
            }

            // Player directional chevron (drawn on top of GPS line)
            val fx = -sin(player.bodyYaw)
            val fz = -cos(player.bodyYaw)
            val rx = cos(player.bodyYaw)
            val rz = -sin(player.bodyYaw)

            val arrow = Path().apply {
                moveTo(px + fx * 6.5.dp.toPx(), pz + fz * 6.5.dp.toPx())
                lineTo(px - fx * 4.dp.toPx() + rx * 4.2.dp.toPx(), pz - fz * 4.dp.toPx() + rz * 4.2.dp.toPx())
                lineTo(px - fx * 4.dp.toPx() - rx * 4.2.dp.toPx(), pz - fz * 4.dp.toPx() - rz * 4.2.dp.toPx())
                close()
            }
            drawPath(arrow, Color(0xFFFF5A4E))
            drawCircle(Color.White, radius = 2.dp.toPx(), center = Offset(px, pz))
            if (_tick < -1) drawCircle(Color.Transparent, 0f)
        }
    }
}
