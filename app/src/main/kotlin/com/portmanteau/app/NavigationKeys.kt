package com.portmanteau.app

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

@Serializable data object LoginRoute : NavKey
@Serializable data object RegisterRoute : NavKey
@Serializable data class ForgotPasswordRoute(val initialEmail: String = "") : NavKey

@Serializable data class MainTabsRoute(val initialTab: String = "feed") : NavKey

@Serializable data class CampaignDetailRoute(val campaignId: String) : NavKey
@Serializable data class CampaignFormRoute(val campaignId: String? = null) : NavKey
@Serializable data class OrganizationProfileRoute(val id: String) : NavKey
@Serializable data class CreatorProfileRoute(val id: String) : NavKey
@Serializable data object MyProfileRoute : NavKey
@Serializable data object DashboardRoute : NavKey
@Serializable data object ApplicationsRoute : NavKey
@Serializable data class ChatRoomRoute(val conversationId: String) : NavKey
@Serializable data object NotificationsRoute : NavKey
@Serializable data object SettingsRoute : NavKey
@Serializable data object AdminRoute : NavKey
