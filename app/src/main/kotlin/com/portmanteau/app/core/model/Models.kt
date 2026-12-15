package com.portmanteau.app.core.model

import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.JsonDecoder
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive

/**
 * Handles Mongoose fields that may be either an ObjectId string ("67a...")
 * or a populated object containing "_id".
 */
object FlexibleIdSerializer : KSerializer<String> {
  override val descriptor: SerialDescriptor =
    PrimitiveSerialDescriptor("FlexibleId", PrimitiveKind.STRING)

  override fun serialize(encoder: Encoder, value: String) {
    encoder.encodeString(value)
  }

  override fun deserialize(decoder: Decoder): String {
    val jsonDecoder = decoder as? JsonDecoder ?: return decoder.decodeString()
    val elem = jsonDecoder.decodeJsonElement()
    return when (elem) {
      is JsonPrimitive -> elem.contentOrNull ?: ""
      is JsonObject -> elem["_id"]?.jsonPrimitive?.contentOrNull ?: ""
      else -> ""
    }
  }
}

@Serializable
data class ApiResponse<T>(
  val success: Boolean = false,
  val message: String? = null,
  val data: T? = null
)

@Serializable
data class PaginationMeta(
  val total: Int = 0,
  val page: Int = 1,
  val limit: Int = 12,
  val totalPages: Int = 1,
  val hasNext: Boolean = false,
  val hasPrev: Boolean = false
)

@Serializable
data class PaginatedResponse<T>(
  val success: Boolean = false,
  val data: List<T> = emptyList(),
  val meta: PaginationMeta? = null
)

@Serializable
data class ErrorResponse(
  val success: Boolean = false,
  val message: String? = null
)

@Serializable
data class AuthResponse(
  val success: Boolean = false,
  val message: String? = null,
  val token: String = "",
  val user: User? = null,
  val emailVerificationPreviewToken: String? = null
)

@Serializable
data class MeResponse(
  val success: Boolean = false,
  val user: User? = null
)

@Serializable
data class TokenActionResponse(
  val success: Boolean = false,
  val emailSent: Boolean = false,
  val message: String? = null,
  val resetTokenPreview: String? = null,
  val emailVerificationPreviewToken: String? = null
)

@Serializable
data class PrivacySettings(
  val profileVisibility: String = "public",
  val showContactEmail: Boolean = true,
  val allowDirectMessages: Boolean = true
)

@Serializable
data class User(
  val _id: String = "",
  val email: String = "",
  val role: String = "influencer",
  val fullName: String = "",
  val username: String? = null,
  val avatarUrl: String = "",
  val coverImageUrl: String = "",
  val isVerified: Boolean = false,
  val emailVerified: Boolean = false,
  val status: String = "active",
  val followersCount: Int = 0,
  val followingCount: Int = 0,
  val themePreference: String = "system",
  val privacySettings: PrivacySettings? = null,
  val profile: JsonElement? = null,
  val online: Boolean = false,
  val createdAt: String? = null
)

@Serializable
data class SocialLinks(
  val instagram: String = "",
  val youtube: String = "",
  val reddit: String = "",
  val linkedin: String = "",
  val twitter: String = ""
)

@Serializable
data class ProductService(
  val _id: String = "",
  val name: String = "",
  val description: String = "",
  val category: String = "",
  val imageUrl: String = "",
  val url: String = ""
)

@Serializable
data class Organization(
  val _id: String = "",
  val user: User? = null,
  val name: String = "",
  val tagline: String = "",
  val description: String = "",
  val industry: String = "Technology",
  val businessCategory: String = "Brand",
  val website: String = "",
  val contactEmail: String = "",
  val contactPhone: String = "",
  val location: String = "",
  val logoUrl: String = "",
  val coverImageUrl: String = "",
  val productsAndServices: List<ProductService> = emptyList(),
  val socialLinks: SocialLinks? = null,
  val verificationStatus: String = "pending",
  val isVerified: Boolean = false,
  val isDemoData: Boolean = false
)

@Serializable
data class OrganizationDetailData(
  val organization: Organization,
  val activeCampaigns: List<Campaign> = emptyList(),
  val previousCampaigns: List<Campaign> = emptyList(),
  val brandAmbassadors: List<Collaboration> = emptyList(),
  val collaborators: List<Collaboration> = emptyList(),
  val posts: List<Post> = emptyList(),
  val isFollowing: Boolean = false
)

@Serializable
data class AudienceDemographics(
  val topAgeRange: String = "",
  val topLocations: List<String> = emptyList(),
  val genderSplitSummary: String = ""
)

