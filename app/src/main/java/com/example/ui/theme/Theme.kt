package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val VsmartLightColors = lightColorScheme(
    primary = SkyAzure,
    onPrimary = Color.White,
    primaryContainer = SkyAzureContainer,
    onPrimaryContainer = SkyAzureOnContainer,
    secondary = MeadowEmerald,
    onSecondary = Color.White,
    secondaryContainer = MeadowContainer,
    onSecondaryContainer = MeadowOnContainer,
    tertiary = SunlitAmber,
    onTertiary = AmberOnContainer,
    tertiaryContainer = AmberContainer,
    onTertiaryContainer = AmberOnContainer,
    error = CoralPop,
    onError = Color.White,
    errorContainer = CoralContainer,
    background = CloudSurface,
    onBackground = SlateInk,
    surface = CrispWhite,
    onSurface = SlateInk,
    surfaceVariant = Color(0xFFEAF2FC),
    onSurfaceVariant = SlateInkMuted,
    outline = SoftBorder
)

private val VsmartDarkColors = darkColorScheme(
    primary = Color(0xFF4CA8FF),
    onPrimary = Color(0xFF00254D),
    primaryContainer = Color(0xFF0D4480),
    onPrimaryContainer = Color(0xFFD6EAFF),
    secondary = Color(0xFF42D67B),
    onSecondary = Color(0xFF023618),
    secondaryContainer = Color(0xFF104F29),
    onSecondaryContainer = Color(0xFFCFF8DC),
    tertiary = SunlitAmber,
    onTertiary = AmberOnContainer,
    tertiaryContainer = Color(0xFF5A3D00),
    onTertiaryContainer = Color(0xFFFFE6A8),
    error = CoralPop,
    onError = Color.White,
    background = NightIndigo,
    onBackground = NightInk,
    surface = NightCard,
    onSurface = NightInk,
    surfaceVariant = NightCardElevated,
    onSurfaceVariant = NightInkMuted,
    outline = NightBorder
)

val VsmartShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(30.dp)
)

@Composable
fun VsmartWorldTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) VsmartDarkColors else VsmartLightColors
    MaterialTheme(
        colorScheme = colorScheme,
        typography = VsmartTypography,
        shapes = VsmartShapes,
        content = content
    )
}
