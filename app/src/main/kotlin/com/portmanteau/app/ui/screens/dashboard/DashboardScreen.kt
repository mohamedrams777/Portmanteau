package com.portmanteau.app.ui.screens.dashboard

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
import com.portmanteau.app.core.model.DashboardResponse
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.theme.Emerald600
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onOpenCampaign: (String) -> Unit,
  onOpenCreator: (String) -> Unit,
  onLaunchCampaign: () -> Unit,
  onOpenApplications: () -> Unit,
  onOpenMyProfile: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  val serverBase = container.sessionManager.socketBaseUrl

  var loading by remember { mutableStateOf(true) }
  var dashboard by remember { mutableStateOf<DashboardResponse?>(null) }

  LaunchedEffect(Unit) {
    scope.launch {
      runCatching { container.api.getDashboard() }
        .onSuccess { res ->
          dashboard = res
          loading = false
        }
        .onFailure { err ->
          loading = false
          onShowMessage(NetworkModule.parseApiError(err))
        }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = {
          val roleLabel = dashboard?.role?.replaceFirstChar { it.uppercaseChar() }.orEmpty()
          Text(if (roleLabel.isNotEmpty()) "$roleLabel Dashboard" else "Dashboard", fontWeight = FontWeight.Bold)
        },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    if (loading) {
      Box(Modifier.padding(padding).padding(16.dp)) { LoadingSkeletonList(3) }
    } else {
      val res = dashboard
      val data = res?.data
      val role = res?.role.orEmpty()

      LazyColumn(
        modifier = Modifier
          .fillMaxSize()
          .padding(padding),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        if (role == "organization" && data != null) {
          item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              KpiBox("Campaigns", "${data.stats.totalCampaigns}", Modifier.weight(1f))
              KpiBox("Open", "${data.stats.openCampaigns}", Modifier.weight(1f))
              KpiBox("Applications", "${data.stats.totalApplications}", Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              KpiBox("Active Collabs", "${data.stats.activeCollaborations}", Modifier.weight(1f))
              KpiBox("Ambassadors", "${data.stats.brandAmbassadors}", Modifier.weight(1f))
            }
          }

          item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Button(onClick = onLaunchCampaign, modifier = Modifier.weight(1f)) {
                Text("Launch Campaign", fontSize = 12.sp)
              }
              OutlinedButton(onClick = onOpenApplications, modifier = Modifier.weight(1f)) {
                Text("Manage Applicants", fontSize = 12.sp)
              }
            }
          }

          item {
            SurfaceCard {
              Text("Your Campaigns", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              if (data.campaigns.isEmpty()) {
                Text("No campaigns published yet.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
              } else {
                data.campaigns.forEach { camp ->
                  Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                    onClick = { onOpenCampaign(camp._id) },
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                  ) {
                    Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                      Column(modifier = Modifier.weight(1f)) {
                        Text(camp.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Text("${camp.applicationsCount} applicants", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                      StatusBadge(camp.status)
                    }
                  }
                }
              }
            }
          }

          if (data.recommendedCreators.isNotEmpty()) {
            item {
              SurfaceCard {
                Text("Recommended Creators", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                data.recommendedCreators.forEach { rec ->
                  Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                    onClick = { onOpenCreator(rec.creator.user?._id ?: rec.creator._id) },
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                  ) {
                    Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                      UserAvatar(src = resolveMediaUrl(rec.creator.user?.avatarUrl, serverBase), name = rec.creator.displayName, size = 38)
                      Column(modifier = Modifier.weight(1f)) {
                        Text(rec.creator.displayName, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Text(rec.matchReasons.joinToString(" • "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                      StatusBadge("verified", label = "${rec.matchScore}%")
                    }
                  }
                }
              }
            }
          }
        } else if ((role == "influencer" || role == "freelancer") && data != null) {
          item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              KpiBox("Completion", "${data.stats.profileCompletion}%", Modifier.weight(1f))
              KpiBox("Applied", "${data.stats.totalApplications}", Modifier.weight(1f))
              KpiBox("Invites", "${data.stats.invitationsCount}", Modifier.weight(1f))
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              KpiBox("Active Collabs", "${data.stats.activeCollaborations}", Modifier.weight(1f))
              KpiBox(
                if (role == "influencer") "Portfolio" else "Completed",
                if (role == "influencer") "${data.stats.portfolioCount}" else "${data.stats.completedCollaborations}",
                Modifier.weight(1f)
              )
            }
          }

          item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
              Button(onClick = onOpenMyProfile, modifier = Modifier.weight(1f)) {
                Text("Edit Profile & Channels", fontSize = 12.sp)
              }
              OutlinedButton(onClick = onOpenApplications, modifier = Modifier.weight(1f)) {
                Text("Applications", fontSize = 12.sp)
              }
            }
          }

          item {
            SurfaceCard {
              Text(
                if (role == "influencer") "Recommended Campaigns" else "Recommended Freelance Projects",
                style = MaterialTheme.typography.titleMedium
              )
              Spacer(Modifier.height(8.dp))
              if (data.recommendedCampaigns.isEmpty()) {
                Text("No recommendations yet. Complete your skills & categories in My Profile.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
              } else {
                data.recommendedCampaigns.forEach { rec ->
                  Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                    onClick = { onOpenCampaign(rec.campaign._id) },
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                  ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(rec.campaign.title, fontWeight = FontWeight.Bold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        StatusBadge("verified", label = "${rec.matchScore}% Match")
                      }
                      Text(
                        "${rec.campaign.organization?.name ?: ""} • ${rec.campaign.budget?.currency ?: "USD"} ${formatNumber(rec.campaign.budget?.min)}–${formatNumber(rec.campaign.budget?.max)}",
                        fontSize = 12.sp,
                        color = Emerald600,
                        fontWeight = FontWeight.SemiBold
                      )
                      if (rec.matchReasons.isNotEmpty()) {
                        Text(rec.matchReasons.joinToString(" • "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                    }
                  }
                }
              }
            }
          }

          if (role == "influencer") {
            item {
              SurfaceCard {
                Text("Social Media Channels", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                if (data.socialAccounts.isEmpty()) {
                  Text("No social channels connected yet.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                } else {
                  data.socialAccounts.forEach { sa ->
                    Row(
                      modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                      horizontalArrangement = Arrangement.SpaceBetween,
                      verticalAlignment = Alignment.CenterVertically
                    ) {
                      Column {
                        Text("${sa.platform.replaceFirstChar { it.uppercaseChar() }} (@${sa.handle})", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        sa.metrics?.followersOrSubscribers?.let {
                          Text("${formatNumber(it)} followers • ${sa.metrics.engagementRate ?: "—"}% ER", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                      }
                      StatusBadge(sa.verificationStatus)
                    }
                  }
                }
              }
            }
          }

          item {
            SurfaceCard {
              Text("Recent Applications & Invites", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              if (data.recentApplications.isEmpty()) {
                Text("No applications submitted yet.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
              } else {
                data.recentApplications.forEach { app ->
                  Row(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Column(modifier = Modifier.weight(1f)) {
                      Text(app.campaign?.title ?: "Campaign", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                      Text("${app.organization?.name ?: ""} • ${app.type}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    StatusBadge(app.status)
                  }
                }
              }
            }
          }
        } else {
          item {
            EmptyStateView(
              icon = Icons.Outlined.Dashboard,
              title = "Dashboard Ready",
              description = "Navigate using the main menu to manage platform resources."
            )
          }
        }
      }
    }
  }
}

@Composable
private fun KpiBox(label: String, value: String, modifier: Modifier = Modifier) {
  SurfaceCard(modifier = modifier, contentPadding = 12.dp) {
    Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    Spacer(Modifier.height(4.dp))
    Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = MaterialTheme.colorScheme.primary)
  }
}
