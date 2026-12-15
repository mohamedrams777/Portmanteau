package com.portmanteau.app.core.model

import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(
  val email: String,
  val password: String
)

@Serializable
data class RegisterRequest(
  val email: String,
  val password: String,
  val fullName: String,
  val role: String,
  val organizationName: String? = null,
  val industry: String? = null,
  val headline: String? = null,
  val location: String? = null
)

@Serializable
data class ForgotPasswordRequest(val email: String)

@Serializable
data class ResetPasswordRequest(val token: String, val password: String)

@Serializable
data class VerifyEmailRequest(val token: String)

@Serializable
data class UpdateSettingsRequest(
  val fullName: String? = null,
  val avatarUrl: String? = null,
  val coverImageUrl: String? = null,
  val privacySettings: PrivacySettings? = null,
  val themePreference: String? = null
)

@Serializable
data class CommentRequest(val content: String)

@Serializable
data class CreateConversationRequest(
  val participantId: String,
  val title: String? = null,
  val roomType: String? = null
)

@Serializable
data class ApplyCampaignRequest(
  val campaignId: String,
  val coverMessage: String,
  val expectedCompensation: ExpectedCompensation,
  val sampleVideoUrl: String = "",
  val resumeUrl: String = "",
  val portfolioLinks: List<String> = emptyList()
)

@Serializable
data class InviteCreatorRequest(
  val campaignId: String,
  val creatorUserId: String,
  val coverMessage: String
)

@Serializable
data class UpdateApplicationStatusRequest(
  val status: String,
  val note: String? = null,
  val organizationNotes: String? = null
)

@Serializable
data class UpdateDeliverableRequest(
  val deliverableId: String,
  val status: String,
  val proofUrl: String? = null
)

@Serializable
data class SubmitReviewRequest(
  val rating: Int,
  val comment: String
)

@Serializable
data class ConnectSocialRequest(
  val platform: String,
  val handle: String,
  val profileUrl: String? = null
)

@Serializable
data class CreateReportRequest(
  val targetType: String,
  val targetId: String,
  val reason: String,
  val details: String = ""
)

@Serializable
data class UpdateUserStatusRequest(val status: String)

@Serializable
data class VerifyOrgRequest(val verificationStatus: String)

@Serializable
data class ResolveReportRequest(val status: String, val adminNote: String)

@Serializable
data class ModeratePostRequest(val moderationStatus: String)

@Serializable
data class CreateCategoryRequest(
  val name: String,
  val type: String,
  val description: String = ""
)

@Serializable
data class CampaignRequest(
  val title: String,
  val collaborationType: String,
  val targetRole: String,
  val category: String,
  val description: String,
  val requiredPlatforms: List<String>,
  val requiredSkills: List<String>,
  val deliverables: List<String>,
  val requirements: String = "",
  val minFollowers: Long = 0,
  val minEngagementRate: Double = 0.0,
  val budget: CampaignBudget,
  val duration: String = "4 weeks",
  val location: String = "Remote",
  val media: List<CampaignMedia> = emptyList(),
  val status: String = "open",
  val announceInFeed: Boolean = true
)

@Serializable
data class UpdateOrganizationRequest(
  val name: String,
  val tagline: String = "",
  val description: String = "",
  val industry: String = "",
  val businessCategory: String = "",
  val website: String = "",
  val contactEmail: String = "",
  val contactPhone: String = "",
  val location: String = "",
  val logoUrl: String = "",
  val coverImageUrl: String = ""
)

@Serializable
data class ProductServiceRequest(
  val name: String,
  val category: String = "",
  val imageUrl: String = "",
  val description: String = "",
  val url: String = ""
)

@Serializable
data class UpdateCreatorRequest(
  val displayName: String,
  val headline: String = "",
  val bio: String = "",
  val location: String = "",
  val skills: List<String> = emptyList(),
  val categories: List<String> = emptyList(),
  val experienceYears: Int = 0,
  val expectedBudgetMin: Double = 0.0,
  val expectedBudgetMax: Double = 0.0,
  val openToAmbassador: Boolean = true,
  val resume: Resume = Resume()
)

@Serializable
data class PortfolioItemRequest(
  val title: String,
  val brandName: String = "",
  val mediaUrl: String = "",
  val mediaType: String = "image",
  val campaignResult: String = "",
  val description: String = ""
)

@Serializable
data class SampleVideoRequest(
  val title: String,
  val brandName: String = "",
  val url: String,
  val duration: String = "",
  val description: String = ""
)