@Serializable
data class SocialMetrics(
  val followersOrSubscribers: Long? = null,
  val totalViews: Long? = null,
  val engagementRate: Double? = null,
  val averageLikes: Long? = null,
  val averageComments: Long? = null,
  val contentCategories: List<String> = emptyList(),
  val audienceDemographics: AudienceDemographics? = null,
  val lastSyncedAt: String? = null
)

@Serializable
data class SocialAccount(
  val _id: String = "",
  @Serializable(with = FlexibleIdSerializer::class)
  val user: String = "",
  val platform: String = "",
  val handle: String = "",
  val profileUrl: String = "",
  val externalId: String = "",
  val verificationStatus: String = "unverified",
  val dataSource: String = "user_declared",
  val isDemoData: Boolean = false,
  val metrics: SocialMetrics? = null
)

@Serializable
data class ContactPreferences(
  val preferredMethod: String = "platform_messages",
  val email: String = "",
  val availability: String = "Available for collaborations",
  val responseTime: String = "Within 24 hours"
)

@Serializable
data class ExperienceItem(
  val role: String = "",
  val company: String = "",
  val duration: String = "",
  val description: String = ""
)

@Serializable
data class EducationItem(
  val degree: String = "",
  val institution: String = "",
  val year: String = ""
)

@Serializable
data class CertificationItem(
  val name: String = "",
  val issuer: String = "",
  val year: String = ""
)

@Serializable
data class PastCollaboration(
  val brandName: String = "",
  val campaignTitle: String = "",
  val role: String = "",
  val year: String = "",
  val outcome: String = ""
)

@Serializable
data class Resume(
  val summary: String = "",
  val resumeUrl: String = "",
  val experience: List<ExperienceItem> = emptyList(),
  val education: List<EducationItem> = emptyList(),
  val certifications: List<CertificationItem> = emptyList(),
  val achievements: List<String> = emptyList(),
  val previousCollaborations: List<PastCollaboration> = emptyList()
)

@Serializable
data class PortfolioItem(
  val _id: String = "",
  val title: String = "",
  val description: String = "",
  val brandName: String = "",
  val productName: String = "",
  val mediaType: String = "image",
  val mediaUrl: String = "",
  val thumbnailUrl: String = "",
  val campaignResult: String = "",
  val isDemoData: Boolean = false
)

@Serializable
data class SampleAdVideo(
  val _id: String = "",
  val title: String = "",
  val url: String = "",
  val thumbnailUrl: String = "",
  val brandName: String = "",
  val duration: String = "",
  val description: String = ""
)

@Serializable
data class CreatorProfile(
  val _id: String = "",
  val user: User? = null,
  val creatorType: String = "influencer",
  val displayName: String = "",
  val headline: String = "",
  val bio: String = "",
  val location: String = "",
  val contactPreferences: ContactPreferences? = null,
  val expertise: List<String> = emptyList(),
  val categories: List<String> = emptyList(),
  val skills: List<String> = emptyList(),
  val experienceYears: Int = 0,
  val expectedBudgetMin: Double = 0.0,
  val expectedBudgetMax: Double = 0.0,
  val currency: String = "USD",
  val openToAmbassador: Boolean = true,
  val resume: Resume? = null,
  val portfolioItems: List<PortfolioItem> = emptyList(),
  val sampleAdVideos: List<SampleAdVideo> = emptyList(),
  val ratingAverage: Double = 0.0,
  val ratingCount: Int = 0,
  val completedCollaborationsCount: Int = 0,
  val profileCompletion: Int = 20,
  val socialAccounts: List<SocialAccount> = emptyList(),
  val isDemoData: Boolean = false
)

@Serializable
data class Review(
  val _id: String = "",
  val collaboration: String = "",
  val reviewer: User? = null,
  @Serializable(with = FlexibleIdSerializer::class)
  val reviewee: String = "",
  val rating: Double = 5.0,
  val comment: String = "",
  val createdAt: String? = null
)

@Serializable
data class CreatorDetailData(
  val profile: CreatorProfile,
  val socialAccounts: List<SocialAccount> = emptyList(),
  val posts: List<Post> = emptyList(),
  val reviews: List<Review> = emptyList(),
  val isFollowing: Boolean = false
)

@Serializable
data class CampaignBudget(
  val min: Double = 0.0,
  val max: Double = 0.0,
  val currency: String = "USD",
  val compensationType: String = "fixed"
)

@Serializable
data class CampaignMedia(
  val mediaType: String = "image",
  val url: String = "",
  val caption: String = ""
)

