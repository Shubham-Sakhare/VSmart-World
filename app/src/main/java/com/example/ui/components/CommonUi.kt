package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.MonetizationOn
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.model.BlockType
import com.example.ui.theme.FredokaFontFamily
import com.example.ui.theme.SunlitAmber
import com.example.ui.theme.SunlitAmberDark

/**
 * Tactile 3D-beveled toybox game button with crisp bottom lip and minimum 48dp touch target.
 */
@Composable
fun GamePillButton(
    text: String,
    icon: ImageVector? = null,
    onClick: () -> Unit,
    containerColor: Color = MaterialTheme.colorScheme.primary,
    shadowColor: Color = containerColor.copy(alpha = 0.65f),
    contentColor: Color = Color.White,
    height: Dp = 52.dp,
    modifier: Modifier = Modifier,
    testTag: String = ""
) {
    val shape = RoundedCornerShape(18.dp)
    Box(
        modifier = modifier
            .height(height + 4.dp)
            .shadow(4.dp, shape, ambientColor = shadowColor, spotColor = shadowColor)
            .clip(shape)
            .background(shadowColor)
            .clickable(onClick = onClick)
            .then(if (testTag.isNotEmpty()) Modifier.testTag(testTag) else Modifier)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(height)
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        listOf(containerColor, containerColor.copy(alpha = 0.92f))
                    )
                )
                .border(1.5.dp, Color.White.copy(alpha = 0.35f), shape),
            contentAlignment = Alignment.Center
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
                modifier = Modifier.padding(horizontal = 18.dp)
            ) {
                if (icon != null) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = contentColor,
                        modifier = Modifier.size(22.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                }
                Text(
                    text = text,
                    color = contentColor,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
fun CoinBadge(
    coins: Int,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null
) {
    Surface(
        shape = CircleShape,
        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.94f),
        shadowElevation = 3.dp,
        modifier = modifier
            .border(1.5.dp, SunlitAmber.copy(alpha = 0.7f), CircleShape)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.MonetizationOn,
                contentDescription = "Coins",
                tint = SunlitAmberDark,
                modifier = Modifier.size(20.dp)
            )
            Spacer(Modifier.width(5.dp))
            Text(
                text = coins.toString(),
                style = MaterialTheme.typography.titleSmall,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface
            )
        }
    }
}

@Composable
fun StarCounterBadge(collected: Int, total: Int, modifier: Modifier = Modifier) {
    Surface(
        shape = CircleShape,
        color = Color(0xCC162235),
        modifier = modifier.border(1.dp, SunlitAmber.copy(alpha = 0.65f), CircleShape)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.Star,
                contentDescription = "Stars collected",
                tint = SunlitAmber,
                modifier = Modifier.size(16.dp)
            )
            Spacer(Modifier.width(4.dp))
            Text(
                text = "$collected/$total",
                color = Color.White,
                fontFamily = FredokaFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp
            )
        }
    }
}

@Composable
fun VsmartScreenHeader(
    title: String,
    subtitle: String? = null,
    coins: Int? = null,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Surface(
            shape = CircleShape,
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 2.dp,
            modifier = Modifier.border(1.dp, MaterialTheme.colorScheme.outline, CircleShape)
        ) {
            IconButton(
                onClick = onBack,
                modifier = Modifier.testTag("header_back_button")
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Back",
                    tint = MaterialTheme.colorScheme.onSurface
                )
            }
        }
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            if (subtitle != null) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        if (trailing != null) {
            trailing()
        } else if (coins != null) {
            CoinBadge(coins = coins)
        }
    }
}

/**
 * Isometric miniature 3D voxel block icon rendered on Compose Canvas.
 */
@Composable
fun IsometricBlockSwatch(
    block: BlockType,
    size: Dp = 34.dp,
    modifier: Modifier = Modifier
) {
    val top = Color(block.topColor or (0xFF shl 24))
    val side = Color(block.sideColor or (0xFF shl 24))
    val shade = side.copy(
        red = side.red * 0.78f,
        green = side.green * 0.78f,
        blue = side.blue * 0.78f
    )
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val cx = w * 0.5f
        val topY = h * 0.08f
        val midY = h * 0.34f
        val lowMidY = h * 0.56f
        val botY = h * 0.90f
        val lx = w * 0.12f
        val rx = w * 0.88f

        val topPath = Path().apply {
            moveTo(cx, topY)
            lineTo(rx, midY)
            lineTo(cx, lowMidY)
            lineTo(lx, midY)
            close()
        }
        val leftPath = Path().apply {
            moveTo(lx, midY)
            lineTo(cx, lowMidY)
            lineTo(cx, botY)
            lineTo(lx, h * 0.68f)
            close()
        }
        val rightPath = Path().apply {
            moveTo(cx, lowMidY)
            lineTo(rx, midY)
            lineTo(rx, h * 0.68f)
            lineTo(cx, botY)
            close()
        }
        drawPath(topPath, top)
        drawPath(leftPath, side)
        drawPath(rightPath, shade)
        drawLine(Color.White.copy(alpha = 0.45f), Offset(lx, midY), Offset(cx, topY), strokeWidth = 1.5f)
        drawLine(Color.White.copy(alpha = 0.35f), Offset(cx, topY), Offset(rx, midY), strokeWidth = 1.5f)
    }
}

@Composable
fun FloatingGameToast(message: String?, modifier: Modifier = Modifier) {
    AnimatedVisibility(
        visible = message != null,
        enter = fadeIn() + slideInVertically { -it },
        exit = fadeOut() + slideOutVertically { -it },
        modifier = modifier
    ) {
        if (message != null) {
            Surface(
                shape = CircleShape,
                color = Color(0xE8162235),
                shadowElevation = 6.dp,
                modifier = Modifier.border(1.dp, Color.White.copy(alpha = 0.25f), CircleShape)
            ) {
                Text(
                    text = message,
                    color = Color.White,
                    fontFamily = FredokaFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                )
            }
        }
    }
}
