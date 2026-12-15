package com.portmanteau.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColorScheme = lightColorScheme(
  primary = Brand600,
  onPrimary = Color.White,
  primaryContainer = Brand50,
  onPrimaryContainer = Brand800,
  secondary = Brand500,
  onSecondary = Color.White,
  secondaryContainer = Slate100,
  onSecondaryContainer = Slate800,
  tertiary = Emerald600,
  onTertiary = Color.White,
  background = Slate50,
  onBackground = Slate900,
  surface = Color.White,
  onSurface = Slate900,
  surfaceVariant = Slate100,
  onSurfaceVariant = Slate600,
  outline = Slate200,
  outlineVariant = Slate200,
  error = Rose600,
  onError = Color.White
)

private val DarkColorScheme = darkColorScheme(
  primary = Brand400,
  onPrimary = Brand900,
  primaryContainer = Brand900,
  onPrimaryContainer = Brand100,
  secondary = Brand300,
  onSecondary = Brand900,
  secondaryContainer = Slate800,
  onSecondaryContainer = Slate100,
  tertiary = Emerald600,
  onTertiary = Color.White,
  background = Slate950,
  onBackground = Slate50,
  surface = Slate900,
  onSurface = Slate50,
  surfaceVariant = Slate800,
  onSurfaceVariant = Slate300,
  outline = Slate800,
  outlineVariant = Slate700,
  error = Rose600,
  onError = Color.White
)

@Composable
fun PortmanteauTheme(
  themeMode: String = "system",
  content: @Composable () -> Unit
) {
  val darkTheme = when (themeMode.lowercase()) {
    "dark" -> true
    "light" -> false
    else -> isSystemInDarkTheme()
  }

  MaterialTheme(
    colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
    typography = PortmanteauTypography,
    content = content
  )
}
