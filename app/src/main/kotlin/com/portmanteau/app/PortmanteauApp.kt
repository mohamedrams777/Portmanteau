package com.portmanteau.app

import android.app.Application
import com.portmanteau.app.core.AppContainer

class PortmanteauApp : Application() {
  lateinit var container: AppContainer
    private set

  override fun onCreate() {
    super.onCreate()
    container = AppContainer(this)
  }
}
