package com.portmanteau.app.ui.screens.misc

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.*
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.screens.auth.ServerUrlDialog
import com.portmanteau.app.ui.theme.Rose600
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onNavigateLink: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  var loading by remember { mutableStateOf(true) }
  var notifications by remember { mutableStateOf<List<AppNotification>>(emptyList()) }

  fun load() {
    loading = true
    scope.launch {
      runCatching { container.api.getNotifications() }
        .onSuccess { res ->
          notifications = res.data
          container.socketManager.setUnreadNotifications(res.unreadCount)
          loading = false
        }
        .onFailure {
          loading = false
          onShowMessage(NetworkModule.parseApiError(it))
        }
    }
  }

  LaunchedEffect(Unit) { load() }
  LaunchedEffect(Unit) {
    container.socketManager.notificationFlow.collect { notif ->
      if (notifications.none { it._id == notif._id }) {
        notifications = listOf(notif) + notifications
      }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Notifications", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        },
        actions = {
          TextButton(onClick = {
            scope.launch {
              runCatching { container.api.markAllNotificationsRead() }
                .onSuccess {
                  notifications = notifications.map { it.copy(isRead = true) }
                  container.socketManager.setUnreadNotifications(0)
                }
            }
          }) {
            Text("Mark All Read", fontSize = 12.sp)
          }
        }
      )
    }
  ) { padding ->
    if (loading) {
      Box(Modifier.padding(padding).padding(16.dp)) { LoadingSkeletonList(3) }
    } else if (notifications.isEmpty()) {
      Box(Modifier.padding(padding).padding(16.dp)) {
        EmptyStateView(
          icon = Icons.Outlined.NotificationsNone,
          title = "You're all caught up",
          description = "New collaboration invitations, messages, and likes will appear here."
        )
      }
    } else {
      LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
      ) {
        items(notifications, key = { it._id }) { n ->
          SurfaceCard(
            contentPadding = 14.dp,
            onClick = {
              if (!n.isRead) {
                notifications = notifications.map { if (it._id == n._id) it.copy(isRead = true) else it }
                container.socketManager.decrementUnreadNotifications()
                scope.launch { runCatching { container.api.markNotificationRead(n._id) } }
              }
              if (n.link.isNotBlank()) onNavigateLink(n.link)
            }
          ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
              Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                  if (!n.isRead) Badge()
                  Text(n.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                }
                Text(n.message, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(formatShortDate(n.createdAt), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
              }
              if (!n.isRead) {
                TextButton(onClick = {
                  notifications = notifications.map { if (it._id == n._id) it.copy(isRead = true) else it }
                  container.socketManager.decrementUnreadNotifications()
                  scope.launch { runCatching { container.api.markNotificationRead(n._id) } }
                }) {
                  Text("Read", fontSize = 12.sp)
                }
              }
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onLogout: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val themeMode by container.sessionManager.themeMode.collectAsState()
  val apiUrl by container.sessionManager.apiBaseUrl.collectAsState()

  var fullName by remember(me) { mutableStateOf(me?.fullName.orEmpty()) }
  var profileVisibility by remember(me) { mutableStateOf(me?.privacySettings?.profileVisibility ?: "public") }
  var allowDm by remember(me) { mutableStateOf(me?.privacySettings?.allowDirectMessages ?: true) }
  var verifyToken by remember { mutableStateOf("") }
  var showServerDialog by remember { mutableStateOf(false) }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Account & Privacy Settings", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    LazyColumn(
      modifier = Modifier.fillMaxSize().padding(padding),
      contentPadding = PaddingValues(16.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
      item {
        SurfaceCard {
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column {
              Text("Email Verification", style = MaterialTheme.typography.titleMedium)
              Text(me?.email.orEmpty(), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            StatusBadge(if (me?.emailVerified == true) "verified" else "pending", label = if (me?.emailVerified == true) "Verified" else "Unverified")
          }
          if (me?.emailVerified != true) {
            Spacer(Modifier.height(10.dp))
            FilledTonalButton(onClick = {
              scope.launch {
                container.authRepository.resendVerification()
                  .onSuccess { res ->
                    verifyToken = res.emailVerificationPreviewToken.orEmpty()
                    onShowMessage("Verification token generated.")
                  }
                  .onFailure { onShowMessage(it.message ?: "Failed.") }
              }
            }) { Text("Generate Verification Token", fontSize = 12.sp) }
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(
              value = verifyToken,
              onValueChange = { verifyToken = it },
              label = { Text("Verification Token") },
              singleLine = true,
              modifier = Modifier.fillMaxWidth()
            )
            if (verifyToken.isNotBlank()) {
              Spacer(Modifier.height(8.dp))
              Button(onClick = {
                scope.launch {
                  container.authRepository.verifyEmail(verifyToken)
                    .onSuccess { onShowMessage("Email verified!") }
                    .onFailure { onShowMessage(it.message ?: "Verification failed.") }
                }
              }) { Text("Confirm Email Now", fontSize = 12.sp) }
            }
          }
        }
      }

      item {
        SurfaceCard {
          Text("General, Theme & Privacy", style = MaterialTheme.typography.titleMedium)
          Spacer(Modifier.height(10.dp))
          OutlinedTextField(value = fullName, onValueChange = { fullName = it }, label = { Text("Display Name") }, modifier = Modifier.fillMaxWidth())
          Spacer(Modifier.height(10.dp))
          Text("Profile Visibility", style = MaterialTheme.typography.labelSmall)
          Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("public", "connections", "private").forEach { v ->
              FilterChip(selected = profileVisibility == v, onClick = { profileVisibility = v }, label = { Text(v.replaceFirstChar { it.uppercaseChar() }, fontSize = 11.sp) })
            }
          }
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Text("Allow direct messages", fontSize = 14.sp, modifier = Modifier.weight(1f))
            Switch(checked = allowDm, onCheckedChange = { allowDm = it })
          }
          Spacer(Modifier.height(6.dp))
          Text("Appearance Theme", style = MaterialTheme.typography.labelSmall)
          Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("system", "light", "dark").forEach { t ->
              FilterChip(
                selected = themeMode == t,
                onClick = { container.sessionManager.setThemeMode(t) },
                label = { Text(t.replaceFirstChar { it.uppercaseChar() }, fontSize = 11.sp) }
              )
            }
          }
          Spacer(Modifier.height(12.dp))
          Button(
            onClick = {
              scope.launch {
                container.authRepository.updateSettings(
                  UpdateSettingsRequest(
                    fullName = fullName.trim().takeIf { it.isNotEmpty() },
                    privacySettings = PrivacySettings(
                      profileVisibility = profileVisibility,
                      showContactEmail = me?.privacySettings?.showContactEmail ?: true,
                      allowDirectMessages = allowDm
                    ),
                    themePreference = themeMode
                  )
                ).onSuccess {
                  onShowMessage("Settings saved!")
                }.onFailure {
                  onShowMessage(it.message ?: "Failed to save settings.")
                }
              }
            },
            modifier = Modifier.fillMaxWidth()
          ) { Text("Save Settings") }
        }
      }

      item {
        SurfaceCard {
          Text("Connection & Session", style = MaterialTheme.typography.titleMedium)
          Spacer(Modifier.height(6.dp))
          Text("Server: $apiUrl", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Spacer(Modifier.height(8.dp))
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = { showServerDialog = true }, modifier = Modifier.weight(1f)) {
              Text("Change Server")
            }
            Button(
              onClick = onLogout,
              colors = ButtonDefaults.buttonColors(containerColor = Rose600),
              modifier = Modifier.weight(1f)
            ) {
              Text("Sign Out")
            }
          }
        }
      }
    }
  }

  if (showServerDialog) {
    ServerUrlDialog(
      currentUrl = apiUrl,
      onDismiss = { showServerDialog = false },
      onSave = { newUrl ->
        container.sessionManager.setServerBaseUrl(newUrl)
        container.socketManager.connect()
        showServerDialog = false
        onShowMessage("Server updated.")
      }
    )
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminDashboardScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  var tab by remember { mutableStateOf("users") }
  var loading by remember { mutableStateOf(true) }
  var stats by remember { mutableStateOf<AdminStats?>(null) }
  var users by remember { mutableStateOf<List<User>>(emptyList()) }
  var orgs by remember { mutableStateOf<List<Organization>>(emptyList()) }
  var reports by remember { mutableStateOf<List<Report>>(emptyList()) }
  var posts by remember { mutableStateOf<List<Post>>(emptyList()) }
  var categories by remember { mutableStateOf<List<Category>>(emptyList()) }

  var catName by remember { mutableStateOf("") }
  var catType by remember { mutableStateOf("creator_niche") }

  fun loadAll() {
    loading = true
    scope.launch {
      runCatching { container.api.getAdminStats() }.onSuccess { stats = it.data }
      runCatching { container.api.getAdminUsers() }.onSuccess { users = it.data.orEmpty() }
      runCatching { container.api.getAdminOrganizations() }.onSuccess { orgs = it.data.orEmpty() }
      runCatching { container.api.getAdminReports() }.onSuccess { reports = it.data.orEmpty() }
      runCatching { container.api.getAdminPosts() }.onSuccess { posts = it.data.orEmpty() }
      runCatching { container.api.getCategories() }.onSuccess { categories = it.data.orEmpty() }
      loading = false
    }
  }

  LaunchedEffect(Unit) { loadAll() }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Admin Console", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(modifier = Modifier.fillMaxSize().padding(padding)) {
      stats?.let { s ->
        Row(
          modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          AdminStatChip("Posts", "${s.totalPosts}", Modifier.weight(1f))
          AdminStatChip("Open Camp.", "${s.openCampaigns}", Modifier.weight(1f))
          AdminStatChip("Collabs", "${s.activeCollaborations}", Modifier.weight(1f))
          AdminStatChip("Reports", "${s.openReports}", Modifier.weight(1f))
        }
      }

      Row(
        modifier = Modifier
          .fillMaxWidth()
          .horizontalScroll(rememberScrollState())
          .padding(horizontal = 16.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        listOf("users", "organizations", "reports", "posts", "categories").forEach { t ->
          FilterChip(selected = tab == t, onClick = { tab = t }, label = { Text(t.replaceFirstChar { it.uppercaseChar() }, fontSize = 12.sp) })
        }
      }

      if (loading) {
        Box(Modifier.padding(16.dp)) { LoadingSkeletonList(3) }
      } else {
        LazyColumn(
          modifier = Modifier.fillMaxSize(),
          contentPadding = PaddingValues(16.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          when (tab) {
            "users" -> items(users, key = { it._id }) { u ->
              SurfaceCard(contentPadding = 12.dp) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(u.fullName, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Text("${u.email} • ${u.role}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatusBadge(u.status)
                    if (u.role != "admin") {
                      OutlinedButton(onClick = {
                        val next = if (u.status == "active") "suspended" else "active"
                        scope.launch {
                          runCatching { container.api.updateAdminUserStatus(u._id, UpdateUserStatusRequest(next)) }
                            .onSuccess {
                              users = users.map { if (it._id == u._id) it.copy(status = next) else it }
                              onShowMessage("User $next")
                            }
                            .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                        }
                      }) { Text(if (u.status == "active") "Suspend" else "Activate", fontSize = 11.sp) }
                    }
                  }
                }
              }
            }

            "organizations" -> items(orgs, key = { it._id }) { o ->
              SurfaceCard(contentPadding = 12.dp) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(o.name, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Text("${o.industry} • ${o.contactEmail}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  StatusBadge(o.verificationStatus)
                }
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  Button(onClick = {
                    scope.launch {
                      runCatching { container.api.verifyAdminOrganization(o._id, VerifyOrgRequest("verified")) }
                        .onSuccess { loadAll(); onShowMessage("Organization verified") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Verify", fontSize = 11.sp) }
                  OutlinedButton(onClick = {
                    scope.launch {
                      runCatching { container.api.verifyAdminOrganization(o._id, VerifyOrgRequest("rejected")) }
                        .onSuccess { loadAll(); onShowMessage("Organization rejected") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Reject", fontSize = 11.sp) }
                }
              }
            }

            "reports" -> items(reports, key = { it._id }) { r ->
              SurfaceCard(contentPadding = 12.dp) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text("${r.targetType.replaceFirstChar { it.uppercaseChar() }}: ${r.reason}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text("By ${r.reporter?.fullName ?: "User"} • ${formatShortDate(r.createdAt)}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  StatusBadge(r.status)
                }
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  Button(onClick = {
                    scope.launch {
                      runCatching { container.api.resolveAdminReport(r._id, ResolveReportRequest("resolved", "Reviewed by admin")) }
                        .onSuccess { loadAll(); onShowMessage("Report resolved") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Resolve", fontSize = 11.sp) }
                  OutlinedButton(onClick = {
                    scope.launch {
                      runCatching { container.api.resolveAdminReport(r._id, ResolveReportRequest("dismissed", "Dismissed by admin")) }
                        .onSuccess { loadAll(); onShowMessage("Report dismissed") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Dismiss", fontSize = 11.sp) }
                }
              }
            }

            "posts" -> items(posts, key = { it._id }) { p ->
              SurfaceCard(contentPadding = 12.dp) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(p.title.ifBlank { p.content }, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1)
                    Text("By ${p.author?.fullName ?: "User"}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  StatusBadge(p.moderationStatus)
                }
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  FilledTonalButton(onClick = {
                    scope.launch {
                      runCatching { container.api.moderateAdminPost(p._id, ModeratePostRequest("approved")) }
                        .onSuccess { loadAll(); onShowMessage("Post approved") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Approve", fontSize = 11.sp) }
                  OutlinedButton(onClick = {
                    scope.launch {
                      runCatching { container.api.moderateAdminPost(p._id, ModeratePostRequest("removed")) }
                        .onSuccess { loadAll(); onShowMessage("Post removed") }
                    }
                  }, modifier = Modifier.weight(1f)) { Text("Remove", fontSize = 11.sp, color = Rose600) }
                }
              }
            }

            "categories" -> {
              item {
                SurfaceCard {
                  OutlinedTextField(value = catName, onValueChange = { catName = it }, label = { Text("Category Name") }, modifier = Modifier.fillMaxWidth())
                  Spacer(Modifier.height(8.dp))
                  Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("industry", "creator_niche", "skill").forEach { t ->
                      FilterChip(selected = catType == t, onClick = { catType = t }, label = { Text(t, fontSize = 11.sp) })
                    }
                  }
                  Button(onClick = {
                    if (catName.isBlank()) return@Button
                    scope.launch {
                      runCatching { container.api.createCategory(CreateCategoryRequest(catName.trim(), catType)) }
                        .onSuccess {
                          catName = ""
                          runCatching { container.api.getCategories() }.onSuccess { categories = it.data.orEmpty() }
                          onShowMessage("Category added!")
                        }
                    }
                  }, modifier = Modifier.fillMaxWidth()) { Text("Add Category") }
                }
              }
              items(categories, key = { it._id }) { cat ->
                SurfaceCard(contentPadding = 12.dp) {
                  Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("${cat.name} (${cat.type})", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    TextButton(onClick = {
                      scope.launch {
                        runCatching { container.api.deleteCategory(cat._id) }
                          .onSuccess { categories = categories.filterNot { it._id == cat._id } }
                      }
                    }) { Text("Delete", color = Rose600, fontSize = 12.sp) }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun AdminStatChip(label: String, value: String, modifier: Modifier = Modifier) {
  SurfaceCard(modifier = modifier, contentPadding = 8.dp) {
    Text(label, fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
    Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = MaterialTheme.colorScheme.primary)
  }
}