@Serializable
data class Campaign(
  val _id: String = "",
  val organization: Organization? = null,
  @Serializable(with = FlexibleIdSerializer::class)
  val createdBy: String = "",
  val title: String = "",
  val description: String = "",
  val collaborationType: String = "brand_collaborator",
  val targetRole: String = "both",
  val category: String = "",
  val industry: String = "",
  val requiredPlatforms: List<String> = emptyList(),
  val requiredSkills: List<String> = emptyList(),
  val requirements: String = "",
  val deliverables: List<String> = emptyList(),
  val minFollowers: Long = 0,
  val minEngagementRate: Double = 0.0,
  val budget: CampaignBudget? = null,
  val duration: String = "4 weeks",
  val deadline: String? = null,
  val location: String = "Remote",
  val isRemote: Boolean = true,
  val media: List<CampaignMedia> = emptyList(),
  val status: String = "open",
  val applicationsCount: Int = 0,
  val isDemoData: Boolean = false,
  val createdAt: String? = null
)

@Serializable
data class RecommendedCreator(
  val creator: CreatorProfile,
  val socialAccounts: List<SocialAccount> = emptyList(),
  val matchScore: Int = 0,
  val matchReasons: List<String> = emptyList()
)

@Serializable
data class CampaignDetailData(
  val campaign: Campaign,
  val myApplication: Application? = null,
  val recommendedCreators: List<RecommendedCreator> = emptyList()
)

@Serializable
data class ExpectedCompensation(
  val amount: Double = 0.0,
  val currency: String = "USD",
  val notes: String = ""
)

@Serializable
data class StatusHistoryItem(
  val status: String = "",
  val note: String = "",
  val changedAt: String? = null
)

@Serializable
data class Application(
  val _id: String = "",
  val campaign: Campaign? = null,
  val organization: Organization? = null,
  val applicant: User? = null,
  val applicantRole: String = "influencer",
  val collaborationType: String = "brand_collaborator",
  val type: String = "application",
  val coverMessage: String = "",
  val expectedCompensation: ExpectedCompensation? = null,
  val resumeUrl: String = "",
  val sampleVideoUrl: String = "",
  val portfolioLinks: List<String> = emptyList(),
  val status: String = "Pending",
  val statusHistory: List<StatusHistoryItem> = emptyList(),
  val organizationNotes: String = "",
  val createdAt: String? = null
)

@Serializable
data class Deliverable(
  val _id: String = "",
  val title: String = "",
  val status: String = "pending",
  val proofUrl: String = "",
  val updatedAt: String? = null
)

@Serializable
data class Collaboration(
  val _id: String = "",
  val campaign: Campaign? = null,
  @Serializable(with = FlexibleIdSerializer::class)
  val application: String = "",
  val organization: Organization? = null,
  val organizationUser: User? = null,
  val creatorUser: User? = null,
  val collaborationType: String = "brand_collaborator",
  val title: String = "",
  val agreedCompensation: ExpectedCompensation? = null,
  val startDate: String? = null,
  val endDate: String? = null,
  val status: String = "active",
  val deliverables: List<Deliverable> = emptyList(),
  @Serializable(with = FlexibleIdSerializer::class)
  val conversation: String? = null
)

@Serializable
data class ApplicationStatusUpdateData(
  val application: JsonElement? = null,
  val collaboration: JsonElement? = null
)

@Serializable
data class PostMedia(
  val _id: String = "",
  val mediaType: String = "image",
  val url: String = "",
  val thumbnailUrl: String = "",
  val caption: String = ""
)

@Serializable
data class PostComment(
  val _id: String = "",
  val author: User? = null,
  val content: String = "",
  val createdAt: String? = null
)

@Serializable
data class LinkedCampaignSummary(
  val _id: String = "",
  val title: String = "",
  val collaborationType: String = "",
  val budget: CampaignBudget? = null,
  val status: String = ""
)

@Serializable
data class Post(
  val _id: String = "",
  val author: User? = null,
  val authorRole: String = "influencer",
  val postType: String = "text",
  val feedCategory: String = "influencers",
  val title: String = "",
  val content: String = "",
  val media: List<PostMedia> = emptyList(),
  val tags: List<String> = emptyList(),
  val linkedCampaign: LinkedCampaignSummary? = null,
  val likesCount: Int = 0,
  val commentsCount: Int = 0,
  val sharesCount: Int = 0,
  val comments: List<PostComment> = emptyList(),
  val moderationStatus: String = "approved",
  val isLiked: Boolean = false,
  val isFollowingAuthor: Boolean = false,
  val isDemoData: Boolean = false,
  val createdAt: String? = null
)

