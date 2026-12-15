package com.portmanteau.app.ui.screens.feed

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import coil.compose.AsyncImage
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.CommentRequest
import com.portmanteau.app.core.model.CreateReportRequest
import com.portmanteau.app.core.model.Post
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.platform.FileDownloadHelper
import com.portmanteau.app.core.platform.FileUploadHelper
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.theme.Rose600
import kotlinx.coroutines.launch

private val FEED_CATEGORIES = listOf(
  "all" to "All Updates",
  "organizations" to "Organizations",
  "influencers" to "Influencers",
  "freelancers" to "Freelancers",
  "campaigns" to "Campaigns",
  "following" to "Following"
)

private val POST_TYPES = listOf(
  "text" to "General Update",
  "product_promotion" to "Product Promotion",
  "campaign_announcement" to "Campaign Announcement",
  "portfolio_showcase" to "Portfolio Showcase",
  "image" to "Image Post",
  "video" to "Video / Reel"
)

@Composable
fun FeedScreen(
  container: AppContainer,
  initialQuery: String = "",
  onOpenCampaign: (String) -> Unit,
  onOpenOrganization: (String) -> Unit,
  onOpenCreator: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var activeCategory by remember { mutableStateOf("all") }
  var searchQuery by remember { mutableStateOf(initialQuery) }
  var loading by remember { mutableStateOf(true) }
  var posts by remember { mutableStateOf<List<Post>>(emptyList()) }
  var showComposer by remember { mutableStateOf(false) }

  // Composer state
  var newTitle by remember { mutableStateOf("") }
  var newContent by remember { mutableStateOf("") }
  var newPostType by remember { mutableStateOf("text") }
  var newTags by remember { mutableStateOf("") }
  var newMediaUrl by remember { mutableStateOf("") }
  var selectedUris by remember { mutableStateOf<List<Uri>>(emptyList()) }
  var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }
  var posting by remember { mutableStateOf(false) }

  // Comments & Report state
  var expandedComments by remember { mutableStateOf<Set<String>>(emptySet()) }
  var commentDrafts by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
  var reportPostTarget by remember { mutableStateOf<Post?>(null) }
  var reportReason by remember { mutableStateOf("Inappropriate or spam content") }

  fun loadFeed() {
    loading = true
    scope.launch {
      val query = buildMap {
        put("limit", "20")
        if (activeCategory != "all") put("category", activeCategory)
        if (searchQuery.isNotBlank()) put("q", searchQuery.trim())
      }
      runCatching { container.api.getFeed(query) }
        .onSuccess { res ->
          posts = res.data
          loading = false
        }
        .onFailure { err ->
          loading = false
          onShowMessage(NetworkModule.parseApiError(err))
        }
    }
  }

  LaunchedEffect(activeCategory) {
    loadFeed()
  }

  val galleryPicker = rememberLauncherForActivityResult(
    ActivityResultContracts.PickMultipleVisualMedia(4)
  ) { uris ->
    if (uris.isNotEmpty()) {
      selectedUris = (selectedUris + uris).distinct().take(4)
    }
  }

  val cameraLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.TakePicture()
  ) { success ->
    val uri = pendingCameraUri
    if (success && uri != null) {
      selectedUris = (selectedUris + uri).take(4)
    }
  }

  val cameraPermissionLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestPermission()
  ) { granted ->
    if (granted) {
      val uri = FileUploadHelper.createCameraImageUri(context)
      pendingCameraUri = uri
      cameraLauncher.launch(uri)
    } else {
      onShowMessage("Camera permission is required to take a photo.")
    }
  }

  Column(modifier = Modifier.fillMaxSize()) {
    // Category Chips
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rememberScrollState())
        .padding(horizontal = 16.dp, vertical = 10.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
      FEED_CATEGORIES.forEach { (value, label) ->
        FilterChip(
          selected = activeCategory == value,
          onClick = { activeCategory = value },
          label = { Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }
        )
      }
    }

    LazyColumn(
      modifier = Modifier.fillMaxSize(),
      contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 24.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
      // Search + Compose Row
      item {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
          ) {
            OutlinedTextField(
              value = searchQuery,
              onValueChange = { searchQuery = it },
              placeholder = { Text("Search feed posts, #tags...") },
              singleLine = true,
              leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
              trailingIcon = {
                if (searchQuery.isNotEmpty()) {
                  IconButton(onClick = { searchQuery = ""; loadFeed() }) {
                    Icon(Icons.Outlined.Close, contentDescription = "Clear")
                  }
                }
              },
              shape = RoundedCornerShape(14.dp),
              modifier = Modifier.weight(1f)
            )
            FilledTonalButton(onClick = { loadFeed() }, shape = RoundedCornerShape(14.dp), modifier = Modifier.height(52.dp)) {
              Text("Go")
            }
          }

          SurfaceCard(contentPadding = 14.dp, onClick = { showComposer = !showComposer }) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
              UserAvatar(src = me?.avatarUrl, name = me?.fullName ?: "User", size = 38, verified = me?.isVerified == true)
              Text(
                text = "Share a campaign, reel, product, or update...",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.weight(1f)
              )
              Icon(
                imageVector = if (showComposer) Icons.Outlined.ExpandLess else Icons.Outlined.EditNote,
                contentDescription = "Compose",
                tint = MaterialTheme.colorScheme.primary
              )
            }
          }

          if (showComposer) {
            SurfaceCard(contentPadding = 16.dp) {
              Text("Create Post", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(10.dp))

              OutlinedTextField(
                value = newTitle,
                onValueChange = { newTitle = it },
                label = { Text("Headline (optional)") },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = newContent,
                onValueChange = { newContent = it },
                label = { Text("What's happening?") },
                minLines = 3,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))

              // Post Type Chips
              Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                POST_TYPES.forEach { (typeVal, typeLabel) ->
                  FilterChip(
                    selected = newPostType == typeVal,
                    onClick = { newPostType = typeVal },
                    label = { Text(typeLabel, fontSize = 11.sp) }
                  )
                }
              }
              Spacer(Modifier.height(8.dp))

              OutlinedTextField(
                value = newTags,
                onValueChange = { newTags = it },
                label = { Text("Tags (comma separated)") },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = newMediaUrl,
                onValueChange = { newMediaUrl = it },
                label = { Text("Media URL (optional)") },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(10.dp))

              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
              ) {
                OutlinedButton(
                  onClick = {
                    galleryPicker.launch(
                      PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageAndVideo)
                    )
                  },
                  shape = RoundedCornerShape(12.dp)
                ) {
                  Icon(Icons.Outlined.PhotoLibrary, contentDescription = null, modifier = Modifier.size(16.dp))
                  Spacer(Modifier.width(4.dp))
                  Text("Gallery (${selectedUris.size}/4)", fontSize = 12.sp)
                }

                OutlinedButton(
                  onClick = {
                    val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                    if (granted) {
                      val uri = FileUploadHelper.createCameraImageUri(context)
                      pendingCameraUri = uri
                      cameraLauncher.launch(uri)
                    } else {
                      cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                    }
                  },
                  shape = RoundedCornerShape(12.dp)
                ) {
                  Icon(Icons.Outlined.PhotoCamera, contentDescription = null, modifier = Modifier.size(16.dp))
                  Spacer(Modifier.width(4.dp))
                  Text("Camera", fontSize = 12.sp)
                }
              }

              if (selectedUris.isNotEmpty()) {
                Spacer(Modifier.height(6.dp))
                TextButton(onClick = { selectedUris = emptyList() }) {
                  Text("Clear ${selectedUris.size} selected file(s)", fontSize = 12.sp, color = Rose600)
                }
              }

              Spacer(Modifier.height(8.dp))
              Button(
                onClick = {
                  if (newContent.isBlank()) return@Button
                  posting = true
                  scope.launch {
                    val parts = selectedUris.mapNotNull { uri ->
                      FileUploadHelper.uriToMultipartPart(context, uri, "mediaFiles").getOrElse { err ->
                        onShowMessage(err.message ?: "Failed to attach file.")
                        null
                      }
                    }
                    runCatching {
                      container.api.createPost(
                        title = newTitle.trim().takeIf { it.isNotEmpty() }?.let { FileUploadHelper.textPart(it) },
                        content = FileUploadHelper.textPart(newContent.trim()),
                        postType = FileUploadHelper.textPart(newPostType),
                        tags = newTags.trim().takeIf { it.isNotEmpty() }?.let { FileUploadHelper.textPart(it) },
                        mediaUrl = newMediaUrl.trim().takeIf { it.isNotEmpty() }?.let { FileUploadHelper.textPart(it) },
                        mediaFiles = parts
                      )
                    }.onSuccess { res ->
                      posting = false
                      res.data?.let { created -> posts = listOf(created) + posts }
                      newTitle = ""
                      newContent = ""
                      newTags = ""
                      newMediaUrl = ""
                      selectedUris = emptyList()
                      showComposer = false
                      onShowMessage("Post published!")
                    }.onFailure { err ->
                      posting = false
                      onShowMessage(NetworkModule.parseApiError(err))
                    }
                  }
                },
                enabled = !posting && newContent.isNotBlank(),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              ) {
                Text(if (posting) "Publishing..." else "Publish Post", fontWeight = FontWeight.Bold)
              }
            }
          }
        }
      }

      if (loading) {
        item { LoadingSkeletonList(3) }
      } else if (posts.isEmpty()) {
        item {
          EmptyStateView(
            icon = Icons.Outlined.DynamicFeed,
            title = "No posts in this feed yet",
            description = "Follow creators and brands or switch feed categories to see active updates.",
            actionLabel = "Show All Updates",
            onAction = { activeCategory = "all" }
          )
        }
      } else {
        items(posts, key = { it._id }) { post ->
          val author = post.author
          val openAuthorProfile = {
            val authorId = author?._id.orEmpty()
            if (authorId.isNotEmpty()) {
              if (author?.role == "organization") onOpenOrganization(authorId) else onOpenCreator(authorId)
            }
          }

          SurfaceCard(contentPadding = 16.dp) {
            // Post Header
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.Top
            ) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                  .weight(1f)
                  .clickable { openAuthorProfile() }
              ) {
                UserAvatar(
                  src = resolveMediaUrl(author?.avatarUrl, serverBase),
                  name = author?.fullName ?: "User",
                  size = 42,
                  verified = author?.isVerified == true
                )
                Column {
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(author?.fullName ?: "User", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    StatusBadge(post.authorRole)
                  }
                  Text(
                    text = "${post.postType.replace('_', ' ')} • ${formatShortDate(post.createdAt)}",
                    fontSize = 11.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                  )
                }
              }

              Row(verticalAlignment = Alignment.CenterVertically) {
                if (me != null && author != null && me?._id != author._id) {
                  TextButton(onClick = {
                    scope.launch {
                      runCatching { container.api.toggleFollow(author._id) }
                        .onSuccess { res ->
                          val following = res.data?.following == true
                          posts = posts.map { p ->
                            if (p.author?._id == author._id) p.copy(isFollowingAuthor = following) else p
                          }
                        }
                        .onFailure { err -> onShowMessage(NetworkModule.parseApiError(err)) }
                    }
                  }) {
                    Text(if (post.isFollowingAuthor) "Following" else "+ Follow", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                  }
                }
                if (me != null && (me?._id == author?._id || me?.role == "admin")) {
                  IconButton(onClick = {
                    scope.launch {
                      runCatching { container.api.deletePost(post._id) }
                        .onSuccess {
                          posts = posts.filterNot { it._id == post._id }
                          onShowMessage("Post deleted.")
                        }
                        .onFailure { err -> onShowMessage(NetworkModule.parseApiError(err)) }
                    }
                  }) {
                    Icon(Icons.Outlined.DeleteOutline, contentDescription = "Delete", tint = Rose600, modifier = Modifier.size(18.dp))
                  }
                }
                IconButton(onClick = { reportPostTarget = post }) {
                  Icon(Icons.Outlined.Flag, contentDescription = "Report", modifier = Modifier.size(18.dp))
                }
              }
            }

            if (post.isDemoData) {
              Spacer(Modifier.height(6.dp))
              StatusBadge("demo_sample", label = "Demo Sample")
            }

            if (post.title.isNotBlank()) {
              Spacer(Modifier.height(10.dp))
              Text(post.title, style = MaterialTheme.typography.titleMedium)
            }
            Spacer(Modifier.height(6.dp))
            Text(post.content, style = MaterialTheme.typography.bodyMedium)

            if (post.tags.isNotEmpty()) {
              Spacer(Modifier.height(8.dp))
              Text(
                text = post.tags.joinToString(" ") { "#$it" },
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                color = MaterialTheme.colorScheme.primary
              )
            }

            // Linked Campaign Banner
            post.linkedCampaign?.let { lc ->
              Spacer(Modifier.height(12.dp))
              Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f),
                onClick = { onOpenCampaign(lc._id) },
                modifier = Modifier.fillMaxWidth()
              ) {
                Row(
                  modifier = Modifier.padding(12.dp),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.SpaceBetween
                ) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text("LINKED CAMPAIGN", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                    Text(lc.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                  }
                  Text("View →", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                }
              }
            }

            // Media
            post.media.forEach { m ->
              val resolvedUrl = resolveMediaUrl(m.url, serverBase)
              if (resolvedUrl.isNotBlank()) {
                Spacer(Modifier.height(12.dp))
                if (m.mediaType == "video") {
                  VideoPlayerBox(videoUrl = resolvedUrl)
                } else {
                  AsyncImage(
                    model = resolvedUrl,
                    contentDescription = post.title.ifBlank { "Post image" },
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                      .fillMaxWidth()
                      .heightIn(min = 180.dp, max = 300.dp)
                      .clip(RoundedCornerShape(14.dp))
                  )
                }
              }
            }

            Spacer(Modifier.height(10.dp))
            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
            Spacer(Modifier.height(6.dp))

            // Engagement Bar
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically
            ) {
              Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = {
                  scope.launch {
                    runCatching { container.api.toggleLike(post._id) }
                      .onSuccess { res ->
                        res.data?.let { d ->
                          posts = posts.map { p ->
                            if (p._id == post._id) p.copy(isLiked = d.liked, likesCount = d.likesCount) else p
                          }
                        }
                      }
                      .onFailure { err -> onShowMessage(NetworkModule.parseApiError(err)) }
                  }
                }) {
                  Icon(
                    imageVector = if (post.isLiked) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder,
                    contentDescription = "Like",
                    tint = if (post.isLiked) Rose600 else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp)
                  )
                  Spacer(Modifier.width(4.dp))
                  Text("${post.likesCount}", fontSize = 12.sp)
                }

                TextButton(onClick = {
                  expandedComments = if (expandedComments.contains(post._id)) {
                    expandedComments - post._id
                  } else {
                    expandedComments + post._id
                  }
                }) {
                  Icon(Icons.Outlined.ChatBubbleOutline, contentDescription = "Comments", modifier = Modifier.size(18.dp))
                  Spacer(Modifier.width(4.dp))
                  Text("${post.commentsCount}", fontSize = 12.sp)
                }

                TextButton(onClick = {
                  scope.launch {
                    runCatching { container.api.sharePost(post._id) }
                      .onSuccess { res ->
                        res.data?.let { d ->
                          posts = posts.map { p -> if (p._id == post._id) p.copy(sharesCount = d.sharesCount) else p }
                        }
                        FileDownloadHelper.shareText(
                          context,
                          post.title.ifBlank { "Portmanteau Update" },
                          "${author?.fullName ?: "Portmanteau"}: ${post.content}"
                        )
                      }
                  }
                }) {
                  Icon(Icons.Outlined.Share, contentDescription = "Share", modifier = Modifier.size(18.dp))
                  Spacer(Modifier.width(4.dp))
                  Text("${post.sharesCount}", fontSize = 12.sp)
                }
              }

              TextButton(onClick = openAuthorProfile) {
                Text("Profile →", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
              }
            }

            // Comments Thread
            if (expandedComments.contains(post._id)) {
              Spacer(Modifier.height(6.dp))
              Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                post.comments.forEach { c ->
                  Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    Column(modifier = Modifier.padding(10.dp)) {
                      Text(c.author?.fullName ?: "User", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                      Text(c.content, fontSize = 13.sp)
                    }
                  }
                }

                val draft = commentDrafts[post._id].orEmpty()
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  OutlinedTextField(
                    value = draft,
                    onValueChange = { commentDrafts = commentDrafts + (post._id to it) },
                    placeholder = { Text("Write a comment...") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f)
                  )
                  Button(
                    onClick = {
                      val text = draft.trim()
                      if (text.isEmpty()) return@Button
                      scope.launch {
                        runCatching { container.api.addComment(post._id, CommentRequest(text)) }
                          .onSuccess { res ->
                            res.data?.let { d ->
                              posts = posts.map { p ->
                                if (p._id == post._id) p.copy(comments = d.comments, commentsCount = d.commentsCount) else p
                              }
                            }
                            commentDrafts = commentDrafts + (post._id to "")
                          }
                          .onFailure { err -> onShowMessage(NetworkModule.parseApiError(err)) }
                      }
                    },
                    shape = RoundedCornerShape(12.dp)
                  ) {
                    Text("Post", fontSize = 12.sp)
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  reportPostTarget?.let { target ->
    AlertDialog(
      onDismissRequest = { reportPostTarget = null },
      title = { Text("Report Post", fontWeight = FontWeight.Bold) },
      text = {
        OutlinedTextField(
          value = reportReason,
          onValueChange = { reportReason = it },
          label = { Text("Reason") },
          minLines = 2,
          modifier = Modifier.fillMaxWidth()
        )
      },
      confirmButton = {
        Button(onClick = {
          val reason = reportReason.trim().ifBlank { "Inappropriate or spam content" }
          reportPostTarget = null
          scope.launch {
            runCatching {
              container.api.createReport(CreateReportRequest("post", target._id, reason))
            }.onSuccess {
              onShowMessage("Post reported to Portmanteau moderation team.")
            }.onFailure { err ->
              onShowMessage(NetworkModule.parseApiError(err))
            }
          }
        }) { Text("Submit Report") }
      },
      dismissButton = {
        TextButton(onClick = { reportPostTarget = null }) { Text("Cancel") }
      }
    )
  }
}
