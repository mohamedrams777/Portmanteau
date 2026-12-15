package com.portmanteau.app.core.network

import com.portmanteau.app.BuildConfig
import com.portmanteau.app.core.model.ErrorResponse
import com.portmanteau.app.core.storage.SessionManager
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.io.IOException
import java.util.concurrent.TimeUnit

object NetworkModule {

  val json: Json = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = true
    isLenient = true
  }

  private val _unauthorizedEvents = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
  val unauthorizedEvents: SharedFlow<Unit> = _unauthorizedEvents.asSharedFlow()

  fun createApi(sessionManager: SessionManager): PortmanteauApi {
    val dynamicBaseUrlInterceptor = Interceptor { chain ->
      val original = chain.request()
      val configuredBase = sessionManager.apiBaseUrl.value.toHttpUrlOrNull()
      if (configuredBase == null) {
        return@Interceptor chain.proceed(original)
      }
      val defaultBase = BuildConfig.DEFAULT_API_URL.toHttpUrlOrNull()
      val originalUrl = original.url
      val newUrl = if (defaultBase != null &&
        originalUrl.host == defaultBase.host &&
        originalUrl.port == defaultBase.port
      ) {
        val relativePath = originalUrl.encodedPath.removePrefix(defaultBase.encodedPath.trimEnd('/'))
        val targetPath = (configuredBase.encodedPath.trimEnd('/') + "/" + relativePath.trimStart('/')).replace("//", "/")
        originalUrl.newBuilder()
          .scheme(configuredBase.scheme)
          .host(configuredBase.host)
          .port(configuredBase.port)
          .encodedPath(targetPath)
          .build()
      } else {
        originalUrl
      }
      chain.proceed(original.newBuilder().url(newUrl).build())
    }

    val authInterceptor = Interceptor { chain ->
      val token = sessionManager.token.value
      val reqBuilder = chain.request().newBuilder()
      if (!token.isNullOrBlank()) {
        reqBuilder.header("Authorization", "Bearer $token")
      }
      val response = chain.proceed(reqBuilder.build())
      if (response.code == 401 && !chain.request().url.encodedPath.contains("/auth/login")) {
        _unauthorizedEvents.tryEmit(Unit)
      }
      response
    }

    val clientBuilder = OkHttpClient.Builder()
      .connectTimeout(30, TimeUnit.SECONDS)
      .readTimeout(45, TimeUnit.SECONDS)
      .writeTimeout(60, TimeUnit.SECONDS)
      .addInterceptor(dynamicBaseUrlInterceptor)
      .addInterceptor(authInterceptor)

    if (BuildConfig.DEBUG) {
      val logger = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BASIC
      }
      clientBuilder.addInterceptor(logger)
    }

    val retrofit = Retrofit.Builder()
      .baseUrl(BuildConfig.DEFAULT_API_URL)
      .client(clientBuilder.build())
      .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
      .build()

    return retrofit.create(PortmanteauApi::class.java)
  }

  fun parseApiError(throwable: Throwable): String {
    return when (throwable) {
      is HttpException -> {
        val body = runCatching { throwable.response()?.errorBody()?.string() }.getOrNull()
        val parsed = body?.let {
          runCatching { json.decodeFromString(ErrorResponse.serializer(), it) }.getOrNull()
        }
        parsed?.message?.takeIf { it.isNotBlank() }
          ?: "Request failed (${throwable.code()})."
      }
      is IOException -> "Network error. Check your internet connection or server URL."
      else -> throwable.message ?: "Unexpected error occurred."
    }
  }
}
