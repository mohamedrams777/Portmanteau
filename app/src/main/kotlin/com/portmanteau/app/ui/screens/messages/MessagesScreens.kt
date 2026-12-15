package com.portmanteau.app.ui.screens.messages

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import coil.compose.AsyncImage
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.ChatMessage
import com.portmanteau.app.core.model.Conversation
import com.portmanteau.app.core.model.User
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.platform.FileDownloadHelper
import com.portmanteau.app.core.platform.FileUploadHelper
import com.portmanteau.app.ui.components.*
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ConversationsListScreen(
  container: AppContainer,
  onOpenChatRoom: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var loading by remember { mutableStateOf(true) }
  var conversations by remember { mutableStateOf<List<Conversation>>(emptyList()) }

  fun loadConversations() {
    scope.launch {
      runCatching { container.api.getConversations() }
        .onSuccess { res ->
          conversations = res.data.orEmpty()
          loading = false
        }
        .onFailure { err ->
          loading = false
          onShowMessage(NetworkModule.parseApiError(err))
        }
    }
  }

  LaunchedEffect(Unit) {
    loadConversations()
  }

  LaunchedEffect(Unit) {
    container.socketManager.messageFlow.collect {
      loadConversations()
    }
  }

  LaunchedEffect(Unit) {
    container.socketManager.presenceFlow.collect { evt ->
      conversations = conversations.map { conv ->
        conv.copy(
          participants = conv.participants.map { p ->
            if (p._id == evt.userId) p.copy(online = evt.online) else p
          }
        )
      }
    }
  }

  LazyColumn(
    modifier = Modifier.fillMaxSize(),
    contentPadding = PaddingValues(16.dp),
    verticalArrangement = Arrangement.spacedBy(10.dp)
  ) {
    if (loading) {
      item { LoadingSkeletonList(3) }
    } else if (conversations.isEmpty()) {
      item {
        EmptyStateView(
          icon = Icons.Outlined.Forum,
          title = "No conversations yet",
          description = "Message a creator or brand from Explore, or accept an application to open a collaboration room."
        )
      }
    } else {
      items(conversations, key = { it._id }) { conv ->
        val other: User? = conv.participants.firstOrNull { it._id != me?._id } ?: conv.participants.firstOrNull()
        SurfaceCard(onClick = { onOpenChatRoom(conv._id) }, contentPadding = 14.dp) {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            UserAvatar(
              src = resolveMediaUrl(other?.avatarUrl, serverBase),
              name = other?.fullName ?: conv.title.ifBlank { "Chat" },
              size = 46,
              verified = other?.isVerified == true,
              online = other?.online == true
            )
            Column(modifier = Modifier.weight(1f)) {
              Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(
                  text = other?.fullName ?: conv.title.ifBlank { "Conversation" },
                  fontWeight = FontWeight.Bold,
                  fontSize = 15.sp,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis
                )
                if (conv.unreadCount > 0) {
                  Badge { Text("${conv.unreadCount}") }
                }
              }
              if (conv.roomType == "collaboration" && conv.title.isNotBlank()) {
                Text(conv.title, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
              }
              Text(
                text = conv.lastMessage?.content?.ifBlank { "Start conversation" } ?: "Start conversation",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
              )
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatRoomScreen(
  conversationId: String,
  container: AppContainer,
  onBack: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl
  val listState = rememberLazyListState()

  var conversation by remember { mutableStateOf<Conversation?>(null) }
  var messages by remember { mutableStateOf<List<ChatMessage>>(emptyList()) }
  var loading by remember { mutableStateOf(true) }
  var draft by remember { mutableStateOf("") }
  var attachmentUri by remember { mutableStateOf<Uri?>(null) }
  var pendingCameraUri by remember { mutableStateOf<Uri?>(null) }
  var sending by remember { mutableStateOf(false) }
  var typingUser by remember { mutableStateOf("") }
  var typingJob by remember { mutableStateOf<Job?>(null) }

  LaunchedEffect(conversationId) {
    container.socketManager.connect()
    container.socketManager.joinConversation(conversationId)
    loading = true

    runCatching { container.api.getConversations() }
      .onSuccess { res -> conversation = res.data?.firstOrNull { it._id == conversationId } }
    runCatching { container.api.getMessages(conversationId) }
      .onSuccess { res ->
        messages = res.data.orEmpty()
        loading = false
      }
      .onFailure { err ->
        loading = false
        onShowMessage(NetworkModule.parseApiError(err))
      }
  }

  DisposableEffect(conversationId) {
    onDispose {
      container.socketManager.leaveConversation(conversationId)
    }
  }

  LaunchedEffect(conversationId) {
    container.socketManager.messageFlow.collect { msg ->
      if (msg.conversation == conversationId && messages.none { it._id == msg._id }) {
        messages = messages + msg
        runCatching { container.api.markConversationRead(conversationId) }
      }
    }
  }

  LaunchedEffect(conversationId) {
    container.socketManager.typingFlow.collect { evt ->
      if (evt.conversationId == conversationId && evt.userId != me?._id) {
        typingUser = if (evt.isTyping) evt.fullName else ""
      }
    }
  }

  LaunchedEffect(messages.size) {
    if (messages.isNotEmpty()) {
      listState.animateScrollToItem(messages.size - 1)
    }
  }

  val filePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
    if (uri != null) attachmentUri = uri
  }

  val mediaPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
    if (uri != null) attachmentUri = uri
  }

  val cameraLauncher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
    if (ok && pendingCameraUri != null) attachmentUri = pendingCameraUri
  }

  val cameraPermissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
    if (granted) {
      val uri = FileUploadHelper.createCameraImageUri(context)
      pendingCameraUri = uri
      cameraLauncher.launch(uri)
    }
  }

  val otherParticipant = conversation?.participants?.firstOrNull { it._id != me?._id }

  Scaffold(
    topBar = {
      TopAppBar(
        title = {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            UserAvatar(
              src = resolveMediaUrl(otherParticipant?.avatarUrl, serverBase),
              name = otherParticipant?.fullName ?: conversation?.title ?: "Chat",
              size = 36,
              online = otherParticipant?.online == true
            )
            Column {
              Text(otherParticipant?.fullName ?: conversation?.title ?: "Chat Room", fontWeight = FontWeight.Bold, fontSize = 15.sp)
              val sub = when {
                typingUser.isNotBlank() -> "$typingUser is typing..."
                conversation?.title?.isNotBlank() == true -> conversation!!.title
                else -> otherParticipant?.role?.replaceFirstChar { it.uppercaseChar() }.orEmpty()
              }
              if (sub.isNotBlank()) {
                Text(
                  text = sub,
                  fontSize = 11.sp,
                  color = if (typingUser.isNotBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                )
              }
            }
          }
        },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(padding)
        .imePadding()
    ) {
      if (loading) {
        Box(Modifier.weight(1f).padding(16.dp)) { LoadingSkeletonList(3) }
      } else {
        LazyColumn(
          state = listState,
          modifier = Modifier
            .weight(1f)
            .fillMaxWidth(),
          contentPadding = PaddingValues(16.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          items(messages, key = { it._id }) { msg ->
            val mine = msg.sender?._id == me?._id
            Column(
              modifier = Modifier.fillMaxWidth(),
              horizontalAlignment = if (mine) Alignment.End else Alignment.Start
            ) {
              Surface(
                shape = RoundedCornerShape(
                  topStart = 16.dp,
                  topEnd = 16.dp,
                  bottomStart = if (mine) 16.dp else 4.dp,
                  bottomEnd = if (mine) 4.dp else 16.dp
                ),
                color = if (mine) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                tonalElevation = if (mine) 0.dp else 1.dp,
                modifier = Modifier.widthIn(max = 300.dp)
              ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  if (msg.content.isNotBlank()) {
                    Text(
                      text = msg.content,
                      color = if (mine) Color.White else MaterialTheme.colorScheme.onSurface,
                      fontSize = 14.sp
                    )
                  }
                  msg.attachments.forEach { att ->
                    val url = resolveMediaUrl(att.url, serverBase)
                    when (att.type) {
                      "image" -> {
                        AsyncImage(
                          model = url,
                          contentDescription = att.name,
                          contentScale = ContentScale.Crop,
                          modifier = Modifier
                            .fillMaxWidth()
                            .height(170.dp)
                            .clip(RoundedCornerShape(10.dp))
                        )
                      }
                      "video" -> {
                        VideoPlayerBox(videoUrl = url, modifier = Modifier.height(170.dp))
                      }
                      else -> {
                        TextButton(
                          onClick = {
                            FileDownloadHelper.downloadFile(context, url, att.name)
                              .onSuccess { onShowMessage("Downloading ${att.name.ifBlank { "attachment" }}...") }
                              .onFailure { onShowMessage(it.message ?: "Download failed.") }
                          }
                        ) {
                          Icon(
                            Icons.Outlined.Download,
                            contentDescription = "Download",
                            tint = if (mine) Color.White else MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(16.dp)
                          )
                          Spacer(Modifier.width(4.dp))
                          Text(
                            text = att.name.ifBlank { "Download Attachment" },
                            color = if (mine) Color.White else MaterialTheme.colorScheme.primary,
                            fontSize = 12.sp
                          )
                        }
                      }
                    }
                  }
                }
              }
              Text(
                text = formatShortDate(msg.createdAt),
                fontSize = 10.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp)
              )
            }
          }
        }
      }

      // Selected Attachment Chip
      attachmentUri?.let { uri ->
        val name = FileUploadHelper.queryFileName(context, uri) ?: "Selected file"
        Surface(
          color = MaterialTheme.colorScheme.primaryContainer,
          modifier = Modifier.fillMaxWidth()
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text("Attached: $name", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            IconButton(onClick = { attachmentUri = null }, modifier = Modifier.size(24.dp)) {
              Icon(Icons.Outlined.Close, contentDescription = "Remove attachment", modifier = Modifier.size(16.dp))
            }
          }
        }
      }

      // Composer
      Surface(
        tonalElevation = 3.dp,
        modifier = Modifier
          .fillMaxWidth()
          .navigationBarsPadding()
      ) {
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 8.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          IconButton(onClick = {
            mediaPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageAndVideo))
          }) {
            Icon(Icons.Outlined.PhotoLibrary, contentDescription = "Gallery")
          }
          IconButton(onClick = {
            val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
            if (granted) {
              val uri = FileUploadHelper.createCameraImageUri(context)
              pendingCameraUri = uri
              cameraLauncher.launch(uri)
            } else {
              cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
            }
          }) {
            Icon(Icons.Outlined.PhotoCamera, contentDescription = "Camera")
          }
          IconButton(onClick = { filePicker.launch("*/*") }) {
            Icon(Icons.Outlined.AttachFile, contentDescription = "Attach Document")
          }

          OutlinedTextField(
            value = draft,
            onValueChange = { text ->
              draft = text
              container.socketManager.emitTyping(conversationId, true)
              typingJob?.cancel()
              typingJob = scope.launch {
                delay(1400)
                container.socketManager.emitTyping(conversationId, false)
              }
            },
            placeholder = { Text("Message...", fontSize = 13.sp) },
            maxLines = 3,
            shape = RoundedCornerShape(22.dp),
            modifier = Modifier.weight(1f)
          )

          IconButton(
            onClick = {
              if (sending || (draft.isBlank() && attachmentUri == null)) return@IconButton
              sending = true
              scope.launch {
                val parts = attachmentUri?.let { uri ->
                  FileUploadHelper.uriToMultipartPart(context, uri, "attachments")
                    .getOrElse { err ->
                      onShowMessage(err.message ?: "Failed to read attachment.")
                      sending = false
                      return@launch
                    }.let { listOf(it) }
                } ?: emptyList()

                runCatching {
                  container.api.sendMessage(
                    conversationId = conversationId,
                    content = FileUploadHelper.textPart(draft.trim()),
                    attachments = parts
                  )
                }.onSuccess { res ->
                  sending = false
                  draft = ""
                  attachmentUri = null
                  res.data?.let { sent ->
                    if (messages.none { it._id == sent._id }) {
                      messages = messages + sent
                    }
                  }
                }.onFailure { err ->
                  sending = false
                  onShowMessage(NetworkModule.parseApiError(err))
                }
              }
            },
            enabled = !sending && (draft.isNotBlank() || attachmentUri != null)
          ) {
            if (sending) {
              CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
            } else {
              Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = MaterialTheme.colorScheme.primary)
            }
          }
        }
      }
    }
  }
}
