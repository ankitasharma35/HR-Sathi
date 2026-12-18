package com.easyhr.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val SoftBluePrimary = Color(0xFF2563EB)
val SoftBlueLight = Color(0xFFEFF6FF)
val SoftBlueBorder = Color(0xFFBFDBFE)
val CanvasBackground = Color(0xFFF4F7FB)
val SurfaceWhite = Color(0xFFFFFFFF)
val TextDark = Color(0xFF0F172A)
val TextMuted = Color(0xFF64748B)
val PresentGreen = Color(0xFF15803D)
val PresentGreenBg = Color(0xFFECFDF5)
val AbsentRed = Color(0xFFBE123C)
val AbsentRedBg = Color(0xFFFFF1F2)
val LeaveAmber = Color(0xFFB45309)
val LeaveAmberBg = Color(0xFFFFFBEB)

private val EasyHrColorScheme = lightColorScheme(
    primary = SoftBluePrimary,
    onPrimary = Color.White,
    primaryContainer = SoftBlueLight,
    onPrimaryContainer = Color(0xFF1E3A8A),
    background = CanvasBackground,
    onBackground = TextDark,
    surface = SurfaceWhite,
    onSurface = TextDark,
    surfaceVariant = Color(0xFFF8FAFC),
    onSurfaceVariant = TextMuted,
    outline = Color(0xFFE2E8F0),
)

@Composable
fun EasyHrTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = EasyHrColorScheme,
        content = content,
    )
}
