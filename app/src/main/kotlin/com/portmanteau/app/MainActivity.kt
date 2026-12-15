package com.portmanteau.app

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.lifecycleScope
import com.portmanteau.app.ui.components.OfflineBanner
import com.portmanteau.app.ui.theme.PortmanteauTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    installSplashScreen()
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()

    val app = application as PortmanteauApp
    val container = app.container

    if (container.sessionManager.isAuthenticated) {
      container.socketManager.connect()
      lifecycleScope.launch {
        container.authRepository.refreshMe()
      }
    }

    setContent {
      val themeMode by container.sessionManager.themeMode.collectAsState()
      val isOnline by container.networkMonitor.isOnline.collectAsState()
      val snackbarHostState = remember { SnackbarHostState() }
      val scope = rememberCoroutineScope()

      val notificationPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
      ) { /* Best-effort for Android 13+ realtime notifications */ }

      LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          val granted = ContextCompat.checkSelfPermission(
            this@MainActivity,
            Manifest.permission.POST_NOTIFICATIONS
          ) == PackageManager.PERMISSION_GRANTED
          if (!granted) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
          }
        }
      }

      LaunchedEffect(Unit) {
        container.socketManager.notificationFlow.collect { notif ->
          snackbarHostState.showSnackbar("${notif.title}: ${notif.message}")
        }
      }

      PortmanteauTheme(themeMode = themeMode) {
        Scaffold(
          snackbarHost = { SnackbarHost(snackbarHostState) }
        ) { innerPadding ->
          Column(
            modifier = Modifier
              .fillMaxSize()
              .padding(bottom = innerPadding.calculateBottomPadding())
          ) {
            OfflineBanner(isOnline = isOnline)
            Box(modifier = Modifier.weight(1f)) {
              MainNavigation(
                container = container,
                onShowMessage = { msg ->
                  scope.launch { snackbarHostState.showSnackbar(msg) }
                }
              )
            }
          }
        }
      }
    }
  }
}
