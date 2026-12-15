package com.portmanteau.app

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.ui.NavDisplay
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.ui.screens.MainTabsScreen
import com.portmanteau.app.ui.screens.applications.ApplicationsScreen
import com.portmanteau.app.ui.screens.auth.ForgotPasswordScreen
import com.portmanteau.app.ui.screens.auth.LoginScreen
import com.portmanteau.app.ui.screens.auth.RegisterScreen
import com.portmanteau.app.ui.screens.campaigns.CampaignDetailScreen
import com.portmanteau.app.ui.screens.campaigns.CampaignFormScreen
import com.portmanteau.app.ui.screens.dashboard.DashboardScreen
import com.portmanteau.app.ui.screens.messages.ChatRoomScreen
import com.portmanteau.app.ui.screens.misc.AdminDashboardScreen
import com.portmanteau.app.ui.screens.misc.NotificationsScreen
import com.portmanteau.app.ui.screens.misc.SettingsScreen
import com.portmanteau.app.ui.screens.profiles.CreatorProfileScreen
import com.portmanteau.app.ui.screens.profiles.MyProfileScreen
import com.portmanteau.app.ui.screens.profiles.OrganizationProfileScreen

@Composable
fun MainNavigation(
  container: AppContainer,
  onShowMessage: (String) -> Unit
) {
  val currentUser by container.authRepository.currentUser.collectAsState()
  val token by container.authRepository.token.collectAsState()
  val isAuthenticated = currentUser != null && !token.isNullOrBlank()

  val initialKey: NavKey = if (isAuthenticated) MainTabsRoute("feed") else LoginRoute
  val backStack = rememberNavBackStack(initialKey)

  LaunchedEffect(isAuthenticated) {
    if (!isAuthenticated) {
      val currentTop = backStack.lastOrNull()
      if (currentTop != LoginRoute && currentTop != RegisterRoute && currentTop !is ForgotPasswordRoute) {
        backStack.clear()
        backStack.add(LoginRoute)
      }
    }
  }

  fun resetToMain(tab: String = "feed") {
    backStack.clear()
    backStack.add(MainTabsRoute(tab))
  }

  fun logout() {
    container.authRepository.logout()
    backStack.clear()
    backStack.add(LoginRoute)
  }

  NavDisplay(
    backStack = backStack,
    onBack = { backStack.removeLastOrNull() },
    entryProvider = entryProvider {
      entry<LoginRoute> {
        LoginScreen(
          container = container,
          onLoginSuccess = { resetToMain("feed") },
          onNavigateRegister = { backStack.add(RegisterRoute) },
          onNavigateForgotPassword = { email -> backStack.add(ForgotPasswordRoute(email)) },
          onShowMessage = onShowMessage
        )
      }

      entry<RegisterRoute> {
        RegisterScreen(
          container = container,
          onRegisterSuccess = { resetToMain("feed") },
          onBack = { backStack.removeLastOrNull() },
          onShowMessage = onShowMessage
        )
      }

      entry<ForgotPasswordRoute> { key ->
        ForgotPasswordScreen(
          initialEmail = key.initialEmail,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onShowMessage = onShowMessage
        )
      }

      entry<MainTabsRoute> { key ->
        MainTabsScreen(
          initialTab = key.initialTab,
          container = container,
          onOpenCampaign = { id -> backStack.add(CampaignDetailRoute(id)) },
          onLaunchCampaign = { backStack.add(CampaignFormRoute()) },
          onOpenOrganization = { id -> backStack.add(OrganizationProfileRoute(id)) },
          onOpenCreator = { id -> backStack.add(CreatorProfileRoute(id)) },
          onOpenMyProfile = { backStack.add(MyProfileRoute) },
          onOpenDashboard = { backStack.add(DashboardRoute) },
          onOpenApplications = { backStack.add(ApplicationsRoute) },
          onOpenChatRoom = { convId -> backStack.add(ChatRoomRoute(convId)) },
          onOpenNotifications = { backStack.add(NotificationsRoute) },
          onOpenSettings = { backStack.add(SettingsRoute) },
          onOpenAdmin = { backStack.add(AdminRoute) },
          onLogout = { logout() },
          onShowMessage = onShowMessage
        )
      }

      entry<CampaignDetailRoute> { key ->
        CampaignDetailScreen(
          campaignId = key.campaignId,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onOpenOrganization = { id -> backStack.add(OrganizationProfileRoute(id)) },
          onOpenCreator = { id -> backStack.add(CreatorProfileRoute(id)) },
          onEditCampaign = { id -> backStack.add(CampaignFormRoute(id)) },
          onNavigateApplications = { backStack.add(ApplicationsRoute) },
          onShowMessage = onShowMessage
        )
      }

      entry<CampaignFormRoute> { key ->
        CampaignFormScreen(
          campaignId = key.campaignId,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onSaved = { id ->
            backStack.removeLastOrNull()
            backStack.add(CampaignDetailRoute(id))
          },
          onShowMessage = onShowMessage
        )
      }

      entry<OrganizationProfileRoute> { key ->
        OrganizationProfileScreen(
          id = key.id,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onOpenCampaign = { id -> backStack.add(CampaignDetailRoute(id)) },
          onOpenChatRoom = { convId -> backStack.add(ChatRoomRoute(convId)) },
          onOpenEditProfile = { backStack.add(MyProfileRoute) },
          onShowMessage = onShowMessage
        )
      }

      entry<CreatorProfileRoute> { key ->
        CreatorProfileScreen(
          id = key.id,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onOpenChatRoom = { convId -> backStack.add(ChatRoomRoute(convId)) },
          onOpenEditProfile = { backStack.add(MyProfileRoute) },
          onShowMessage = onShowMessage
        )
      }

      entry<MyProfileRoute> {
        MyProfileScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onShowMessage = onShowMessage
        )
      }

      entry<DashboardRoute> {
        DashboardScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onOpenCampaign = { id -> backStack.add(CampaignDetailRoute(id)) },
          onOpenCreator = { id -> backStack.add(CreatorProfileRoute(id)) },
          onLaunchCampaign = { backStack.add(CampaignFormRoute()) },
          onOpenApplications = { backStack.add(ApplicationsRoute) },
          onOpenMyProfile = { backStack.add(MyProfileRoute) },
          onShowMessage = onShowMessage
        )
      }

      entry<ApplicationsRoute> {
        ApplicationsScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onOpenCreator = { id -> backStack.add(CreatorProfileRoute(id)) },
          onOpenChatRoom = { convId -> backStack.add(ChatRoomRoute(convId)) },
          onBrowseCampaigns = { resetToMain("campaigns") },
          onShowMessage = onShowMessage
        )
      }

      entry<ChatRoomRoute> { key ->
        ChatRoomScreen(
          conversationId = key.conversationId,
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onShowMessage = onShowMessage
        )
      }

      entry<NotificationsRoute> {
        NotificationsScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onNavigateLink = { link ->
            when {
              link.contains("applications") -> backStack.add(ApplicationsRoute)
              link.contains("messages") -> resetToMain("messages")
              link.contains("explore") -> resetToMain("explore")
              else -> resetToMain("feed")
            }
          },
          onShowMessage = onShowMessage
        )
      }

      entry<SettingsRoute> {
        SettingsScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onLogout = { logout() },
          onShowMessage = onShowMessage
        )
      }

      entry<AdminRoute> {
        AdminDashboardScreen(
          container = container,
          onBack = { backStack.removeLastOrNull() },
          onShowMessage = onShowMessage
        )
      }
    }
  )
}
