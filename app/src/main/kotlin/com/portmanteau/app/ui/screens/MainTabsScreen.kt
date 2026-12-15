package com.portmanteau.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.ui.components.SurfaceCard
import com.portmanteau.app.ui.components.UserAvatar
import com.portmanteau.app.ui.components.resolveMediaUrl
import com.portmanteau.app.ui.screens.campaigns.CampaignsListScreen
import com.portmanteau.app.ui.screens.explore.ExploreScreen
import com.portmanteau.app.ui.screens.feed.FeedScreen
import com.portmanteau.app.ui.screens.messages.ConversationsListScreen
import com.portmanteau.app.ui.theme.Brand600
import com.portmanteau.app.ui.theme.Brand800
import com.portmanteau.app.ui.theme.Rose600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainTabsScreen(
  initialTab: String = "feed",
  container: AppContainer,
  onOpenCampaign: (String) -> Unit,
  onLaunchCampaign: () -> Unit,
  onOpenOrganization: (String) -> Unit,
  onOpenCreator: (String) -> Unit,
  onOpenMyProfile: () -> Unit,
  onOpenDashboard: () -> Unit,
  onOpenApplications: () -> Unit,
  onOpenChatRoom: (String) -> Unit,
  onOpenNotifications: () -> Unit,
  onOpenSettings: () -> Unit,
  onOpenAdmin: () -> Unit,
  onLogout: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val me by container.authRepository.currentUser.collectAsState()
  val unreadNotifs by container.socketManager.unreadNotifications.collectAsState()
  val themeMode by container.sessionManager.themeMode.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var selectedTab by remember(initialTab) { mutableStateOf(initialTab) }
  var exploreQuery by remember { mutableStateOf("") }
  var showSearchDialog by remember { mutableStateOf(false) }

  // Android back button on non-home tabs returns to Feed tab
  BackHandler(enabled = selectedTab != "feed") {
    selectedTab = "feed"
  }

  LaunchedEffect(me?._id) {
    if (me != null) {
      container.socketManager.connect()
      runCatching { container.api.getNotifications() }
        .onSuccess { res -> container.socketManager.setUnreadNotifications(res.unreadCount) }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = {
          Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(
              contentAlignment = Alignment.Center,
              modifier = Modifier
                .size(32.dp)
                .clip(RoundedCornerShape(9.dp))
                .background(Brush.linearGradient(listOf(Brand600, Brand800)))
            ) {
              Text("P", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
            }
            Column {
              Text("Portmanteau", fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
              Text(
                text = when (selectedTab) {
                  "feed" -> "Home Feed"
                  "explore" -> "Explore Network"
                  "campaigns" -> "Campaigns"
                  "messages" -> "Private Messages"
                  else -> "Workspace Hub"
                },
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
              )
            }
          }
        },
        actions = {
          IconButton(onClick = { showSearchDialog = true }) {
            Icon(Icons.Outlined.Search, contentDescription = "Global Search")
          }
          IconButton(onClick = {
            val next = if (themeMode == "dark") "light" else "dark"
            container.sessionManager.setThemeMode(next)
          }) {
            Icon(
              imageVector = if (themeMode == "dark") Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
              contentDescription = "Toggle Theme"
            )
          }
          IconButton(onClick = onOpenNotifications) {
            BadgedBox(
              badge = {
                if (unreadNotifs > 0) {
                  Badge { Text(if (unreadNotifs > 9) "9+" else "$unreadNotifs") }
                }
              }
            ) {
              Icon(Icons.Outlined.NotificationsNone, contentDescription = "Notifications")
            }
          }
          IconButton(onClick = onOpenMyProfile) {
            UserAvatar(
              src = resolveMediaUrl(me?.avatarUrl, serverBase),
              name = me?.fullName ?: "User",
              size = 30,
              verified = me?.isVerified == true
            )
          }
        }
      )
    },
    bottomBar = {
      NavigationBar {
        NavigationBarItem(
          selected = selectedTab == "feed",
          onClick = { selectedTab = "feed" },
          icon = { Icon(Icons.Outlined.Home, contentDescription = "Feed") },
          label = { Text("Feed", fontSize = 11.sp) }
        )
        NavigationBarItem(
          selected = selectedTab == "explore",
          onClick = { selectedTab = "explore" },
          icon = { Icon(Icons.Outlined.Explore, contentDescription = "Explore") },
          label = { Text("Explore", fontSize = 11.sp) }
        )
        NavigationBarItem(
          selected = selectedTab == "campaigns",
          onClick = { selectedTab = "campaigns" },
          icon = { Icon(Icons.Outlined.Campaign, contentDescription = "Campaigns") },
          label = { Text("Campaigns", fontSize = 11.sp) }
        )
        NavigationBarItem(
          selected = selectedTab == "messages",
          onClick = { selectedTab = "messages" },
          icon = { Icon(Icons.Outlined.ChatBubbleOutline, contentDescription = "Messages") },
          label = { Text("Messages", fontSize = 11.sp) }
        )
        NavigationBarItem(
          selected = selectedTab == "hub",
          onClick = { selectedTab = "hub" },
          icon = { Icon(Icons.Outlined.Dashboard, contentDescription = "Hub") },
          label = { Text("Hub", fontSize = 11.sp) }
        )
      }
    }
  ) { innerPadding ->
    Box(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding)
    ) {
      when (selectedTab) {
        "feed" -> FeedScreen(
          container = container,
          onOpenCampaign = onOpenCampaign,
          onOpenOrganization = onOpenOrganization,
          onOpenCreator = onOpenCreator,
          onShowMessage = onShowMessage
        )
        "explore" -> ExploreScreen(
          container = container,
          initialQuery = exploreQuery,
          onOpenCreator = onOpenCreator,
          onOpenOrganization = onOpenOrganization,
          onOpenChatRoom = onOpenChatRoom,
          onShowMessage = onShowMessage
        )
        "campaigns" -> CampaignsListScreen(
          container = container,
          onOpenCampaign = onOpenCampaign,
          onLaunchCampaign = onLaunchCampaign,
          onShowMessage = onShowMessage
        )
        "messages" -> ConversationsListScreen(
          container = container,
          onOpenChatRoom = onOpenChatRoom,
          onShowMessage = onShowMessage
        )
        else -> WorkspaceHubTab(
          userFullName = me?.fullName ?: "Member",
          userRole = me?.role ?: "influencer",
          userEmail = me?.email.orEmpty(),
          avatarUrl = resolveMediaUrl(me?.avatarUrl, serverBase),
          verified = me?.isVerified == true,
          unreadNotifications = unreadNotifs,
          onOpenDashboard = onOpenDashboard,
          onOpenApplications = onOpenApplications,
          onOpenMyProfile = onOpenMyProfile,
          onLaunchCampaign = onLaunchCampaign,
          onOpenNotifications = onOpenNotifications,
          onOpenSettings = onOpenSettings,
          onOpenAdmin = onOpenAdmin,
          onLogout = onLogout
        )
      }
    }
  }

  if (showSearchDialog) {
    var queryDraft by remember { mutableStateOf(exploreQuery) }
    AlertDialog(
      onDismissRequest = { showSearchDialog = false },
      title = { Text("Search Network", fontWeight = FontWeight.Bold) },
      text = {
        OutlinedTextField(
          value = queryDraft,
          onValueChange = { queryDraft = it },
          label = { Text("Creators, brands, or skills") },
          singleLine = true,
          modifier = Modifier.fillMaxWidth()
        )
      },
      confirmButton = {
        Button(onClick = {
          exploreQuery = queryDraft.trim()
          showSearchDialog = false
          selectedTab = "explore"
        }) { Text("Search") }
      },
      dismissButton = {
        TextButton(onClick = { showSearchDialog = false }) { Text("Cancel") }
      }
    )
  }
}

