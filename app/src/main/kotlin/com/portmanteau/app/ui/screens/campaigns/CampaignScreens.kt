package com.portmanteau.app.ui.screens.campaigns

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import coil.compose.AsyncImage
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.*
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.platform.FileUploadHelper
import com.portmanteau.app.core.platform.LocationHelper
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.theme.Emerald600
import com.portmanteau.app.ui.theme.Rose600
import kotlinx.coroutines.launch

@Composable
fun CampaignsListScreen(
  container: AppContainer,
  onOpenCampaign: (String) -> Unit,
  onLaunchCampaign: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()

  var q by remember { mutableStateOf("") }
  var collabType by remember { mutableStateOf("") }
  var targetRole by remember { mutableStateOf("") }
  var platform by remember { mutableStateOf("") }
  var loading by remember { mutableStateOf(true) }
  var campaigns by remember { mutableStateOf<List<Campaign>>(emptyList()) }

  fun loadCampaigns() {
    loading = true
    scope.launch {
      val query = buildMap {
        if (q.isNotBlank()) put("q", q.trim())
        if (collabType.isNotBlank()) put("collaborationType", collabType)
        if (targetRole.isNotBlank()) put("targetRole", targetRole)
        if (platform.isNotBlank()) put("platform", platform)
      }
      runCatching { container.api.listCampaigns(query) }
        .onSuccess { res ->
          campaigns = res.data
          loading = false
        }
        .onFailure { err ->
          loading = false
          onShowMessage(NetworkModule.parseApiError(err))
        }
    }
  }

  LaunchedEffect(collabType, targetRole, platform) {
    loadCampaigns()
  }

  Scaffold(
    floatingActionButton = {
      if (me?.role == "organization") {
        ExtendedFloatingActionButton(
          onClick = onLaunchCampaign,
          icon = { Icon(Icons.Outlined.Add, contentDescription = null) },
          text = { Text("Launch Campaign") }
        )
      }
    }
  ) { innerPadding ->
    LazyColumn(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding),
      contentPadding = PaddingValues(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      item {
        SurfaceCard(contentPadding = 14.dp) {
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
              value = q,
              onValueChange = { q = it },
              placeholder = { Text("Search campaigns, skills...") },
              singleLine = true,
              leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.weight(1f)
            )
            Button(onClick = { loadCampaigns() }, shape = RoundedCornerShape(12.dp), modifier = Modifier.height(52.dp)) {
              Text("Go")
            }
          }
          Spacer(Modifier.height(10.dp))
          Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("" to "All Types", "brand_ambassador" to "Brand Ambassador", "brand_collaborator" to "Collaborator").forEach { (v, l) ->
              FilterChip(selected = collabType == v, onClick = { collabType = v }, label = { Text(l, fontSize = 11.sp) })
            }
          }
          Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("" to "Any Role", "influencer" to "Influencers", "freelancer" to "Freelancers").forEach { (v, l) ->
              FilterChip(selected = targetRole == v, onClick = { targetRole = v }, label = { Text(l, fontSize = 11.sp) })
            }
            listOf("youtube" to "YouTube", "instagram" to "Instagram", "reddit" to "Reddit").forEach { (v, l) ->
              FilterChip(
                selected = platform == v,
                onClick = { platform = if (platform == v) "" else v },
                label = { Text(l, fontSize = 11.sp) }
              )
            }
          }
        }
      }

      if (loading) {
        item { LoadingSkeletonList(3) }
      } else if (campaigns.isEmpty()) {
        item {
          EmptyStateView(
            icon = Icons.Outlined.Campaign,
            title = "No open campaigns matched",
            description = "Adjust your filters or check back for new brand partnership opportunities."
          )
        }
      } else {
        items(campaigns, key = { it._id }) { camp ->
          SurfaceCard(onClick = { onOpenCampaign(camp._id) }) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
              StatusBadge(
                status = camp.collaborationType,
                label = if (camp.collaborationType == "brand_ambassador") "Brand Ambassador" else "Collaborator"
              )
              Text(
                text = "${camp.budget?.currency ?: "USD"} ${formatNumber(camp.budget?.min)}–${formatNumber(camp.budget?.max)}",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 13.sp,
                color = Emerald600
              )
            }
            Spacer(Modifier.height(8.dp))
            Text(camp.title, style = MaterialTheme.typography.titleMedium)
            Text(
              text = "${camp.organization?.name ?: "Brand"} • ${camp.category} • ${camp.location}",
              fontSize = 12.sp,
              color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(6.dp))
            Text(camp.description, style = MaterialTheme.typography.bodySmall, maxLines = 2)
            Spacer(Modifier.height(10.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
              Text(
                text = camp.requiredPlatforms.joinToString(" • ") { it.replaceFirstChar { c -> c.uppercaseChar() } }.ifBlank { "Any platform" },
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.SemiBold
              )
              Text("${camp.applicationsCount} applicants", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CampaignDetailScreen(
  campaignId: String,
  container: AppContainer,
  onBack: () -> Unit,
  onOpenOrganization: (String) -> Unit,
  onOpenCreator: (String) -> Unit,
  onEditCampaign: (String) -> Unit,
  onNavigateApplications: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var loading by remember { mutableStateOf(true) }
  var detail by remember { mutableStateOf<CampaignDetailData?>(null) }

  // Apply form state
  var coverMessage by remember { mutableStateOf("") }
  var expectedAmount by remember { mutableStateOf("1500") }
  var sampleVideoUrl by remember { mutableStateOf("") }
  var resumeUrl by remember { mutableStateOf("") }
  var submitting by remember { mutableStateOf(false) }

  val uploadResumeLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
    if (uri != null) {
      scope.launch {
        FileUploadHelper.uriToMultipartPart(context, uri, "file")
          .onSuccess { part ->
            runCatching { container.api.uploadFile(part) }
              .onSuccess { res ->
                resumeUrl = res.data?.url.orEmpty()
                onShowMessage("Resume uploaded!")
              }
              .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
          }
          .onFailure { onShowMessage(it.message ?: "Failed to read file.") }
      }
    }
  }

  LaunchedEffect(campaignId) {
    loading = true
    runCatching { container.api.getCampaign(campaignId) }
      .onSuccess { res ->
        detail = res.data
        loading = false
      }
      .onFailure { err ->
        loading = false
        onShowMessage(NetworkModule.parseApiError(err))
      }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Campaign Brief", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        },
        actions = {
          val camp = detail?.campaign
          if (camp != null && (me?._id == camp.createdBy || me?.role == "admin")) {
            IconButton(onClick = { onEditCampaign(camp._id) }) {
              Icon(Icons.Outlined.Edit, contentDescription = "Edit Campaign")
            }
            IconButton(onClick = {
              scope.launch {
                runCatching { container.api.deleteCampaign(camp._id) }
                  .onSuccess {
                    onShowMessage("Campaign deleted.")
                    onBack()
                  }
                  .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
              }
            }) {
              Icon(Icons.Outlined.DeleteOutline, contentDescription = "Delete Campaign", tint = Rose600)
            }
          }
        }
      )
    }
  ) { padding ->
    if (loading) {
      Box(Modifier.padding(padding).padding(16.dp)) { LoadingSkeletonList(2) }
    } else if (detail == null) {
      Box(Modifier.padding(padding).padding(16.dp)) {
        EmptyStateView(Icons.Outlined.ErrorOutline, "Campaign not found", "This campaign may have been removed.")
      }
    } else {
      val data = detail!!
      val camp = data.campaign
      Column(
        modifier = Modifier
          .fillMaxSize()
          .padding(padding)
          .verticalScroll(rememberScrollState())
          .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        if (camp.media.isNotEmpty()) {
          AsyncImage(
            model = resolveMediaUrl(camp.media.first().url, serverBase),
            contentDescription = camp.title,
            contentScale = ContentScale.Crop,
            modifier = Modifier
              .fillMaxWidth()
              .height(210.dp)
              .clip(RoundedCornerShape(18.dp))
          )
        }

        SurfaceCard {
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
              StatusBadge(camp.collaborationType, label = if (camp.collaborationType == "brand_ambassador") "Brand Ambassador" else "Brand Collaborator")
              StatusBadge(camp.status)
            }
            Text(
              "${camp.budget?.currency ?: "USD"} ${formatNumber(camp.budget?.min)}–${formatNumber(camp.budget?.max)}",
              fontWeight = FontWeight.ExtraBold,
              color = Emerald600,
              fontSize = 14.sp
            )
          }
          Spacer(Modifier.height(10.dp))
          Text(camp.title, style = MaterialTheme.typography.headlineMedium)
          Spacer(Modifier.height(10.dp))

          camp.organization?.let { org ->
            Surface(
              shape = RoundedCornerShape(12.dp),
              color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
              onClick = { onOpenOrganization(org._id) },
              modifier = Modifier.fillMaxWidth()
            ) {
              Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                UserAvatar(src = resolveMediaUrl(org.logoUrl, serverBase), name = org.name, size = 40, verified = org.isVerified)
                Column {
                  Text(org.name, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                  Text("${org.industry} • ${camp.location}", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
              }
            }
          }

          Spacer(Modifier.height(12.dp))
          Text("OVERVIEW", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
          Spacer(Modifier.height(4.dp))
          Text(camp.description, style = MaterialTheme.typography.bodyMedium)

          if (camp.requirements.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            Text("REQUIREMENTS", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(camp.requirements, style = MaterialTheme.typography.bodySmall)
          }

          if (camp.deliverables.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            Text("DELIVERABLES", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(4.dp))
            camp.deliverables.forEach { d ->
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(Icons.Outlined.CheckCircle, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                Text(d, style = MaterialTheme.typography.bodySmall)
              }
            }
          }

          Spacer(Modifier.height(12.dp))
          Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            MetricMiniBox("Min Followers", formatNumber(camp.minFollowers), Modifier.weight(1f))
            MetricMiniBox("Min ER", "${camp.minEngagementRate}%", Modifier.weight(1f))
            MetricMiniBox("Duration", camp.duration, Modifier.weight(1f))
          }
        }

        // Smart Creator Recommendations (for owning org)
        if (data.recommendedCreators.isNotEmpty()) {
          SurfaceCard {
            Text("Smart Creator Recommendations", style = MaterialTheme.typography.titleMedium)
            Text(
              "Matched by niche, skills, engagement quality, track record, and budget",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(10.dp))
            data.recommendedCreators.forEach { rec ->
              Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(vertical = 4.dp)
              ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                      UserAvatar(src = resolveMediaUrl(rec.creator.user?.avatarUrl, serverBase), name = rec.creator.displayName, size = 36, verified = rec.creator.user?.isVerified == true)
                      Column {
                        Text(rec.creator.displayName, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        Text(rec.creator.creatorType.replaceFirstChar { it.uppercaseChar() }, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                      }
                    }
                    StatusBadge("verified", label = "${rec.matchScore}% Match")
                  }
                  if (rec.matchReasons.isNotEmpty()) {
                    Text(rec.matchReasons.joinToString(" • "), fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { onOpenCreator(rec.creator.user?._id ?: rec.creator._id) }, modifier = Modifier.weight(1f)) {
                      Text("Profile", fontSize = 12.sp)
                    }
                    Button(
                      onClick = {
                        val userId = rec.creator.user?._id ?: return@Button
                        scope.launch {
                          runCatching {
                            container.api.inviteCreator(
                              InviteCreatorRequest(
                                campaignId = camp._id,
                                creatorUserId = userId,
                                coverMessage = "We would love to invite you to collaborate on \"${camp.title}\"."
                              )
                            )
                          }.onSuccess {
                            onShowMessage("Collaboration invitation sent!")
                          }.onFailure { err ->
                            onShowMessage(NetworkModule.parseApiError(err))
                          }
                        }
                      },
                      modifier = Modifier.weight(1f)
                    ) {
                      Text("Invite", fontSize = 12.sp)
                    }
                  }
                }
              }
            }
          }
        }

        // Application Panel for Creators
        if (me?.role == "influencer" || me?.role == "freelancer") {
          SurfaceCard {
            val myApp = data.myApplication
            if (myApp != null) {
              Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Your Application", style = MaterialTheme.typography.titleMedium)
                StatusBadge(myApp.status)
              }
              Spacer(Modifier.height(8.dp))
              Text(myApp.coverMessage, style = MaterialTheme.typography.bodySmall)
              Spacer(Modifier.height(10.dp))
              Button(onClick = onNavigateApplications, modifier = Modifier.fillMaxWidth()) {
                Text("Track in Applications")
              }
            } else {
              Text("Apply for this Opportunity", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(10.dp))
              OutlinedTextField(
                value = coverMessage,
                onValueChange = { coverMessage = it },
                label = { Text("Personalized Proposal (min 10 chars)") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = expectedAmount,
                onValueChange = { expectedAmount = it },
                label = { Text("Expected Compensation (${camp.budget?.currency ?: "USD"})") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = sampleVideoUrl,
                onValueChange = { sampleVideoUrl = it },
                label = { Text("Sample Ad Video URL (optional)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = resumeUrl,
                onValueChange = { resumeUrl = it },
                label = { Text("Resume / Media Kit URL (optional)") },
                singleLine = true,
                trailingIcon = {
                  IconButton(onClick = { uploadResumeLauncher.launch("*/*") }) {
                    Icon(Icons.Outlined.UploadFile, contentDescription = "Upload Resume")
                  }
                },
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(12.dp))
              Button(
                onClick = {
                  if (coverMessage.trim().length < 10) {
                    onShowMessage("Proposal must be at least 10 characters.")
                    return@Button
                  }
                  submitting = true
                  scope.launch {
                    runCatching {
                      container.api.applyToCampaign(
                        ApplyCampaignRequest(
                          campaignId = camp._id,
                          coverMessage = coverMessage.trim(),
                          expectedCompensation = ExpectedCompensation(
                            amount = expectedAmount.toDoubleOrNull() ?: 0.0,
                            currency = camp.budget?.currency ?: "USD"
                          ),
                          sampleVideoUrl = sampleVideoUrl.trim(),
                          resumeUrl = resumeUrl.trim()
                        )
                      )
                    }.onSuccess { res ->
                      submitting = false
                      detail = data.copy(myApplication = res.data)
                      onShowMessage("Application submitted!")
                    }.onFailure { err ->
                      submitting = false
                      onShowMessage(NetworkModule.parseApiError(err))
                    }
                  }
                },
                enabled = !submitting,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
              ) {
                Text(if (submitting) "Submitting..." else "Submit Application", fontWeight = FontWeight.Bold)
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun MetricMiniBox(label: String, value: String, modifier: Modifier = Modifier) {
  Surface(
    shape = RoundedCornerShape(12.dp),
    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
    modifier = modifier
  ) {
    Column(modifier = Modifier.padding(10.dp)) {
      Text(label, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
      Text(value, fontWeight = FontWeight.Bold, fontSize = 13.sp)
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CampaignFormScreen(
  campaignId: String? = null,
  container: AppContainer,
  onBack: () -> Unit,
  onSaved: (String) -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()

  var title by remember { mutableStateOf("") }
  var collaborationType by remember { mutableStateOf("brand_collaborator") }
  var targetRole by remember { mutableStateOf("both") }
  var category by remember { mutableStateOf("Consumer Tech") }
  var description by remember { mutableStateOf("") }
  var budgetMin by remember { mutableStateOf("1000") }
  var budgetMax by remember { mutableStateOf("2500") }
  var compensationType by remember { mutableStateOf("fixed") }
  var duration by remember { mutableStateOf("4 weeks") }
  var minFollowers by remember { mutableStateOf("5000") }
  var minEngagementRate by remember { mutableStateOf("2.5") }
  var location by remember { mutableStateOf("Remote") }
  var selectedPlatforms by remember { mutableStateOf(setOf("instagram", "youtube")) }
  var skillsText by remember { mutableStateOf("") }
  var deliverablesText by remember { mutableStateOf("") }
  var imageUrl by remember { mutableStateOf("") }
  var saving by remember { mutableStateOf(false) }

  LaunchedEffect(campaignId) {
    if (!campaignId.isNullOrBlank()) {
      runCatching { container.api.getCampaign(campaignId) }
        .onSuccess { res ->
          res.data?.campaign?.let { c ->
            title = c.title
            collaborationType = c.collaborationType
            targetRole = c.targetRole
            category = c.category
            description = c.description
            budgetMin = (c.budget?.min?.toInt() ?: 0).toString()
            budgetMax = (c.budget?.max?.toInt() ?: 0).toString()
            compensationType = c.budget?.compensationType ?: "fixed"
            duration = c.duration
            minFollowers = c.minFollowers.toString()
            minEngagementRate = c.minEngagementRate.toString()
            location = c.location
            selectedPlatforms = c.requiredPlatforms.toSet()
            skillsText = c.requiredSkills.joinToString(", ")
            deliverablesText = c.deliverables.joinToString(", ")
            imageUrl = c.media.firstOrNull()?.url.orEmpty()
          }
        }
    }
  }

  val imageUploadLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.PickVisualMedia()
  ) { uri ->
    if (uri != null) {
      scope.launch {
        FileUploadHelper.uriToMultipartPart(context, uri, "file")
          .onSuccess { part ->
            runCatching { container.api.uploadFile(part) }
              .onSuccess { res ->
                imageUrl = res.data?.url.orEmpty()
                onShowMessage("Campaign image uploaded!")
              }
              .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
          }
      }
    }
  }

  val locationLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestMultiplePermissions()
  ) { grants ->
    if (grants.values.any { it }) {
      scope.launch {
        LocationHelper.fetchCurrentCityCountry(context).onSuccess { location = it }
      }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text(if (campaignId == null) "Launch Campaign" else "Edit Campaign", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(padding)
        .verticalScroll(rememberScrollState())
        .imePadding()
        .padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      SurfaceCard {
        OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Campaign Title") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(10.dp))

        Text("Partnership Type", style = MaterialTheme.typography.labelSmall)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          FilterChip(selected = collaborationType == "brand_ambassador", onClick = { collaborationType = "brand_ambassador" }, label = { Text("Ambassador") })
          FilterChip(selected = collaborationType == "brand_collaborator", onClick = { collaborationType = "brand_collaborator" }, label = { Text("Collaborator") })
        }

        Text("Target Talent", style = MaterialTheme.typography.labelSmall)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          listOf("both" to "Both", "influencer" to "Influencer", "freelancer" to "Freelancer").forEach { (v, l) ->
            FilterChip(selected = targetRole == v, onClick = { targetRole = v }, label = { Text(l) })
          }
        }

        OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category / Niche") }, singleLine = true, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Campaign Description") }, minLines = 4, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(10.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          OutlinedTextField(value = budgetMin, onValueChange = { budgetMin = it }, label = { Text("Min Budget") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
          OutlinedTextField(value = budgetMax, onValueChange = { budgetMax = it }, label = { Text("Max Budget") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
        }
        Spacer(Modifier.height(8.dp))
        Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
          listOf("fixed" to "Fixed", "monthly" to "Monthly", "product_plus_fee" to "Product+Fee", "commission" to "Commission").forEach { (v, l) ->
            FilterChip(selected = compensationType == v, onClick = { compensationType = v }, label = { Text(l, fontSize = 11.sp) })
          }
        }
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          OutlinedTextField(value = duration, onValueChange = { duration = it }, label = { Text("Duration") }, modifier = Modifier.weight(1f))
          OutlinedTextField(
            value = location,
            onValueChange = { location = it },
            label = { Text("Location") },
            trailingIcon = {
              IconButton(onClick = {
                val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                if (fine) {
                  scope.launch { LocationHelper.fetchCurrentCityCountry(context).onSuccess { location = it } }
                } else {
                  locationLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                }
              }) {
                Icon(Icons.Outlined.MyLocation, contentDescription = "Use GPS")
              }
            },
            modifier = Modifier.weight(1.3f)
          )
        }
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          OutlinedTextField(value = minFollowers, onValueChange = { minFollowers = it }, label = { Text("Min Followers") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
          OutlinedTextField(value = minEngagementRate, onValueChange = { minEngagementRate = it }, label = { Text("Min ER %") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
        }

        Spacer(Modifier.height(10.dp))
        Text("Required Platforms", style = MaterialTheme.typography.labelSmall)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          listOf("instagram", "youtube", "reddit").forEach { plat ->
            val checked = selectedPlatforms.contains(plat)
            FilterChip(
              selected = checked,
              onClick = {
                selectedPlatforms = if (checked) selectedPlatforms - plat else selectedPlatforms + plat
              },
              label = { Text(plat.replaceFirstChar { it.uppercaseChar() }) }
            )
          }
        }

        Spacer(Modifier.height(8.dp))
        OutlinedTextField(value = skillsText, onValueChange = { skillsText = it }, label = { Text("Required Skills (comma separated)") }, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(value = deliverablesText, onValueChange = { deliverablesText = it }, label = { Text("Deliverables (comma separated)") }, modifier = Modifier.fillMaxWidth())
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(
          value = imageUrl,
          onValueChange = { imageUrl = it },
          label = { Text("Campaign Image URL (optional)") },
          trailingIcon = {
            IconButton(onClick = { imageUploadLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }) {
              Icon(Icons.Outlined.AddPhotoAlternate, contentDescription = "Upload Image")
            }
          },
          modifier = Modifier.fillMaxWidth()
        )
        Spacer(Modifier.height(16.dp))

        Button(
          onClick = {
            if (title.isBlank() || description.isBlank() || category.isBlank()) {
              onShowMessage("Title, category, and description are required.")
              return@Button
            }
            saving = true
            val req = CampaignRequest(
              title = title.trim(),
              collaborationType = collaborationType,
              targetRole = targetRole,
              category = category.trim(),
              description = description.trim(),
              requiredPlatforms = selectedPlatforms.toList(),
              requiredSkills = skillsText.split(',').map { it.trim() }.filter { it.isNotEmpty() },
              deliverables = deliverablesText.split(',').map { it.trim() }.filter { it.isNotEmpty() },
              minFollowers = minFollowers.toLongOrNull() ?: 0L,
              minEngagementRate = minEngagementRate.toDoubleOrNull() ?: 0.0,
              budget = CampaignBudget(
                min = budgetMin.toDoubleOrNull() ?: 0.0,
                max = budgetMax.toDoubleOrNull() ?: 0.0,
                currency = "USD",
                compensationType = compensationType
              ),
              duration = duration.trim().ifBlank { "4 weeks" },
              location = location.trim().ifBlank { "Remote" },
              media = if (imageUrl.isNotBlank()) listOf(CampaignMedia("image", imageUrl.trim())) else emptyList()
            )
            scope.launch {
              runCatching {
                if (campaignId == null) container.api.createCampaign(req)
                else container.api.updateCampaign(campaignId, req)
              }.onSuccess { res ->
                saving = false
                onShowMessage(if (campaignId == null) "Campaign published!" else "Campaign updated!")
                res.data?._id?.let(onSaved) ?: onBack()
              }.onFailure { err ->
                saving = false
                onShowMessage(NetworkModule.parseApiError(err))
              }
            }
          },
          enabled = !saving,
          shape = RoundedCornerShape(14.dp),
          modifier = Modifier.fillMaxWidth().height(50.dp)
        ) {
          Text(if (saving) "Saving..." else if (campaignId == null) "Publish Campaign" else "Save Changes", fontWeight = FontWeight.Bold)
        }
      }
    }
  }
}
