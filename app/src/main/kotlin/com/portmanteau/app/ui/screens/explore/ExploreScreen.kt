package com.portmanteau.app.ui.screens.explore

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.CreateConversationRequest
import com.portmanteau.app.core.model.CreatorProfile
import com.portmanteau.app.core.model.Organization
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.platform.LocationHelper
import com.portmanteau.app.ui.components.*
import kotlinx.coroutines.launch

private val EXPLORE_TABS = listOf(
  "all_creators" to "All Creators",
  "influencer" to "Influencers",
  "freelancer" to "Freelancers",
  "organizations" to "Organizations"
)

@Composable
fun ExploreScreen(
  container: AppContainer,
  initialQuery: String = "",
  onOpenCreator: (String) -> Unit,
  onOpenOrganization: (String) -> Unit,
  onOpenChatRoom: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val serverBase = container.sessionManager.socketBaseUrl

  var activeTab by remember { mutableStateOf("all_creators") }
  var loading by remember { mutableStateOf(true) }
  var showAdvanced by remember { mutableStateOf(false) }

  var q by remember(initialQuery) { mutableStateOf(initialQuery) }
  var category by remember { mutableStateOf("") }
  var industry by remember { mutableStateOf("") }
  var platform by remember { mutableStateOf("") }
  var skill by remember { mutableStateOf("") }
  var minFollowers by remember { mutableStateOf("") }
  var minEngagement by remember { mutableStateOf("") }
  var minExperience by remember { mutableStateOf("") }
  var location by remember { mutableStateOf("") }

  var creators by remember { mutableStateOf<List<CreatorProfile>>(emptyList()) }
  var organizations by remember { mutableStateOf<List<Organization>>(emptyList()) }

  val locationLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestMultiplePermissions()
  ) { grants ->
    if (grants.values.any { it }) {
      scope.launch {
        LocationHelper.fetchCurrentCityCountry(context)
          .onSuccess { location = it }
          .onFailure { onShowMessage(it.message ?: "Unable to fetch GPS location.") }
      }
    }
  }

  fun search() {
    loading = true
    scope.launch {
      if (activeTab == "organizations") {
        val params = buildMap {
          if (q.isNotBlank()) put("q", q.trim())
          if (industry.isNotBlank()) put("industry", industry.trim())
          if (category.isNotBlank()) put("category", category.trim())
        }
        runCatching { container.api.listOrganizations(params) }
          .onSuccess { res ->
            organizations = res.data
            loading = false
          }
          .onFailure { err ->
            loading = false
            onShowMessage(NetworkModule.parseApiError(err))
          }
      } else {
        val params = buildMap {
          if (activeTab != "all_creators") put("creatorType", activeTab)
          if (q.isNotBlank()) put("q", q.trim())
          if (category.isNotBlank()) put("category", category.trim())
          if (platform.isNotBlank()) put("platform", platform.trim())
          if (skill.isNotBlank()) put("skill", skill.trim())
          if (minFollowers.isNotBlank()) put("minFollowers", minFollowers.trim())
          if (minEngagement.isNotBlank()) put("minEngagement", minEngagement.trim())
          if (minExperience.isNotBlank()) put("minExperience", minExperience.trim())
          if (location.isNotBlank()) put("location", location.trim())
        }
        runCatching { container.api.listCreators(params) }
          .onSuccess { res ->
            creators = res.data
            loading = false
          }
          .onFailure { err ->
            loading = false
            onShowMessage(NetworkModule.parseApiError(err))
          }
      }
    }
  }

  fun messageUser(userId: String?) {
    if (userId.isNullOrBlank()) return
    scope.launch {
      runCatching { container.api.createOrGetConversation(CreateConversationRequest(userId)) }
        .onSuccess { res -> res.data?._id?.let(onOpenChatRoom) }
        .onFailure { err -> onShowMessage(NetworkModule.parseApiError(err)) }
    }
  }

  LaunchedEffect(activeTab, initialQuery) {
    search()
  }

  Column(modifier = Modifier.fillMaxSize()) {
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .horizontalScroll(rememberScrollState())
        .padding(horizontal = 16.dp, vertical = 10.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
      EXPLORE_TABS.forEach { (value, label) ->
        FilterChip(
          selected = activeTab == value,
          onClick = { activeTab = value },
          label = { Text(label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }
        )
      }
    }

    LazyColumn(
      modifier = Modifier.fillMaxSize(),
      contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 24.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      item {
        SurfaceCard(contentPadding = 14.dp) {
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
              value = q,
              onValueChange = { q = it },
              placeholder = { Text("Search name, skills, bio...") },
              singleLine = true,
              leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.weight(1f)
            )
            Button(onClick = { search() }, shape = RoundedCornerShape(12.dp), modifier = Modifier.height(52.dp)) {
              Text("Search")
            }
          }

          Spacer(Modifier.height(8.dp))
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            TextButton(onClick = { showAdvanced = !showAdvanced }) {
              Icon(Icons.Outlined.Tune, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(Modifier.width(4.dp))
              Text(if (showAdvanced) "Hide Filters" else "Filters", fontSize = 12.sp)
            }
            TextButton(onClick = {
              q = ""; category = ""; industry = ""; platform = ""; skill = ""
              minFollowers = ""; minEngagement = ""; minExperience = ""; location = ""
              search()
            }) {
              Text("Reset", fontSize = 12.sp)
            }
          }

          if (showAdvanced) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              if (activeTab == "organizations") {
                OutlinedTextField(value = industry, onValueChange = { industry = it }, label = { Text("Industry") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Business Category") }, singleLine = true, modifier = Modifier.fillMaxWidth())
              } else {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                  listOf("" to "All Platforms", "youtube" to "YouTube", "instagram" to "Instagram", "reddit" to "Reddit").forEach { (pVal, pLabel) ->
                    FilterChip(selected = platform == pVal, onClick = { platform = pVal }, label = { Text(pLabel, fontSize = 11.sp) })
                  }
                }
                OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category / Niche") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = skill, onValueChange = { skill = it }, label = { Text("Skill") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  OutlinedTextField(value = minFollowers, onValueChange = { minFollowers = it }, label = { Text("Min Followers") }, singleLine = true, modifier = Modifier.weight(1f))
                  OutlinedTextField(value = minEngagement, onValueChange = { minEngagement = it }, label = { Text("Min ER %") }, singleLine = true, modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  OutlinedTextField(value = minExperience, onValueChange = { minExperience = it }, label = { Text("Min Yrs Exp") }, singleLine = true, modifier = Modifier.weight(1f))
                  OutlinedTextField(
                    value = location,
                    onValueChange = { location = it },
                    label = { Text("Location") },
                    singleLine = true,
                    trailingIcon = {
                      IconButton(onClick = {
                        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                        if (fine) {
                          scope.launch { LocationHelper.fetchCurrentCityCountry(context).onSuccess { location = it } }
                        } else {
                          locationLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                        }
                      }) {
                        Icon(Icons.Outlined.MyLocation, contentDescription = "GPS", modifier = Modifier.size(18.dp))
                      }
                    },
                    modifier = Modifier.weight(1.3f)
                  )
                }
              }
            }
          }
        }
      }

      if (loading) {
        item { LoadingSkeletonList(3) }
      } else if (activeTab == "organizations") {
        if (organizations.isEmpty()) {
          item {
            EmptyStateView(
              icon = Icons.Outlined.Business,
              title = "No organizations matched",
              description = "Try adjusting your industry or keyword filters."
            )
          }
        } else {
          items(organizations, key = { it._id }) { org ->
            SurfaceCard {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                UserAvatar(
                  src = resolveMediaUrl(org.logoUrl.ifBlank { org.user?.avatarUrl }, serverBase),
                  name = org.name,
                  size = 48,
                  verified = org.isVerified
                )
                Column(modifier = Modifier.weight(1f)) {
                  Text(org.name, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                  Text(org.industry, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
                  Text(org.location.ifBlank { "Global" }, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
              }
              if (org.description.isNotBlank() || org.tagline.isNotBlank()) {
                Spacer(Modifier.height(10.dp))
                Text(org.description.ifBlank { org.tagline }, style = MaterialTheme.typography.bodySmall, maxLines = 3)
              }
              Spacer(Modifier.height(12.dp))
              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { onOpenOrganization(org._id) }, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f)) {
                  Text("View Brand", fontSize = 12.sp)
                }
                OutlinedButton(onClick = { messageUser(org.user?._id) }, shape = RoundedCornerShape(12.dp)) {
                  Text("Message", fontSize = 12.sp)
                }
              }
            }
          }
        }
      } else {
        if (creators.isEmpty()) {
          item {
            EmptyStateView(
              icon = Icons.Outlined.PersonSearch,
              title = "No creators matched",
              description = "Broaden your skill, platform, or audience filters."
            )
          }
        } else {
          items(creators, key = { it._id }) { creator ->
            SurfaceCard {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                UserAvatar(
                  src = resolveMediaUrl(creator.user?.avatarUrl, serverBase),
                  name = creator.displayName,
                  size = 48,
                  verified = creator.user?.isVerified == true
                )
                Column(modifier = Modifier.weight(1f)) {
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(creator.displayName, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                    StatusBadge(creator.creatorType)
                  }
                  Text(creator.headline, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  Text("${creator.location.ifBlank { "Remote" }} • ${creator.experienceYears} yrs exp", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
              }

              if (creator.bio.isNotBlank()) {
                Spacer(Modifier.height(8.dp))
                Text(creator.bio, style = MaterialTheme.typography.bodySmall, maxLines = 2)
              }

              if (creator.skills.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                  creator.skills.take(5).forEach { sk ->
                    AssistChip(onClick = {}, label = { Text(sk, fontSize = 11.sp) })
                  }
                }
              }

              if (creator.socialAccounts.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Surface(
                  shape = RoundedCornerShape(12.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    creator.socialAccounts.forEach { sa ->
                      Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("${sa.platform.replaceFirstChar { it.uppercaseChar() }} (@${sa.handle})", fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                        val metricsText = sa.metrics?.followersOrSubscribers?.let { followers ->
                          "${formatNumber(followers)} • ${sa.metrics.engagementRate ?: "—"}% ER" + if (sa.isDemoData) " (Demo)" else ""
                        } ?: "Link Connected"
                        Text(metricsText, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                    }
                  }
                }
              }

              Spacer(Modifier.height(12.dp))
              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                  onClick = { onOpenCreator(creator.user?._id ?: creator._id) },
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.weight(1f)
                ) {
                  Text("View Portfolio", fontSize = 12.sp)
                }
                OutlinedButton(onClick = { messageUser(creator.user?._id) }, shape = RoundedCornerShape(12.dp)) {
                  Text("Message", fontSize = 12.sp)
                }
              }
            }
          }
        }
      }
    }
  }
}