@Composable
private fun WorkspaceHubTab(
  userFullName: String,
  userRole: String,
  userEmail: String,
  avatarUrl: String,
  verified: Boolean,
  unreadNotifications: Int,
  onOpenDashboard: () -> Unit,
  onOpenApplications: () -> Unit,
  onOpenMyProfile: () -> Unit,
  onLaunchCampaign: () -> Unit,
  onOpenNotifications: () -> Unit,
  onOpenSettings: () -> Unit,
  onOpenAdmin: () -> Unit,
  onLogout: () -> Unit
) {
  Column(
    modifier = Modifier
      .fillMaxSize()
      .verticalScroll(rememberScrollState())
      .padding(16.dp),
    verticalArrangement = Arrangement.spacedBy(12.dp)
  ) {
    SurfaceCard {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        UserAvatar(src = avatarUrl, name = userFullName, size = 54, verified = verified)
        Column(modifier = Modifier.weight(1f)) {
          Text(userFullName, style = MaterialTheme.typography.titleMedium)
          Text(userEmail, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Text(userRole.replaceFirstChar { it.uppercaseChar() }, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
        }
      }
    }

    if (userRole in listOf("organization", "influencer", "freelancer")) {
      HubMenuItem(Icons.Outlined.Dashboard, "Role Dashboard", "KPIs, smart recommendations & recent activity", onOpenDashboard)
      HubMenuItem(Icons.Outlined.AssignmentTurnedIn, "Applications & Collaborations", "Proposals, invitations & deliverable checklists", onOpenApplications)
      HubMenuItem(Icons.Outlined.PersonOutline, "My Profile & Portfolio", "Edit bio, resume, social channels & reels", onOpenMyProfile)
    }
    if (userRole == "organization") {
      HubMenuItem(Icons.Outlined.AddCircleOutline, "Launch New Campaign", "Create Brand Ambassador or Collaborator brief", onLaunchCampaign)
    }
    if (userRole == "admin") {
      HubMenuItem(Icons.Outlined.AdminPanelSettings, "Admin Console", "Verify brands, moderate posts, review reports", onOpenAdmin)
    }
    HubMenuItem(
      Icons.Outlined.NotificationsNone,
      if (unreadNotifications > 0) "Notifications ($unreadNotifications unread)" else "Notifications",
      "Activity across campaigns, messages, and feed",
      onOpenNotifications
    )
    HubMenuItem(Icons.Outlined.Settings, "Account & Privacy Settings", "Verification, privacy, theme & server URL", onOpenSettings)

    Spacer(Modifier.height(4.dp))
    OutlinedButton(
      onClick = onLogout,
      colors = ButtonDefaults.outlinedButtonColors(contentColor = Rose600),
      shape = RoundedCornerShape(14.dp),
      modifier = Modifier.fillMaxWidth().height(48.dp)
    ) {
      Icon(Icons.Outlined.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
      Spacer(Modifier.width(8.dp))
      Text("Sign Out", fontWeight = FontWeight.Bold)
    }
  }
}

@Composable
private fun HubMenuItem(
  icon: ImageVector,
  title: String,
  subtitle: String,
  onClick: () -> Unit
) {
  SurfaceCard(onClick = onClick, contentPadding = 14.dp) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
      Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
          .size(40.dp)
          .clip(RoundedCornerShape(12.dp))
          .background(MaterialTheme.colorScheme.primaryContainer)
      ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
      }
      Column(modifier = Modifier.weight(1f)) {
        Text(title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
        Text(subtitle, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
      }
      Icon(Icons.Outlined.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
  }
}
