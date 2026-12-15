package com.portmanteau.app.core.storage

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.portmanteau.app.BuildConfig
import com.portmanteau.app.core.model.User
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json

class SessionManager(context: Context) {

  private val json = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = true
  }

  private val prefs: SharedPreferences = createEncryptedPrefs(context)

  private val _token = MutableStateFlow(prefs.getString(KEY_TOKEN, null))
  val token: StateFlow<String?> = _token.asStateFlow()

  private val _currentUser = MutableStateFlow(loadUser())
  val currentUser: StateFlow<User?> = _currentUser.asStateFlow()

  private val _themeMode = MutableStateFlow(prefs.getString(KEY_THEME, "system") ?: "system")
  val themeMode: StateFlow<String> = _themeMode.asStateFlow()

  private val _apiBaseUrl = MutableStateFlow(
    normalizeApiUrl(prefs.getString(KEY_API_URL, BuildConfig.DEFAULT_API_URL) ?: BuildConfig.DEFAULT_API_URL)
  )
  val apiBaseUrl: StateFlow<String> = _apiBaseUrl.asStateFlow()

  val socketBaseUrl: String
    get() = deriveSocketUrl(_apiBaseUrl.value)

  val isAuthenticated: Boolean
    get() = !_token.value.isNullOrBlank() && _currentUser.value != null

  private fun createEncryptedPrefs(context: Context): SharedPreferences {
    return try {
      val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()
      EncryptedSharedPreferences.create(
        context,
        "portmanteau_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
      )
    } catch (_: Throwable) {
      context.getSharedPreferences("portmanteau_prefs_fallback", Context.MODE_PRIVATE)
    }
  }

  private fun loadUser(): User? {
    val raw = prefs.getString(KEY_USER, null) ?: return null
    return runCatching { json.decodeFromString<User>(raw) }.getOrNull()
  }

  fun saveSession(token: String, user: User) {
    prefs.edit()
      .putString(KEY_TOKEN, token)
      .putString(KEY_USER, json.encodeToString(User.serializer(), user))
      .apply()
    _token.value = token
    _currentUser.value = user
  }

  fun updateUser(user: User) {
    prefs.edit()
      .putString(KEY_USER, json.encodeToString(User.serializer(), user))
      .apply()
    _currentUser.value = user
  }

  fun clearSession() {
    prefs.edit()
      .remove(KEY_TOKEN)
      .remove(KEY_USER)
      .apply()
    _token.value = null
    _currentUser.value = null
  }

  fun setThemeMode(mode: String) {
    val normalized = when (mode.lowercase()) {
      "dark", "light", "system" -> mode.lowercase()
      else -> "system"
    }
    prefs.edit().putString(KEY_THEME, normalized).apply()
    _themeMode.value = normalized
  }

  fun setServerBaseUrl(rawUrl: String) {
    val normalized = normalizeApiUrl(rawUrl)
    prefs.edit().putString(KEY_API_URL, normalized).apply()
    _apiBaseUrl.value = normalized
  }

  companion object {
    private const val KEY_TOKEN = "adbridge_token"
    private const val KEY_USER = "adbridge_user"
    private const val KEY_THEME = "adbridge_theme"
    private const val KEY_API_URL = "portmanteau_api_url"

    fun normalizeApiUrl(raw: String): String {
      val trimmed = raw.trim().trimEnd('/')
      if (trimmed.isEmpty()) return BuildConfig.DEFAULT_API_URL
      val withApi = if (trimmed.endsWith("/api")) trimmed else "$trimmed/api"
      return "$withApi/"
    }

    fun deriveSocketUrl(apiUrl: String): String {
      return apiUrl.trimEnd('/').removeSuffix("/api").ifBlank { BuildConfig.DEFAULT_SOCKET_URL }
    }
  }
}
