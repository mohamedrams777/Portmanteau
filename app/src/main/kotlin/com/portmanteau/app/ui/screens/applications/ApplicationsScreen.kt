package com.portmanteau.app.ui.screens.applications

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.portmanteau.app.core.AppContainer
import com.portmanteau.app.core.model.*
import com.portmanteau.app.core.network.NetworkModule
import com.portmanteau.app.core.platform.FileDownloadHelper
import com.portmanteau.app.ui.components.*
import com.portmanteau.app.ui.theme.Rose600
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ApplicationsScreen(
  container: AppContainer,
  onBack: () -> Unit,
  onOpenCreator: (String) -> Unit,
  onOpenChatRoom: (String) -> Unit,
  onBrowseCampaigns: () -> Unit,
  onShowMessage: (String) -> Unit
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val me by container.authRepository.currentUser.collectAsState()
  val serverBase = container.sessionManager.socketBaseUrl

  var activeView by remember { mutableStateOf("applications") }
  var loading by remember { mutableStateOf(true) }
  var applications by remember { mutableStateOf<List<Application>>(emptyList()) }
  var collaborations by remember { mutableStateOf<List<Collaboration>>(emptyList()) }

  // Deliverable Proof dialog
  var submitDeliverableTarget by remember { mutableStateOf<Pair<String, Deliverable>?>(null) }
  var proofUrlInput by remember { mutableStateOf("") }

  // Partner Review dialog
  var reviewCollabTarget by remember { mutableStateOf<Collaboration?>(null) }
  var reviewRating by remember { mutableStateOf(5) }
  var reviewComment by remember { mutableStateOf("") }

  fun loadAll() {
    loading = true
    scope.launch {
      val appsCall = runCatching {
        if (me?.role == "organization") container.api.getOrganizationApplications()
        else container.api.getMyApplications()
      }
      val collabsCall = runCatching { container.api.getMyCollaborations() }

      appsCall.onSuccess { res -> applications = res.data.orEmpty() }
        .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
      collabsCall.onSuccess { res -> collaborations = res.data.orEmpty() }
        .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
      loading = false
    }
  }

  LaunchedEffect(Unit) {
    loadAll()
  }

  fun setStatus(appId: String, status: String) {
    scope.launch {
      runCatching { container.api.updateApplicationStatus(appId, UpdateApplicationStatusRequest(status)) }
        .onSuccess { res ->
          onShowMessage(res.message ?: "Application updated to $status.")
          loadAll()
        }
        .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
    }
  }

  Scaffold(
    topBar = {
      TopAppBar(
        title = { Text("Applications & Collaborations", fontWeight = FontWeight.Bold) },
        navigationIcon = {
          IconButton(onClick = onBack) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
          }
        }
      )
    }
  ) { padding ->
    Column(modifier = Modifier.fillMaxSize().padding(padding)) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .padding(horizontal = 16.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        FilterChip(
          selected = activeView == "applications",
          onClick = { activeView = "applications" },
          label = { Text("Applications (${applications.size})") },
          modifier = Modifier.weight(1f)
        )
        FilterChip(
          selected = activeView == "collaborations",
          onClick = { activeView = "collaborations" },
          label = { Text("Collaborations (${collaborations.size})") },
          modifier = Modifier.weight(1f)
        )
      }

      if (loading) {
        Box(Modifier.padding(16.dp)) { LoadingSkeletonList(3) }
      } else if (activeView == "applications") {
        if (applications.isEmpty()) {
          Box(Modifier.padding(16.dp)) {
            EmptyStateView(
              icon = Icons.Outlined.Assignment,
              title = "No applications yet",
              description = "Explore open campaigns or invite creators to start collaborating.",
              actionLabel = "Browse Campaigns",
              onAction = onBrowseCampaigns
            )
          }
        } else {
          LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
          ) {
            items(applications, key = { it._id }) { app ->
              val isOrg = me?.role == "organization"
              SurfaceCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                  UserAvatar(
                    src = resolveMediaUrl(if (isOrg) app.applicant?.avatarUrl else app.organization?.logoUrl, serverBase),
                    name = if (isOrg) app.applicant?.fullName ?: "Creator" else app.organization?.name ?: "Brand",
                    size = 44
                  )
                  Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                      Text(
                        text = if (isOrg) app.applicant?.fullName ?: "Creator" else app.campaign?.title ?: "Campaign",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp
                      )
                      StatusBadge(app.status)
                    }
                    Text(
                      text = "${if (isOrg) app.campaign?.title ?: "" else app.organization?.name ?: ""} • ${app.type.replaceFirstChar { it.uppercaseChar() }} • ${app.expectedCompensation?.currency ?: "USD"} ${formatNumber(app.expectedCompensation?.amount)}",
                      fontSize = 12.sp,
                      color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                  }
                }

                Spacer(Modifier.height(10.dp))
                Surface(
                  shape = RoundedCornerShape(10.dp),
                  color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Text(app.coverMessage, fontSize = 13.sp, modifier = Modifier.padding(10.dp))
                }

                if (app.sampleVideoUrl.isNotBlank() || app.resumeUrl.isNotBlank()) {
                  Spacer(Modifier.height(8.dp))
                  Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (app.sampleVideoUrl.isNotBlank()) {
                      TextButton(onClick = { FileDownloadHelper.openExternalUrl(context, app.sampleVideoUrl) }) {
                        Text("Watch Sample Video ↗", fontSize = 12.sp)
                      }
                    }
                    if (app.resumeUrl.isNotBlank()) {
                      TextButton(onClick = { FileDownloadHelper.openExternalUrl(context, app.resumeUrl) }) {
                        Text("Open Resume ↗", fontSize = 12.sp)
                      }
                    }
                  }
                }

                Spacer(Modifier.height(8.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                  if (isOrg) {
                    app.applicant?._id?.let { applicantId ->
                      OutlinedButton(onClick = { onOpenCreator(applicantId) }) {
                        Text("Profile", fontSize = 11.sp)
                      }
                    }
                    if (app.status in listOf("Pending", "Under Review", "Shortlisted")) {
                      if (app.status == "Pending") {
                        FilledTonalButton(onClick = { setStatus(app._id, "Under Review") }) {
                          Text("Review", fontSize = 11.sp)
                        }
                      }
                      if (app.status != "Shortlisted") {
                        FilledTonalButton(onClick = { setStatus(app._id, "Shortlisted") }) {
                          Text("Shortlist", fontSize = 11.sp)
                        }
                      }
                      Button(onClick = { setStatus(app._id, "Accepted") }) {
                        Text("Accept", fontSize = 11.sp)
                      }
                      TextButton(onClick = { setStatus(app._id, "Rejected") }) {
                        Text("Reject", fontSize = 11.sp, color = Rose600)
                      }
                    }
                  } else {
                    if (app.type == "invitation" && app.status == "Pending") {
                      Button(onClick = { setStatus(app._id, "Accepted") }, modifier = Modifier.weight(1f)) {
                        Text("Accept Invitation", fontSize = 12.sp)
                      }
                      OutlinedButton(onClick = { setStatus(app._id, "Rejected") }, modifier = Modifier.weight(1f)) {
                        Text("Decline", fontSize = 12.sp)
                      }
                    } else if (app.status == "Pending" || app.status == "Under Review") {
                      OutlinedButton(onClick = { setStatus(app._id, "Withdrawn") }) {
                        Text("Withdraw", fontSize = 12.sp)
                      }
                    }
                  }
                }
              }
            }
          }
        }
      } else {
        if (collaborations.isEmpty()) {
          Box(Modifier.padding(16.dp)) {
            EmptyStateView(
              icon = Icons.Outlined.Handshake,
              title = "No collaborations yet",
              description = "Once an application or invitation is accepted, your collaboration workspace appears here."
            )
          }
        } else {
          LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
          ) {
            items(collaborations, key = { it._id }) { col ->
              SurfaceCard {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                  Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                      Text(col.title, style = MaterialTheme.typography.titleMedium)
                      StatusBadge(col.status)
                    }
                    Text(
                      text = "${col.organization?.name ?: ""} ↔ ${col.creatorUser?.fullName ?: ""} • ${col.agreedCompensation?.currency ?: "USD"} ${formatNumber(col.agreedCompensation?.amount)}",
                      fontSize = 12.sp,
                      color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                  }
                }

                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                  if (!col.conversation.isNullOrBlank()) {
                    Button(onClick = { onOpenChatRoom(col.conversation) }, modifier = Modifier.weight(1f)) {
                      Text("Collaboration Chat", fontSize = 12.sp)
                    }
                  }
                  if (me?.role == "organization" && col.status == "active") {
                    FilledTonalButton(onClick = {
                      scope.launch {
                        runCatching { container.api.completeCollaboration(col._id) }
                          .onSuccess {
                            onShowMessage("Collaboration marked completed!")
                            loadAll()
                          }
                          .onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                      }
                    }) {
                      Text("Complete", fontSize = 12.sp)
                    }
                  }
                  if (col.status == "completed") {
                    OutlinedButton(onClick = { reviewCollabTarget = col }) {
                      Text("Leave Review", fontSize = 12.sp)
                    }
                  }
                }

                if (col.deliverables.isNotEmpty()) {
                  Spacer(Modifier.height(12.dp))
                  Text("DELIVERABLES CHECKLIST", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                  Spacer(Modifier.height(6.dp))
                  col.deliverables.forEach { deliv ->
                    Surface(
                      shape = RoundedCornerShape(10.dp),
                      color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                      modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 3.dp)
                    ) {
                      Row(
                        modifier = Modifier.padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                      ) {
                        Column(modifier = Modifier.weight(1f)) {
                          Text(deliv.title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                          if (deliv.proofUrl.isNotBlank()) {
                            TextButton(
                              onClick = { FileDownloadHelper.openExternalUrl(context, deliv.proofUrl) },
                              contentPadding = PaddingValues(0.dp)
                            ) {
                              Text("View Proof ↗", fontSize = 11.sp)
                            }
                          }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                          StatusBadge(deliv.status)
                          if (me?.role != "organization" && deliv.status == "pending") {
                            Button(
                              onClick = {
                                proofUrlInput = deliv.proofUrl
                                submitDeliverableTarget = col._id to deliv
                              },
                              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                            ) {
                              Text("Submit", fontSize = 11.sp)
                            }
                          }
                          if (me?.role == "organization" && deliv.status == "submitted") {
                            Button(
                              onClick = {
                                scope.launch {
                                  runCatching {
                                    container.api.updateDeliverable(col._id, UpdateDeliverableRequest(deliv._id, "approved"))
                                  }.onSuccess {
                                    onShowMessage("Deliverable approved!")
                                    loadAll()
                                  }.onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
                                }
                              },
                              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                            ) {
                              Text("Approve", fontSize = 11.sp)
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
        }
      }
    }
  }

  submitDeliverableTarget?.let { (collabId, deliv) ->
    AlertDialog(
      onDismissRequest = { submitDeliverableTarget = null },
      title = { Text("Submit Deliverable", fontWeight = FontWeight.Bold) },
      text = {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
          Text(deliv.title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
          OutlinedTextField(
            value = proofUrlInput,
            onValueChange = { proofUrlInput = it },
            label = { Text("Proof / Deliverable URL (optional)") },
            placeholder = { Text("https://...") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
          )
        }
      },
      confirmButton = {
        Button(onClick = {
          submitDeliverableTarget = null
          scope.launch {
            runCatching {
              container.api.updateDeliverable(
                collabId,
                UpdateDeliverableRequest(deliv._id, "submitted", proofUrlInput.trim().takeIf { it.isNotEmpty() })
              )
            }.onSuccess {
              onShowMessage("Deliverable marked submitted!")
              loadAll()
            }.onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
          }
        }) { Text("Submit Work") }
      },
      dismissButton = {
        TextButton(onClick = { submitDeliverableTarget = null }) { Text("Cancel") }
      }
    )
  }

  reviewCollabTarget?.let { col ->
    AlertDialog(
      onDismissRequest = { reviewCollabTarget = null },
      title = { Text("Review Partner", fontWeight = FontWeight.Bold) },
      text = {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          Text("Rating: $reviewRating / 5", fontWeight = FontWeight.SemiBold)
          Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            (1..5).forEach { star ->
              FilterChip(
                selected = reviewRating == star,
                onClick = { reviewRating = star },
                label = { Text("$star★") }
              )
            }
          }
          OutlinedTextField(
            value = reviewComment,
            onValueChange = { reviewComment = it },
            label = { Text("Comment") },
            minLines = 3,
            modifier = Modifier.fillMaxWidth()
          )
        }
      },
      confirmButton = {
        Button(onClick = {
          val targetId = col._id
          reviewCollabTarget = null
          scope.launch {
            runCatching {
              container.api.submitReview(targetId, SubmitReviewRequest(reviewRating, reviewComment.trim()))
            }.onSuccess {
              reviewComment = ""
              onShowMessage("Review submitted!")
            }.onFailure { onShowMessage(NetworkModule.parseApiError(it)) }
          }
        }) { Text("Submit Review") }
      },
      dismissButton = {
        TextButton(onClick = { reviewCollabTarget = null }) { Text("Cancel") }
      }
    )
  }
}