@Serializable
data class LikeResponseData(
  val liked: Boolean = false,
  val likesCount: Int = 0
)

@Serializable
data class CommentResponseData(
  val comments: List<PostComment> = emptyList(),
  val commentsCount: Int = 0
)

@Serializable
data class ShareResponseData(
  val sharesCount: Int = 0
)

@Serializable
data class FollowResponseData(
  val following: Boolean = false,
  val followersCount: Int = 0
)

@Serializable
data class LastMessage(
  val content: String = "",
  @Serializable(with = FlexibleIdSerializer::class)
  val sender: String? = null,
  val createdAt: String? = null
)

@Serializable
data class CollaborationSummary(
  val _id: String = "",
  val title: String = "",
  val status: String = "",
  val collaborationType: String = ""
)

@Serializable
data class Conversation(
  val _id: String = "",
  val participants: List<User> = emptyList(),
  val collaboration: CollaborationSummary? = null,
  val title: String = "",
  val roomType: String = "direct",
  val lastMessage: LastMessage? = null,
  val unreadCount: Int = 0,
  val updatedAt: String? = null
)

@Serializable
data class MessageAttachment(
  val type: String = "document",
  val url: String = "",
  val name: String = "",
  val size: Long = 0
)

@Serializable
data class ChatMessage(
  val _id: String = "",
  @Serializable(with = FlexibleIdSerializer::class)
  val conversation: String = "",
  val sender: User? = null,
  val content: String = "",
  val attachments: List<MessageAttachment> = emptyList(),
  val createdAt: String? = null
)

@Serializable
data class AppNotification(
  val _id: String = "",
  val type: String = "system",
  val title: String = "",
  val message: String = "",
  val link: String = "",
  val isRead: Boolean = false,
  val sender: User? = null,
  val createdAt: String? = null
)

@Serializable
data class NotificationsResponse(
  val success: Boolean = false,
  val data: List<AppNotification> = emptyList(),
  val unreadCount: Int = 0
)

@Serializable
data class Category(
  val _id: String = "",
  val name: String = "",
  val slug: String = "",
  val type: String = "creator_niche",
  val description: String = "",
  val isActive: Boolean = true
)

@Serializable
data class Report(
  val _id: String = "",
  val reporter: User? = null,
  val targetType: String = "post",
  val targetId: String = "",
  val reason: String = "",
  val details: String = "",
  val status: String = "open",
  val adminNote: String = "",
  val createdAt: String? = null
)

@Serializable
data class DashboardStats(
  // Organization
  val totalCampaigns: Int = 0,
  val openCampaigns: Int = 0,
  val brandAmbassadors: Int = 0,
  // Creator
  val profileCompletion: Int = 0,
  val invitationsCount: Int = 0,
  val completedCollaborations: Int = 0,
  val portfolioCount: Int = 0,
  // Shared
  val totalApplications: Int = 0,
  val activeCollaborations: Int = 0
)

@Serializable
data class RecommendedCampaign(
  val campaign: Campaign,
  val matchScore: Int = 0,
  val matchReasons: List<String> = emptyList()
)

@Serializable
data class DashboardPayload(
  val organization: Organization? = null,
  val profile: CreatorProfile? = null,
  val socialAccounts: List<SocialAccount> = emptyList(),
  val stats: DashboardStats = DashboardStats(),
  val campaigns: List<Campaign> = emptyList(),
  val recentApplications: List<Application> = emptyList(),
  val invitations: List<Application> = emptyList(),
  val collaborations: List<Collaboration> = emptyList(),
  val recommendedCreators: List<RecommendedCreator> = emptyList(),
  val recommendedCampaigns: List<RecommendedCampaign> = emptyList(),
  val recommendedOrganizations: List<Organization> = emptyList()
)

@Serializable
data class DashboardResponse(
  val success: Boolean = false,
  val role: String = "",
  val data: DashboardPayload = DashboardPayload()
)

@Serializable
data class RoleCount(
  val _id: String = "",
  val count: Int = 0
)

@Serializable
data class AdminStats(
  val usersByRole: List<RoleCount> = emptyList(),
  val totalPosts: Int = 0,
  val totalCampaigns: Int = 0,
  val openCampaigns: Int = 0,
  val totalApplications: Int = 0,
  val activeCollaborations: Int = 0,
  val openReports: Int = 0,
  val pendingOrgs: Int = 0
)

@Serializable
data class UploadData(
  val url: String = "",
  val mediaType: String = "image",
  val originalName: String = "",
  val size: Long = 0
)
