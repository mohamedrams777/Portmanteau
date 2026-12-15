package com.portmanteau.app.core.platform

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.location.Geocoder
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.OpenableColumns
import androidx.core.content.FileProvider
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.util.Locale
import kotlin.coroutines.resume

object FileUploadHelper {
  private const val MAX_FILE_BYTES = 25L * 1024L * 1024L

  fun createCameraImageUri(context: Context): Uri {
    val dir = File(context.cacheDir, "camera").apply { mkdirs() }
    val file = File(dir, "capture_${System.currentTimeMillis()}.jpg")
    return FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
  }

  fun textPart(value: String): RequestBody {
    return value.toRequestBody("text/plain".toMediaTypeOrNull())
  }

  suspend fun uriToMultipartPart(
    context: Context,
    uri: Uri,
    partName: String
  ): Result<MultipartBody.Part> = withContext(Dispatchers.IO) {
    runCatching {
      val resolver = context.contentResolver
      val mimeType = resolver.getType(uri) ?: "application/octet-stream"
      val fileName = queryFileName(context, uri) ?: "upload_${System.currentTimeMillis()}"
      val bytes = resolver.openInputStream(uri)?.use { it.readBytes() }
        ?: error("Unable to read selected file.")
      if (bytes.size > MAX_FILE_BYTES) {
        error("File \"$fileName\" exceeds the 25MB upload limit.")
      }
      val body = bytes.toRequestBody(mimeType.toMediaTypeOrNull())
      MultipartBody.Part.createFormData(partName, fileName, body)
    }
  }

  fun queryFileName(context: Context, uri: Uri): String? {
    if (uri.scheme == "file") return uri.lastPathSegment
    context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
      if (cursor.moveToFirst()) {
        val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
        if (idx >= 0) return cursor.getString(idx)
      }
    }
    return uri.lastPathSegment
  }
}

object FileDownloadHelper {
  fun downloadFile(context: Context, url: String, fileName: String? = null): Result<Long> {
    return runCatching {
      val cleanUrl = url.trim()
      require(cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
        "Invalid download URL."
      }
      val resolvedName = fileName?.takeIf { it.isNotBlank() }
        ?: Uri.parse(cleanUrl).lastPathSegment?.takeIf { it.isNotBlank() }
        ?: "portmanteau_file_${System.currentTimeMillis()}"

      val request = DownloadManager.Request(Uri.parse(cleanUrl))
        .setTitle(resolvedName)
        .setDescription("Downloading from Portmanteau")
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, resolvedName)
        .setAllowedOverMetered(true)
        .setAllowedOverRoaming(true)

      val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      dm.enqueue(request)
    }
  }

  fun shareText(context: Context, title: String, text: String) {
    val sendIntent = Intent(Intent.ACTION_SEND).apply {
      type = "text/plain"
      putExtra(Intent.EXTRA_SUBJECT, title)
      putExtra(Intent.EXTRA_TEXT, text)
    }
    val chooser = Intent.createChooser(sendIntent, title).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    context.startActivity(chooser)
  }

  fun openExternalUrl(context: Context, url: String) {
    val clean = url.trim()
    if (clean.isEmpty()) return
    val normalized = if (clean.startsWith("http://") || clean.startsWith("https://")) clean else "https://$clean"
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(normalized)).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching { context.startActivity(intent) }
  }
}

object LocationHelper {
  @SuppressLint("MissingPermission")
  suspend fun fetchCurrentCityCountry(context: Context): Result<String> = withContext(Dispatchers.IO) {
    runCatching {
      val client = LocationServices.getFusedLocationProviderClient(context)
      val cts = CancellationTokenSource()
      val location = runCatching {
        client.getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, cts.token).await()
      }.getOrNull() ?: client.lastLocation.await()
        ?: error("Unable to determine device location. Ensure GPS/Location is turned on.")

      val geocoder = Geocoder(context, Locale.getDefault())
      val addresses = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        suspendCancellableCoroutine { cont ->
          geocoder.getFromLocation(location.latitude, location.longitude, 1) { list ->
            if (cont.isActive) cont.resume(list)
          }
        }
      } else {
        @Suppress("DEPRECATION")
        geocoder.getFromLocation(location.latitude, location.longitude, 1).orEmpty()
      }

      val addr = addresses.firstOrNull()
      val city = addr?.locality ?: addr?.subAdminArea
      val region = addr?.adminArea ?: addr?.countryCode ?: addr?.countryName
      listOfNotNull(city, region).filter { it.isNotBlank() }.joinToString(", ")
        .ifBlank {
          String.format(Locale.US, "%.4f, %.4f", location.latitude, location.longitude)
        }
    }
  }
}
