package com.portmanteau.app.ui.components

import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import coil.compose.AsyncImage
import com.portmanteau.app.ui.theme.*
import java.text.NumberFormat
import java.util.Locale

fun formatNumber(value: Number?): String {
  if (value == null) return "0"
  return NumberFormat.getNumberInstance(Locale.US).format(value)
}

fun formatShortDate(iso: String?): String {
  if (iso.isNullOrBlank()) return ""
  return iso.take(10)
}

fun resolveMediaUrl(url: String?, serverBaseUrl: String): String {
  val raw = url?.trim().orEmpty()
  if (raw.isEmpty()) return ""
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("content://")) {
    return raw
  }
  val hostBase = serverBaseUrl.trimEnd('/')
  return if (raw.startsWith("/")) "$hostBase$raw" else "$hostBase/$raw"
}

@Composable
fun SurfaceCard(
  modifier: Modifier = Modifier,
  contentPadding: Dp = 16.dp,
  onClick: (() -> Unit)? = null,
  content: @Composable ColumnScope.() -> Unit
) {
  val shape = RoundedCornerShape(18.dp)
  val border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.7f))
  val colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
  if (onClick != null) {
    Card(
      onClick = onClick,
      modifier = modifier.fillMaxWidth(),
      shape = shape,
      border = border,
      colors = colors,
      elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
      Column(modifier = Modifier.padding(contentPadding), content = content)
    }
  } else {
    Card(
      modifier = modifier.fillMaxWidth(),
      shape = shape,
      border = border,
      colors = colors,
      elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
      Column(modifier = Modifier.padding(contentPadding), content = content)
    }
  }
}

@Composable
fun UserAvatar(
  src: String?,
  name: String,
  size: Int = 42,
  verified: Boolean = false,
  online: Boolean = false
) {
  val sizeDp = size.dp
  val initials = remember(name) {
    name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }.take(2)
      .joinToString("") { it.first().uppercaseChar().toString() }.ifEmpty { "P" }
  }

  Box(modifier = Modifier.size(sizeDp)) {
    if (!src.isNullOrBlank()) {
      AsyncImage(
        model = src,
        contentDescription = name,
        contentScale = ContentScale.Crop,
        modifier = Modifier
          .fillMaxSize()
          .clip(CircleShape)
          .background(MaterialTheme.colorScheme.surfaceVariant)
      )
    } else {
      Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
          .fillMaxSize()
          .clip(CircleShape)
          .background(Brush.linearGradient(listOf(Brand600, Brand400)))
      ) {
        Text(
          text = initials,
          color = Color.White,
          fontWeight = FontWeight.Bold,
          fontSize = (size * 0.36f).sp
        )
      }
    }

    if (verified) {
      Icon(
        imageVector = Icons.Filled.Verified,
        contentDescription = "Verified",
        tint = Brand500,
        modifier = Modifier
          .size((size * 0.38f).coerceAtLeast(14f).dp)
          .align(Alignment.BottomEnd)
          .clip(CircleShape)
          .background(MaterialTheme.colorScheme.surface)
          .padding(1.dp)
      )
    } else if (online) {
      Box(
        modifier = Modifier
          .size(11.dp)
          .align(Alignment.BottomEnd)
          .clip(CircleShape)
          .background(Emerald600)
          .border(1.5.dp, MaterialTheme.colorScheme.surface, CircleShape)
      )
    }
  }
}

@Composable
fun StatusBadge(
  status: String,
  label: String? = null,
  modifier: Modifier = Modifier
) {
  val dark = isSystemInDarkTheme()
  val normalized = status.lowercase().trim()
  val (bg, fg) = when (normalized) {
    "accepted", "collaboration active", "completed", "open", "verified", "verified_api", "active", "approved" ->
      if (dark) Emerald900.copy(alpha = 0.65f) to Color(0xFF6EE7B7)
      else Emerald50 to Emerald700
    "shortlisted", "under review", "pending", "pending_oauth", "brand_ambassador" ->
      if (dark) Amber900.copy(alpha = 0.65f) to Color(0xFFFCD34D)
      else Amber50 to Amber800
    "rejected", "suspended", "closed", "removed", "cancelled" ->
      if (dark) Rose900.copy(alpha = 0.65f) to Color(0xFFFDA4AF)
      else Rose50 to Rose700
    "demo_sample" ->
      if (dark) Purple900.copy(alpha = 0.65f) to Color(0xFFC4B5FD)
      else Purple50 to Purple700
    "organization", "influencer", "freelancer", "admin" ->
      MaterialTheme.colorScheme.primaryContainer to MaterialTheme.colorScheme.onPrimaryContainer
    else -> MaterialTheme.colorScheme.surfaceVariant to MaterialTheme.colorScheme.onSurfaceVariant
  }

  Surface(
    modifier = modifier,
    shape = RoundedCornerShape(50),
    color = bg
  ) {
    Text(
      text = (label ?: status.replace('_', ' ')).replaceFirstChar { it.uppercaseChar() },
      color = fg,
      fontSize = 11.sp,
      fontWeight = FontWeight.SemiBold,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
    )
  }
}

