package com.portmanteau.app.core

import com.portmanteau.app.core.model.*
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.network.PortmanteauApi
import com.portmanteau.app.core.socket.SocketManager
import com.portmanteau.app.core.storage.SessionManager
import kotlinx.coroutines.flow.StateFlow

class AuthRepository(
  private val api: PortmanteauApi,
  private val sessionManager: SessionManager,
  private val socketManager: SocketManager
) {
  val currentUser: StateFlow<User?> = sessionManager.currentUser
  val token: StateFlow<String?> = sessionManager.token

  suspend fun login(email: String, password: String): Result<User> = runCatching {
    val res = api.login(LoginRequest(email.trim(), password))
    val user = res.user ?: error(res.message ?: "Login failed.")
    sessionManager.saveSession(res.token, user)
    socketManager.connect()
    user
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun register(request: RegisterRequest): Result<AuthResponse> = runCatching {
    val res = api.register(request)
    val user = res.user ?: error(res.message ?: "Registration failed.")
    sessionManager.saveSession(res.token, user)
    socketManager.connect()
    res
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun refreshMe(): Result<User> = runCatching {
    val res = api.getMe()
    val user = res.user ?: error("Failed to refresh user profile.")
    sessionManager.updateUser(user)
    user
  }

  suspend fun updateSettings(request: UpdateSettingsRequest): Result<User> = runCatching {
    val res = api.updateSettings(request)
    val user = res.user ?: error("Failed to update settings.")
    sessionManager.updateUser(user)
    user
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun forgotPassword(email: String): Result<TokenActionResponse> = runCatching {
    api.forgotPassword(ForgotPasswordRequest(email.trim()))
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun resetPassword(token: String, password: String): Result<TokenActionResponse> = runCatching {
    api.resetPassword(ResetPasswordRequest(token.trim(), password))
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun resendVerification(): Result<TokenActionResponse> = runCatching {
    api.resendVerification()
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  suspend fun verifyEmail(token: String): Result<TokenActionResponse> = runCatching {
    val res = api.verifyEmail(VerifyEmailRequest(token.trim()))
    refreshMe()
    res
  }.recoverCatching { throw IllegalStateException(NetworkModule.parseApiError(it)) }

  fun logout() {
    socketManager.disconnect()
    sessionManager.clearSession()
  }
}
