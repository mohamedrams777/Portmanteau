package com.portmanteau.app.core

import android.content.Context
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.network.NetworkMonitor
import com.portmanteau.app.core.network.PortmanteauApi
import com.portmanteau.app.core.notifications.LocalNotificationHelper
import com.portmanteau.app.core.socket.SocketManager
import com.portmanteau.app.core.storage.SessionManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class AppContainer(context: Context) {
  private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

  val sessionManager = SessionManager(context)
  val networkMonitor = NetworkMonitor(context)
  val notificationHelper = LocalNotificationHelper(context)
  val api: PortmanteauApi = NetworkModule.createApi(sessionManager)
  val socketManager = SocketManager(sessionManager, notificationHelper)
  val authRepository = AuthRepository(api, sessionManager, socketManager)

  init {
    appScope.launch {
      NetworkModule.unauthorizedEvents.collect {
        authRepository.logout()
      }
    }
  }
}