@Composable
fun LoadingSkeletonList(count: Int = 3, modifier: Modifier = Modifier) {
  val transition = rememberInfiniteTransition(label = "skeleton")
  val alpha by transition.animateFloat(
    initialValue = 0.35f,
    targetValue = 0.85f,
    animationSpec = infiniteRepeatable(tween(800), RepeatMode.Reverse),
    label = "skeletonAlpha"
  )

  Column(
    modifier = modifier.fillMaxWidth(),
    verticalArrangement = Arrangement.spacedBy(12.dp)
  ) {
    repeat(count) {
      SurfaceCard {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          Box(
            modifier = Modifier
              .size(44.dp)
              .clip(CircleShape)
              .alpha(alpha)
              .background(MaterialTheme.colorScheme.surfaceVariant)
          )
          Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.weight(1f)) {
            Box(
              modifier = Modifier
                .fillMaxWidth(0.55f)
                .height(14.dp)
                .clip(RoundedCornerShape(6.dp))
                .alpha(alpha)
                .background(MaterialTheme.colorScheme.surfaceVariant)
            )
            Box(
              modifier = Modifier
                .fillMaxWidth(0.35f)
                .height(11.dp)
                .clip(RoundedCornerShape(6.dp))
                .alpha(alpha)
                .background(MaterialTheme.colorScheme.surfaceVariant)
            )
          }
        }
        Spacer(Modifier.height(12.dp))
        Box(
          modifier = Modifier
            .fillMaxWidth()
            .height(54.dp)
            .clip(RoundedCornerShape(10.dp))
            .alpha(alpha)
            .background(MaterialTheme.colorScheme.surfaceVariant)
        )
      }
    }
  }
}

@Composable
fun EmptyStateView(
  icon: ImageVector,
  title: String,
  description: String,
  actionLabel: String? = null,
  onAction: (() -> Unit)? = null,
  modifier: Modifier = Modifier
) {
  SurfaceCard(modifier = modifier, contentPadding = 28.dp) {
    Column(
      modifier = Modifier.fillMaxWidth(),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
      Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
          .size(56.dp)
          .clip(CircleShape)
          .background(MaterialTheme.colorScheme.primaryContainer)
      ) {
        Icon(
          imageVector = icon,
          contentDescription = null,
          tint = MaterialTheme.colorScheme.primary,
          modifier = Modifier.size(28.dp)
        )
      }
      Text(
        text = title,
        style = MaterialTheme.typography.titleMedium,
        textAlign = TextAlign.Center
      )
      Text(
        text = description,
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center
      )
      if (!actionLabel.isNullOrBlank() && onAction != null) {
        Spacer(Modifier.height(4.dp))
        Button(onClick = onAction, shape = RoundedCornerShape(12.dp)) {
          Text(actionLabel)
        }
      }
    }
  }
}

@Composable
fun OfflineBanner(isOnline: Boolean) {
  if (!isOnline) {
    Surface(
      color = Rose600,
      modifier = Modifier.fillMaxWidth()
    ) {
      Row(
        modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        Icon(Icons.Outlined.CloudOff, contentDescription = null, tint = Color.White, modifier = Modifier.size(16.dp))
        Text(
          text = "No internet connection. Some live updates may be unavailable.",
          color = Color.White,
          fontSize = 12.sp,
          fontWeight = FontWeight.Medium
        )
      }
    }
  }
}

@Composable
fun VideoPlayerBox(
  videoUrl: String,
  modifier: Modifier = Modifier
) {
  val context = LocalContext.current
  val player = remember(videoUrl) {
    ExoPlayer.Builder(context).build().apply {
      setMediaItem(MediaItem.fromUri(Uri.parse(videoUrl)))
      prepare()
      playWhenReady = false
    }
  }

  DisposableEffect(player) {
    onDispose {
      player.release()
    }
  }

  AndroidView(
    factory = { ctx ->
      PlayerView(ctx).apply {
        this.player = player
        useController = true
        layoutParams = FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
      }
    },
    update = { view -> view.player = player },
    modifier = modifier
      .fillMaxWidth()
      .height(220.dp)
      .clip(RoundedCornerShape(12.dp))
      .background(Color.Black)
  )
}
