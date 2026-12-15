package com.portmanteau.app.core.socket

import com.portmanteau.app.core.model.AppNotification
import com.portmanteau.app.core.model.ChatMessage
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.notifications.LocalNotificationHelper
import com.portmanteau.app.core.storage.SessionManager
import io.socket.client.IO
import io.socket.client.Socket
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONObject

data class TypingEvent(
  val conversationId: String,
  val userId: String,
  val fullName: String,
  val isTyping: Boolean
)

data class PresenceEvent(
  val userId: String,
  val online: Boolean
)

class SocketManager(
  private val sessionManager: SessionManager,
  private val notificationHelper: LocalNotificationHelper
) {
  private var socket: Socket? = null
  private var activeToken: String? = null
  private var activeUrl: String? = null

  private val _isConnected = MutableStateFlow(false)
  val isConnected: StateFlow<Boolean> = _isConnected.asStateFlow()

  private val _unreadNotifications = MutableStateFlow(0)
  val unreadNotifications: StateFlow<Int> = _unreadNotifications.asStateFlow()

  private val _messageFlow = MutableSharedFlow<ChatMessage>(extraBufferCapacity = 32)
  val messageFlow: SharedFlow<ChatMessage> = _messageFlow.asSharedFlow()

  private val _notificationFlow = MutableSharedFlow<AppNotification>(extraBufferCapacity = 32)
  val notificationFlow: SharedFlow<AppNotification> = _notificationFlow.asSharedFlow()

  private val _typingFlow = MutableSharedFlow<TypingEvent>(extraBufferCapacity = 32)
  val typingFlow: SharedFlow<TypingEvent> = _typingFlow.asSharedFlow()

  private val _presenceFlow = MutableSharedFlow<PresenceEvent>(extraBufferCapacity = 32)
  val presenceFlow: SharedFlow<PresenceEvent> = _presenceFlow.asSharedFlow()

  @Synchronized
  fun connect() {
    val token = sessionManager.token.value
    val url = sessionManager.socketBaseUrl
    if (token.isNullOrBlank()) return

    // Guard against duplicate socket connections when connect() is triggered multiple times
    if (socket != null && activeToken == token && activeUrl == url) {
      if (!socket!!.connected()) {
        socket!!.connect()
      }
      return
    }

    disconnect()

    val options = IO.Options.builder()
      .setAuth(mapOf("token" to token))
      .setTransports(arrayOf("websocket", "polling"))
      .setReconnection(true)
      .build()

    val newSocket = runCatching { IO.socket(url, options) }.getOrNull() ?: return
    activeToken = token
    activeUrl = url
    socket = newSocket

    newSocket.on(Socket.EVENT_CONNECT) {
      _isConnected.value = true
    }
    newSocket.on(Socket.EVENT_DISCONNECT) {
      _isConnected.value = false
    }
    newSocket.on("message:new") { args ->
      val raw = args.firstOrNull()?.toString() ?: return@on
      runCatching {
        NetworkModule.json.decodeFromString(ChatMessage.serializer(), raw)
      }.onSuccess { msg ->
        _messageFlow.tryEmit(msg)
      }
    }
    newSocket.on("notification:new") { args ->
      val raw = args.firstOrNull()?.toString() ?: return@on
      runCatching {
        NetworkModule.json.decodeFromString(AppNotification.serializer(), raw)
      }.onSuccess { notif ->
        _unreadNotifications.value = _unreadNotifications.value + 1
        _notificationFlow.tryEmit(notif)
        notificationHelper.showNotification(notif.title, notif.message, notif._id.hashCode())
      }
    }
    newSocket.on("typing:update") { args ->
      val obj = args.firstOrNull() as? JSONObject ?: return@on
      _typingFlow.tryEmit(
        TypingEvent(
          conversationId = obj.optString("conversationId", ""),
          userId = obj.optString("userId", ""),
          fullName = obj.optString("fullName", ""),
          isTyping = obj.optBoolean("isTyping", false)
        )
      )
    }
    newSocket.on("user:presence") { args ->
      val obj = args.firstOrNull() as? JSONObject ?: return@on
      _presenceFlow.tryEmit(
        PresenceEvent(
          userId = obj.optString("userId", ""),
          online = obj.optBoolean("online", false)
        )
      )
    }

    newSocket.connect()
  }

  fun setUnreadNotifications(count: Int) {
    _unreadNotifications.value = count.coerceAtLeast(0)
  }

  fun decrementUnreadNotifications() {
    _unreadNotifications.value = (_unreadNotifications.value - 1).coerceAtLeast(0)
  }

  fun joinConversation(conversationId: String) {
    socket?.emit("conversation:join", conversationId)
  }

  fun leaveConversation(conversationId: String) {
    socket?.emit("conversation:leave", conversationId)
  }

  fun emitTyping(conversationId: String, isTyping: Boolean) {
    val payload = JSONObject().put("conversationId", conversationId)
    socket?.emit(if (isTyping) "typing:start" else "typing:stop", payload)
  }

  @Synchronized
  fun disconnect() {
    socket?.off()
    socket?.disconnect()
    socket = null
    activeToken = null
    activeUrl = null
    _isConnected.value = false
    _unreadNotifications.value = 0
  }
}
