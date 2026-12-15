package com.portmanteau.app.ui.screens.profiles

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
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
import com.portmanteau.app.core.platform.FileDownloadHelper
import com.portmanteau.app.core.platform.FileUploadHelper
import com.portmanteau.app.core.platform.LocationHelper
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.theme.*
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrganizationProfileScreen(
  id: String,
  container: AppContainer,
  onBack: () -> Unit,
  onOpenCampaign: (String) -> Unit,
  onOpenChatRoom: (String) -> Unit,
  onOpenEditProfile: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var loading by remember { mutableStateOf(true) }
  var data by remember { mutableStateOf<OrganizationDetailData?>(null) }

  LaunchedEffect(id) {
    loading = true
    runCatching { container.api.getOrganization(id) }
      .onSuccess { res ->
        data = res.data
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
        title = { Text(data?.organization?.name ?: "Organization Profile", fontWeight = FontWeight.Bold) },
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
    } else if (data == null) {
      Box(Modifier.padding(padding).padding(16.dp)) {
        EmptyStateView(Icons.Outlined.Business, "Organization not found", "The brand profile could not be loaded.")
      }
    } else {
      val d = data!!
      val org = d.organization
      val orgUser = org.user
      val isMine = me?._id == orgUser?._id

      LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        item {
          SurfaceCard(contentPadding = 0.dp) {
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .height(140.dp)
                .background(Brush.linearGradient(listOf(Brand600, Brand800)))
            ) {
              val cover = resolveMediaUrl(org.coverImageUrl, serverBase)
              if (cover.isNotBlank()) {
                AsyncImage(model = cover, contentDescription = "Cover", contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
              }
            }
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                UserAvatar(
                  src = resolveMediaUrl(org.logoUrl.ifBlank { orgUser?.avatarUrl }, serverBase),
                  name = org.name,
                  size = 64,
                  verified = org.isVerified
                )
                Column(modifier = Modifier.weight(1f)) {
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(org.name, style = MaterialTheme.typography.titleLarge)
                    StatusBadge(org.verificationStatus)
                  }
                  Text("${org.industry} • ${org.location.ifBlank { "Global" }}", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  Text("${formatNumber(orgUser?.followersCount ?: 0)} followers", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
              }

              if (org.tagline.isNotBlank()) {
                Text(org.tagline, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary, fontSize = 13.sp)
              }
              if (org.description.isNotBlank()) {
                Text(org.description, style = MaterialTheme.typography.bodySmall)
              }
              if (org.website.isNotBlank()) {
                TextButton(onClick = { FileDownloadHelper.openExternalUrl(context, org.website) }, contentPadding = PaddingValues(0.dp)) {
                  Text("${org.website} ↗", fontSize = 12.sp)
                }
              }

              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (isMine) {
                  Button(onClick = onOpenEditProfile, modifier = Modifier.fillMaxWidth()) {
                    Text("Edit Brand Profile")
                  }
                } else {
                  Button(
                    onClick = {
                      val targetUserId = orgUser?._id ?: return@Button
                      scope.launch {
                        runCatching { container.api.toggleFollow(targetUserId) }
                          .onSuccess { res ->
                            val following = res.data?.following == true
                            val count = res.data?.followersCount ?: (orgUser.followersCount)
                            data = d.copy(
                              isFollowing = following,
                              organization = org.copy(user = orgUser.copy(followersCount = count))
                            )
                          }
                          .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                      }
                    },
                    modifier = Modifier.weight(1f)
                  ) {
                    Text(if (d.isFollowing) "Following" else "+ Follow")
                  }
                  OutlinedButton(
                    onClick = {
                      val targetUserId = orgUser?._id ?: return@OutlinedButton
                      scope.launch {
                        runCatching { container.api.createOrGetConversation(CreateConversationRequest(targetUserId)) }
                          .onSuccess { res -> res.data?._id?.let(onOpenChatRoom) }
                          .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                      }
                    },
                    modifier = Modifier.weight(1f)
                  ) {
                    Text("Message")
                  }
                }
              }
            }
          }
        }

        if (org.productsAndServices.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Products & Services", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              org.productsAndServices.forEach { prod ->
                Surface(
                  shape = RoundedCornerShape(12.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                  modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                ) {
                  Column(modifier = Modifier.padding(12.dp)) {
                    Text(prod.name, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    if (prod.category.isNotBlank()) Text(prod.category, fontSize = 11.sp, color = MaterialTheme.colorScheme.primary)
                    if (prod.description.isNotBlank()) Text(prod.description, fontSize = 12.sp)
                  }
                }
              }
            }
          }
        }

        item {
          SurfaceCard {
            Text("Active Campaigns (${d.activeCampaigns.size})", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(8.dp))
            if (d.activeCampaigns.isEmpty()) {
              Text("No open campaigns right now.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            } else {
              d.activeCampaigns.forEach { camp ->
                Surface(
                  shape = RoundedCornerShape(12.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                  onClick = { onOpenCampaign(camp._id) },
                  modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                ) {
                  Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                      Text(camp.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                      Text(
                        "${camp.budget?.currency ?: "USD"} ${formatNumber(camp.budget?.min)}–${formatNumber(camp.budget?.max)}",
                        fontSize = 12.sp,
                        color = Emerald600,
                        fontWeight = FontWeight.SemiBold
                      )
                    }
                    Text("View →", fontSize = 12.sp, color = MaterialTheme.colorScheme.primary)
                  }
                }
              }
            }
          }
        }

        if (d.brandAmbassadors.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Brand Ambassadors", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              d.brandAmbassadors.forEach { amb ->
                Row(
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(10.dp),
                  modifier = Modifier.padding(vertical = 4.dp)
                ) {
                  UserAvatar(src = resolveMediaUrl(amb.creatorUser?.avatarUrl, serverBase), name = amb.creatorUser?.fullName ?: "Creator", size = 34)
                  Column(modifier = Modifier.weight(1f)) {
                    Text(amb.creatorUser?.fullName ?: "Creator", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text(amb.title, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  StatusBadge(amb.status)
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
fun CreatorProfileScreen(
  id: String,
  container: AppContainer,
  onBack: () -> Unit,
  onOpenChatRoom: (String) -> Unit,
  onOpenEditProfile: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var loading by remember { mutableStateOf(true) }
  var data by remember { mutableStateOf<CreatorDetailData?>(null) }

  LaunchedEffect(id) {
    loading = true
    runCatching { container.api.getCreatorProfile(id) }
      .onSuccess { res ->
        data = res.data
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
        title = { Text(data?.profile?.displayName ?: "Creator Profile", fontWeight = FontWeight.Bold) },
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
    } else if (data == null) {
      Box(Modifier.padding(padding).padding(16.dp)) {
        EmptyStateView(Icons.Outlined.PersonOff, "Creator profile not found", "Unable to load profile details.")
      }
    } else {
      val d = data!!
      val prof = d.profile
      val user = prof.user
      val isMine = me?._id == user?._id

      LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        item {
          SurfaceCard(contentPadding = 0.dp) {
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .height(130.dp)
                .background(Brush.linearGradient(listOf(Brand600, Purple700)))
            ) {
              val cover = resolveMediaUrl(user?.coverImageUrl, serverBase)
              if (cover.isNotBlank()) {
                AsyncImage(model = cover, contentDescription = "Cover", contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
              }
            }
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                UserAvatar(
                  src = resolveMediaUrl(user?.avatarUrl, serverBase),
                  name = prof.displayName,
                  size = 64,
                  verified = user?.isVerified == true
                )
                Column(modifier = Modifier.weight(1f)) {
                  Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(prof.displayName, style = MaterialTheme.typography.titleLarge)
                    StatusBadge(prof.creatorType)
                  }
                  Text(prof.headline, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  Text(
                    "${prof.location.ifBlank { "Remote" }} • ${prof.experienceYears} yrs • ★ ${prof.ratingAverage} (${prof.ratingCount})",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold
                  )
                }
              }

              if (prof.bio.isNotBlank()) Text(prof.bio, style = MaterialTheme.typography.bodySmall)

              if (prof.skills.isNotEmpty()) {
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                  prof.skills.forEach { sk -> AssistChip(onClick = {}, label = { Text(sk, fontSize = 11.sp) }) }
                }
              }

              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (isMine) {
                  Button(onClick = onOpenEditProfile, modifier = Modifier.fillMaxWidth()) {
                    Text("Edit My Profile")
                  }
                } else {
                  Button(
                    onClick = {
                      val targetUserId = user?._id ?: return@Button
                      scope.launch {
                        runCatching { container.api.toggleFollow(targetUserId) }
                          .onSuccess { res ->
                            val following = res.data?.following == true
                            data = d.copy(isFollowing = following)
                          }
                          .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                      }
                    },
                    modifier = Modifier.weight(1f)
                  ) {
                    Text(if (d.isFollowing) "Following" else "+ Follow")
                  }
                  OutlinedButton(
                    onClick = {
                      val targetUserId = user?._id ?: return@OutlinedButton
                      scope.launch {
                        runCatching { container.api.createOrGetConversation(CreateConversationRequest(targetUserId)) }
                          .onSuccess { res -> res.data?._id?.let(onOpenChatRoom) }
                          .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                      }
                    },
                    modifier = Modifier.weight(1f)
                  ) {
                    Text("Message")
                  }
                }
              }
            }
          }
        }

        // Social Channels
        if (d.socialAccounts.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Connected Social Channels", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              d.socialAccounts.forEach { sa ->
                Surface(
                  shape = RoundedCornerShape(12.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                  modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                ) {
                  Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                      Text("${sa.platform.replaceFirstChar { it.uppercaseChar() }} (@${sa.handle})", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                      StatusBadge(sa.verificationStatus)
                    }
                    sa.metrics?.followersOrSubscribers?.let { followers ->
                      Text(
                        "${formatNumber(followers)} followers • ${sa.metrics.engagementRate ?: "—"}% ER" +
                          if (sa.dataSource == "demo_sample") " • Demo Sample Data" else "",
                        fontSize = 12.sp,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                      )
                    } ?: Text("Profile linked (${sa.verificationStatus})", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)

                    if (sa.profileUrl.isNotBlank()) {
                      TextButton(onClick = { FileDownloadHelper.openExternalUrl(context, sa.profileUrl) }, contentPadding = PaddingValues(0.dp)) {
                        Text("Open Channel ↗", fontSize = 12.sp)
                      }
                    }
                  }
                }
              }
            }
          }
        }

        // Sample Ad Videos
        if (prof.sampleAdVideos.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Sample Advertisement Videos", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              prof.sampleAdVideos.forEach { vid ->
                Column(modifier = Modifier.padding(vertical = 6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                  Text(vid.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                  if (vid.brandName.isNotBlank() || vid.duration.isNotBlank()) {
                    Text("${vid.brandName} • ${vid.duration}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  val url = resolveMediaUrl(vid.url, serverBase)
                  if (url.isNotBlank()) {
                    VideoPlayerBox(videoUrl = url)
                  }
                }
              }
            }
          }
        }

        // Portfolio Items
        if (prof.portfolioItems.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Portfolio Showcase", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              prof.portfolioItems.forEach { item ->
                Surface(
                  shape = RoundedCornerShape(12.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
                  modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)
                ) {
                  Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (item.mediaUrl.isNotBlank() && item.mediaType == "image") {
                      AsyncImage(
                        model = resolveMediaUrl(item.mediaUrl, serverBase),
                        contentDescription = item.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxWidth().height(160.dp).clip(RoundedCornerShape(10.dp))
                      )
                    }
                    Text(item.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    if (item.brandName.isNotBlank()) Text("Brand: ${item.brandName}", fontSize = 12.sp, color = MaterialTheme.colorScheme.primary)
                    if (item.description.isNotBlank()) Text(item.description, fontSize = 12.sp)
                    if (item.campaignResult.isNotBlank()) Text("Result: ${item.campaignResult}", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = Emerald600)
                  }
                }
              }
            }
          }
        }

        // Structured Resume
        prof.resume?.let { res ->
          item {
            SurfaceCard {
              Text("Digital Resume", style = MaterialTheme.typography.titleMedium)
              if (res.summary.isNotBlank()) {
                Spacer(Modifier.height(6.dp))
                Text(res.summary, style = MaterialTheme.typography.bodySmall)
              }
              if (res.resumeUrl.isNotBlank()) {
                TextButton(onClick = { FileDownloadHelper.openExternalUrl(context, res.resumeUrl) }, contentPadding = PaddingValues(0.dp)) {
                  Text("Open External Resume / Media Kit ↗", fontSize = 12.sp)
                }
              }
              if (res.experience.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Text("EXPERIENCE", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                res.experience.forEach { e ->
                  Text("• ${e.role} @ ${e.company} (${e.duration})", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
              }
              if (res.previousCollaborations.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Text("PAST COLLABORATIONS", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                res.previousCollaborations.forEach { pc ->
                  Text("• ${pc.brandName} — ${pc.campaignTitle} (${pc.year})", fontSize = 12.sp)
                }
              }
              if (res.education.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Text("EDUCATION", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                res.education.forEach { ed ->
                  Text("• ${ed.degree} — ${ed.institution} (${ed.year})", fontSize = 12.sp)
                }
              }
            }
          }
        }

        // Partner Reviews
        if (d.reviews.isNotEmpty()) {
          item {
            SurfaceCard {
              Text("Partner Reviews (${d.reviews.size})", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              d.reviews.forEach { rev ->
                Column(modifier = Modifier.padding(vertical = 4.dp)) {
                  Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(rev.reviewer?.fullName ?: "Partner", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text("★ ${rev.rating}", color = Amber600, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                  }
                  if (rev.comment.isNotBlank()) Text(rev.comment, fontSize = 12.sp)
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
fun MyProfileScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val isOrg = me?.role == "organization"

  var loading by remember { mutableStateOf(true) }
  var saving by remember { mutableStateOf(false) }

  // Org state
  var orgName by remember { mutableStateOf("") }
  var orgTagline by remember { mutableStateOf("") }
  var orgIndustry by remember { mutableStateOf("") }
  var orgCategory by remember { mutableStateOf("") }
  var orgWebsite by remember { mutableStateOf("") }
  var orgLocation by remember { mutableStateOf("") }
  var orgLogoUrl by remember { mutableStateOf("") }
  var orgCoverUrl by remember { mutableStateOf("") }
  var orgEmail by remember { mutableStateOf("") }
  var orgDesc by remember { mutableStateOf("") }
  var orgProducts by remember { mutableStateOf<List<ProductService>>(emptyList()) }
  var prodName by remember { mutableStateOf("") }
  var prodCategory by remember { mutableStateOf("") }
  var prodDesc by remember { mutableStateOf("") }

  // Creator state
  var displayName by remember { mutableStateOf("") }
  var headline by remember { mutableStateOf("") }
  var location by remember { mutableStateOf("") }
  var expYears by remember { mutableStateOf("0") }
  var minBudget by remember { mutableStateOf("0") }
  var skillsText by remember { mutableStateOf("") }
  var categoriesText by remember { mutableStateOf("") }
  var bio by remember { mutableStateOf("") }
  var resumeSummary by remember { mutableStateOf("") }
  var resumeUrl by remember { mutableStateOf("") }
  var profileCompletion by remember { mutableStateOf(20) }
  var existingResume by remember { mutableStateOf(Resume()) }

  // Social / Portfolio / Sample Video state
  var socialAccounts by remember { mutableStateOf<List<SocialAccount>>(emptyList()) }
  var socialPlatform by remember { mutableStateOf("youtube") }
  var socialHandle by remember { mutableStateOf("") }

  var portfolioItems by remember { mutableStateOf<List<PortfolioItem>>(emptyList()) }
  var portTitle by remember { mutableStateOf("") }
  var portBrand by remember { mutableStateOf("") }
  var portMediaUrl by remember { mutableStateOf("") }
  var portResult by remember { mutableStateOf("") }

  var sampleVideos by remember { mutableStateOf<List<SampleAdVideo>>(emptyList()) }
  var vidTitle by remember { mutableStateOf("") }
  var vidBrand by remember { mutableStateOf("") }
  var vidUrl by remember { mutableStateOf("") }
  var vidDuration by remember { mutableStateOf("") }

  val uploadPortfolioImg = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
    if (uri != null) {
      scope.launch {
        FileUploadHelper.uriToMultipartPart(context, uri, "file").onSuccess { part ->
          runCatching { container.api.uploadFile(part) }
            .onSuccess { res -> portMediaUrl = res.data?.url.orEmpty(); onShowMessage("Portfolio image uploaded!") }
            .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
        }
      }
    }
  }

  val uploadSampleVid = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
    if (uri != null) {
      scope.launch {
        FileUploadHelper.uriToMultipartPart(context, uri, "file").onSuccess { part ->
          runCatching { container.api.uploadFile(part) }
            .onSuccess { res -> vidUrl = res.data?.url.orEmpty(); onShowMessage("Sample video uploaded!") }
            .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
        }
      }
    }
  }

  val uploadAvatarLauncher = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
    if (uri != null) {
      scope.launch {
        FileUploadHelper.uriToMultipartPart(context, uri, "file").onSuccess { part ->
          runCatching { container.api.uploadFile(part) }
            .onSuccess { res ->
              val uploadedUrl = res.data?.url.orEmpty()
              if (isOrg) orgLogoUrl = uploadedUrl
              container.authRepository.updateSettings(UpdateSettingsRequest(avatarUrl = uploadedUrl))
              onShowMessage("Avatar updated!")
            }
            .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
        }
      }
    }
  }

  val locationLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { grants ->
    if (grants.values.any { it }) {
      scope.launch {
        LocationHelper.fetchCurrentCityCountry(context).onSuccess { loc ->
          if (isOrg) orgLocation = loc else location = loc
        }
      }
    }
  }

  LaunchedEffect(me?._id) {
    val user = me ?: return@LaunchedEffect
    if (user.role == "admin") {
      loading = false
      return@LaunchedEffect
    }
    loading = true
    if (user.role == "organization") {
      runCatching { container.api.getOrganization(user._id) }
        .onSuccess { res ->
          res.data?.organization?.let { o ->
            orgName = o.name; orgTagline = o.tagline; orgIndustry = o.industry
            orgCategory = o.businessCategory; orgWebsite = o.website; orgLocation = o.location
            orgLogoUrl = o.logoUrl; orgCoverUrl = o.coverImageUrl; orgEmail = o.contactEmail
            orgDesc = o.description; orgProducts = o.productsAndServices
          }
          loading = false
        }
        .onFailure { loading = false; onShowMessage(NetworkModule.parseApiError(it)) }
    } else {
      runCatching { container.api.getCreatorProfile(user._id) }
        .onSuccess { res ->
          res.data?.let { d ->
            val p = d.profile
            displayName = p.displayName; headline = p.headline; location = p.location
            expYears = p.experienceYears.toString(); minBudget = p.expectedBudgetMin.toInt().toString()
            skillsText = p.skills.joinToString(", "); categoriesText = p.categories.joinToString(", ")
            bio = p.bio; profileCompletion = p.profileCompletion
            existingResume = p.resume ?: Resume()
            resumeSummary = existingResume.summary; resumeUrl = existingResume.resumeUrl
            socialAccounts = d.socialAccounts
            portfolioItems = p.portfolioItems
            sampleVideos = p.sampleAdVideos
          }
          loading = false
        }
        .onFailure { loading = false; onShowMessage(NetworkModule.parseApiError(it)) }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("My Profile", fontWeight = FontWeight.Bold) },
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
    } else if (me?.role == "admin") {
      Box(Modifier.padding(padding).padding(16.dp)) {
        EmptyStateView(Icons.Outlined.AdminPanelSettings, "Administrator Account", "Use Admin Console or Settings to manage platform preferences.")
      }
    } else {
      LazyColumn(
        modifier = Modifier.fillMaxSize().padding(padding),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        item {
          SurfaceCard {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
              UserAvatar(
                src = resolveMediaUrl(me?.avatarUrl, container.sessionManager.socketBaseUrl),
                name = me?.fullName ?: "User",
                size = 54,
                verified = me?.isVerified == true
              )
              Column(modifier = Modifier.weight(1f)) {
                Text(me?.fullName.orEmpty(), fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Text(me?.email.orEmpty(), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
              }
              OutlinedButton(onClick = {
                uploadAvatarLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
              }) {
                Text("Upload Photo", fontSize = 12.sp)
              }
            }
          }
        }

        if (isOrg) {
          item {
            SurfaceCard {
              Text("Organization Details", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(10.dp))
              OutlinedTextField(value = orgName, onValueChange = { orgName = it }, label = { Text("Organization Name") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgTagline, onValueChange = { orgTagline = it }, label = { Text("Tagline") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = orgIndustry, onValueChange = { orgIndustry = it }, label = { Text("Industry") }, modifier = Modifier.weight(1f))
                OutlinedTextField(value = orgCategory, onValueChange = { orgCategory = it }, label = { Text("Category") }, modifier = Modifier.weight(1f))
              }
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgWebsite, onValueChange = { orgWebsite = it }, label = { Text("Website") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(
                value = orgLocation,
                onValueChange = { orgLocation = it },
                label = { Text("Location") },
                trailingIcon = {
                  IconButton(onClick = {
                    val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    if (fine) {
                      scope.launch { LocationHelper.fetchCurrentCityCountry(context).onSuccess { orgLocation = it } }
                    } else {
                      locationLauncher.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                    }
                  }) { Icon(Icons.Outlined.MyLocation, contentDescription = "GPS") }
                },
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgEmail, onValueChange = { orgEmail = it }, label = { Text("Contact Email") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgLogoUrl, onValueChange = { orgLogoUrl = it }, label = { Text("Logo URL") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgCoverUrl, onValueChange = { orgCoverUrl = it }, label = { Text("Cover Image URL") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = orgDesc, onValueChange = { orgDesc = it }, label = { Text("Company Description") }, minLines = 3, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(12.dp))
              Button(
                onClick = {
                  saving = true
                  scope.launch {
                    runCatching {
                      container.api.updateMyOrganization(
                        UpdateOrganizationRequest(
                          name = orgName.trim(),
                          tagline = orgTagline.trim(),
                          description = orgDesc.trim(),
                          industry = orgIndustry.trim(),
                          businessCategory = orgCategory.trim(),
                          website = orgWebsite.trim(),
                          contactEmail = orgEmail.trim(),
                          location = orgLocation.trim(),
                          logoUrl = orgLogoUrl.trim(),
                          coverImageUrl = orgCoverUrl.trim()
                        )
                      )
                    }.onSuccess {
                      container.authRepository.refreshMe()
                      saving = false
                      onShowMessage("Organization profile saved!")
                    }.onFailure {
                      saving = false
                      onShowMessage(NetworkModule.parseApiError(it))
                    }
                  }
                },
                enabled = !saving,
                modifier = Modifier.fillMaxWidth()
              ) {
                Text(if (saving) "Saving..." else "Save Organization Profile")
              }
            }
          }

          item {
            SurfaceCard {
              Text("Products & Services", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = prodName, onValueChange = { prodName = it }, label = { Text("Product Name") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = prodCategory, onValueChange = { prodCategory = it }, label = { Text("Category") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = prodDesc, onValueChange = { prodDesc = it }, label = { Text("Description") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              Button(
                onClick = {
                  if (prodName.isBlank()) return@Button
                  scope.launch {
                    runCatching { container.api.addProduct(ProductServiceRequest(prodName.trim(), prodCategory.trim(), description = prodDesc.trim())) }
                      .onSuccess { res ->
                        orgProducts = res.data.orEmpty()
                        prodName = ""; prodCategory = ""; prodDesc = ""
                        onShowMessage("Product added!")
                      }
                      .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                  }
                },
                modifier = Modifier.fillMaxWidth()
              ) { Text("Add Product") }

              orgProducts.forEach { p ->
                Row(
                  modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(p.name, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text("${p.category} • ${p.description}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  TextButton(onClick = {
                    scope.launch {
                      runCatching { container.api.removeProduct(p._id) }
                        .onSuccess { res -> orgProducts = res.data.orEmpty() }
                    }
                  }) { Text("Remove", color = Rose600, fontSize = 12.sp) }
                }
              }
            }
          }
        } else {
          // Creator / Freelancer Editor
          item {
            SurfaceCard {
              Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Personal & Resume Info", style = MaterialTheme.typography.titleMedium)
                Text("$profileCompletion% Complete", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
              }
              Spacer(Modifier.height(10.dp))
              OutlinedTextField(value = displayName, onValueChange = { displayName = it }, label = { Text("Display Name") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = headline, onValueChange = { headline = it }, label = { Text("Professional Headline") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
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
                  }) { Icon(Icons.Outlined.MyLocation, contentDescription = "GPS") }
                },
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(8.dp))
              Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = expYears, onValueChange = { expYears = it }, label = { Text("Years Exp") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                OutlinedTextField(value = minBudget, onValueChange = { minBudget = it }, label = { Text("Min Budget ($)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
              }
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = skillsText, onValueChange = { skillsText = it }, label = { Text("Skills (comma separated)") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = categoriesText, onValueChange = { categoriesText = it }, label = { Text("Categories (comma separated)") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = resumeUrl, onValueChange = { resumeUrl = it }, label = { Text("Resume / Media Kit URL") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = bio, onValueChange = { bio = it }, label = { Text("Biography") }, minLines = 2, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = resumeSummary, onValueChange = { resumeSummary = it }, label = { Text("Resume Summary") }, minLines = 2, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(12.dp))
              Button(
                onClick = {
                  saving = true
                  scope.launch {
                    val req = UpdateCreatorRequest(
                      displayName = displayName.trim(),
                      headline = headline.trim(),
                      bio = bio.trim(),
                      location = location.trim(),
                      skills = skillsText.split(',').map { it.trim() }.filter { it.isNotEmpty() },
                      categories = categoriesText.split(',').map { it.trim() }.filter { it.isNotEmpty() },
                      experienceYears = expYears.toIntOrNull() ?: 0,
                      expectedBudgetMin = minBudget.toDoubleOrNull() ?: 0.0,
                      resume = existingResume.copy(summary = resumeSummary.trim(), resumeUrl = resumeUrl.trim())
                    )
                    runCatching { container.api.updateMyCreatorProfile(req) }
                      .onSuccess { res ->
                        res.data?.let { profileCompletion = it.profileCompletion }
                        container.authRepository.refreshMe()
                        saving = false
                        onShowMessage("Profile & resume saved!")
                      }
                      .onFailure {
                        saving = false
                        onShowMessage(NetworkModule.parseApiError(it))
                      }
                  }
                },
                enabled = !saving,
                modifier = Modifier.fillMaxWidth()
              ) { Text(if (saving) "Saving..." else "Save Profile & Resume") }
            }
          }

          // Social Integrations
          item {
            SurfaceCard {
              Text("Social Media Integrations", style = MaterialTheme.typography.titleMedium)
              Text(
                "Verified metrics are fetched only via official APIs; unconfigured channels save your link without fabricating stats.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
              )
              Spacer(Modifier.height(8.dp))
              Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("youtube", "instagram", "reddit").forEach { p ->
                  FilterChip(selected = socialPlatform == p, onClick = { socialPlatform = p }, label = { Text(p.replaceFirstChar { it.uppercaseChar() }, fontSize = 11.sp) })
                }
              }
              Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(value = socialHandle, onValueChange = { socialHandle = it }, label = { Text("Handle (without @)") }, singleLine = true, modifier = Modifier.weight(1f))
                Button(onClick = {
                  if (socialHandle.isBlank()) return@Button
                  scope.launch {
                    runCatching { container.api.connectSocialAccount(ConnectSocialRequest(socialPlatform, socialHandle.trim())) }
                      .onSuccess { res ->
                        socialHandle = ""
                        onShowMessage(res.message ?: "Social account connected!")
                        runCatching { container.api.getMySocialAccounts() }.onSuccess { listRes -> socialAccounts = listRes.data.orEmpty() }
                      }
                      .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                  }
                }) { Text("Sync") }
              }
              socialAccounts.forEach { sa ->
                Row(modifier = Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column {
                    Text("${sa.platform.replaceFirstChar { it.uppercaseChar() }} • @${sa.handle}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    StatusBadge(sa.verificationStatus)
                  }
                  TextButton(onClick = {
                    scope.launch {
                      runCatching { container.api.removeSocialAccount(sa.platform) }
                        .onSuccess { socialAccounts = socialAccounts.filterNot { it.platform == sa.platform } }
                    }
                  }) { Text("Disconnect", color = Rose600, fontSize = 12.sp) }
                }
              }
            }
          }

          // Portfolio Showcase Manager
          item {
            SurfaceCard {
              Text("Portfolio Showcase", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = portTitle, onValueChange = { portTitle = it }, label = { Text("Project Title") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = portBrand, onValueChange = { portBrand = it }, label = { Text("Brand Name") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(
                value = portMediaUrl,
                onValueChange = { portMediaUrl = it },
                label = { Text("Image URL") },
                trailingIcon = {
                  IconButton(onClick = { uploadPortfolioImg.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }) {
                    Icon(Icons.Outlined.AddPhotoAlternate, contentDescription = "Upload")
                  }
                },
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = portResult, onValueChange = { portResult = it }, label = { Text("Outcome / Result (optional)") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              Button(
                onClick = {
                  if (portTitle.isBlank()) return@Button
                  scope.launch {
                    runCatching { container.api.addPortfolioItem(PortfolioItemRequest(portTitle.trim(), portBrand.trim(), portMediaUrl.trim(), campaignResult = portResult.trim())) }
                      .onSuccess { res ->
                        portfolioItems = res.data.orEmpty()
                        portTitle = ""; portBrand = ""; portMediaUrl = ""; portResult = ""
                        onShowMessage("Portfolio item added!")
                      }
                      .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                  }
                },
                modifier = Modifier.fillMaxWidth()
              ) { Text("Add to Portfolio") }

              portfolioItems.forEach { item ->
                Row(modifier = Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(item.title, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text(item.brandName, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  TextButton(onClick = {
                    scope.launch {
                      runCatching { container.api.deletePortfolioItem(item._id) }
                        .onSuccess { res -> portfolioItems = res.data.orEmpty() }
                    }
                  }) { Text("Delete", color = Rose600, fontSize = 12.sp) }
                }
              }
            }
          }

          // Sample Ad Videos Manager
          item {
            SurfaceCard {
              Text("Sample Advertisement Videos", style = MaterialTheme.typography.titleMedium)
              Spacer(Modifier.height(8.dp))
              OutlinedTextField(value = vidTitle, onValueChange = { vidTitle = it }, label = { Text("Video Title") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = vidBrand, onValueChange = { vidBrand = it }, label = { Text("Brand / Product") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(
                value = vidUrl,
                onValueChange = { vidUrl = it },
                label = { Text("Video URL (or pick video)") },
                trailingIcon = {
                  IconButton(onClick = { uploadSampleVid.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)) }) {
                    Icon(Icons.Outlined.VideoLibrary, contentDescription = "Upload Video")
                  }
                },
                modifier = Modifier.fillMaxWidth()
              )
              Spacer(Modifier.height(6.dp))
              OutlinedTextField(value = vidDuration, onValueChange = { vidDuration = it }, label = { Text("Duration (e.g. 0:45)") }, modifier = Modifier.fillMaxWidth())
              Spacer(Modifier.height(8.dp))
              Button(
                onClick = {
                  if (vidTitle.isBlank() || vidUrl.isBlank()) return@Button
                  scope.launch {
                    runCatching { container.api.addSampleVideo(SampleVideoRequest(vidTitle.trim(), vidBrand.trim(), vidUrl.trim(), vidDuration.trim())) }
                      .onSuccess { res ->
                        sampleVideos = res.data.orEmpty()
                        vidTitle = ""; vidBrand = ""; vidUrl = ""; vidDuration = ""
                        onShowMessage("Sample video added!")
                      }
                      .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                  }
                },
                modifier = Modifier.fillMaxWidth()
              ) { Text("Add Sample Video") }

              sampleVideos.forEach { vid ->
                Row(modifier = Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Text(vid.title, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Text("${vid.brandName} • ${vid.duration}", fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  }
                  TextButton(onClick = {
                    scope.launch {
                      runCatching { container.api.deleteSampleVideo(vid._id) }
                        .onSuccess { res -> sampleVideos = res.data.orEmpty() }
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
