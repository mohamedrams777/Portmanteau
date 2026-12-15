plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.compose.compiler)
  alias(libs.plugins.kotlin.serialization)
}

android {
  namespace = "com.portmanteau.app"
  compileSdk = 37

  defaultConfig {
    applicationId = "com.portmanteau.app"
    minSdk = 26
    targetSdk = 37
    versionCode = 1
    versionName = "1.0.0"

    buildConfigField("String", "DEFAULT_API_URL", "\"https://portmanteau-1.onrender.com/api/\"")
    buildConfigField("String", "DEFAULT_SOCKET_URL", "\"https://portmanteau-1.onrender.com\"")
    buildConfigField("String", "EMULATOR_API_URL", "\"http://10.0.2.2:5000/api/\"")
    buildConfigField("String", "EMULATOR_SOCKET_URL", "\"http://10.0.2.2:5000\"")
  }

  signingConfigs {
    create("release") {
      val keystoreFile = rootProject.file("keystore/portmanteau-release.jks")
      if (keystoreFile.exists()) {
        storeFile = keystoreFile
        storePassword = System.getenv("PORTMANTEAU_KEYSTORE_PASS") ?: "portmanteau_release_2026"
        keyAlias = System.getenv("PORTMANTEAU_KEY_ALIAS") ?: "portmanteau"
        keyPassword = System.getenv("PORTMANTEAU_KEY_PASS") ?: "portmanteau_release_2026"
      }
    }
  }

  buildTypes {
    debug {
      isMinifyEnabled = false
      applicationIdSuffix = ".debug"
      versionNameSuffix = "-debug"
    }
    release {
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
      val releaseConfig = signingConfigs.getByName("release")
      if (releaseConfig.storeFile?.exists() == true) {
        signingConfig = releaseConfig
      }
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildFeatures {
    compose = true
    aidl = false
    buildConfig = true
    shaders = false
  }

  packaging {
    resources {
      excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
  }
}

kotlin {
  jvmToolchain(17)
}

dependencies {
  val composeBom = platform(libs.androidx.compose.bom)
  implementation(composeBom)
  androidTestImplementation(composeBom)

  // Core Android
  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.core.splashscreen)
  implementation(libs.androidx.lifecycle.runtime.ktx)
  implementation(libs.androidx.activity.compose)
  implementation(libs.kotlinx.coroutines.android)
  implementation(libs.kotlinx.coroutines.play.services)

  // Arch Components
  implementation(libs.androidx.lifecycle.runtime.compose)
  implementation(libs.androidx.lifecycle.viewmodel.compose)

  // Compose & Material 3
  implementation(libs.androidx.compose.ui)
  implementation(libs.androidx.compose.ui.tooling.preview)
  implementation(libs.androidx.compose.material3)
  implementation(libs.androidx.compose.material.icons.extended)
  debugImplementation(libs.androidx.compose.ui.tooling)
  androidTestImplementation(libs.androidx.compose.ui.test.junit4)
  debugImplementation(libs.androidx.compose.ui.test.manifest)

  // Navigation 3
  implementation(libs.androidx.navigation3.ui)
  implementation(libs.androidx.navigation3.runtime)
  implementation(libs.androidx.lifecycle.viewmodel.navigation3)

  // Networking & Serialization
  implementation(libs.retrofit)
  implementation(libs.retrofit.kotlinx.serialization)
  implementation(libs.okhttp)
  implementation(libs.okhttp.logging)
  implementation(libs.kotlinx.serialization.json)
  implementation(libs.socket.io.client) {
    exclude(group = "org.json", module = "json")
  }

  // Media (Coil + ExoPlayer)
  implementation(libs.coil.compose)
  implementation(libs.media3.exoplayer)
  implementation(libs.media3.ui)

  // Storage & Location
  implementation(libs.androidx.security.crypto)
  implementation(libs.androidx.datastore.preferences)
  implementation(libs.play.services.location)

  // Tests
  testImplementation(libs.junit)
  testImplementation(libs.kotlinx.coroutines.test)
  androidTestImplementation(libs.androidx.test.core)
  androidTestImplementation(libs.androidx.test.ext.junit)
  androidTestImplementation(libs.androidx.test.runner)
  androidTestImplementation(libs.androidx.test.espresso.core)
}
