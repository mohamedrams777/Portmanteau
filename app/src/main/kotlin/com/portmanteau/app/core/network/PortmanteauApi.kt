package com.portmanteau.app.core.network

import com.portmanteau.app.core.model.*
import okhttp3.MultipartBody
import okhttp3.RequestBody
import retrofit2.http.*

interface PortmanteauApi {

  // Auth
  @POST("auth/register")
  suspend fun register(@Body request: RegisterRequest): AuthResponse

  @POST("auth/login")
  suspend fun login(@Body request: LoginRequest): AuthResponse

  @POST("auth/logout")
  suspend fun logout(): ApiResponse<Unit>

  @GET("auth/me")
  suspend fun getMe(): MeResponse

  @POST("auth/verify-email")
  suspend fun verifyEmail(@Body request: VerifyEmailRequest): TokenActionResponse

  @POST("auth/resend-verification")
  suspend fun resendVerification(): TokenActionResponse

  @POST("auth/forgot-password")
  suspend fun forgotPassword(@Body request: ForgotPasswordRequest): TokenActionResponse

  @POST("auth/reset-password")
  suspend fun resetPassword(@Body request: ResetPasswordRequest): TokenActionResponse

  @PUT("auth/settings")
  suspend fun updateSettings(@Body request: UpdateSettingsRequest): MeResponse

  // Organizations
  @GET("organizations")
  suspend fun listOrganizations(@QueryMap query: Map<String, String>): PaginatedResponse<Organization>

  @GET("organizations/{id}")
  suspend fun getOrganization(@Path("id") id: String): ApiResponse<OrganizationDetailData>

  @PUT("organizations/me")
  suspend fun updateMyOrganization(@Body request: UpdateOrganizationRequest): ApiResponse<Organization>

  @POST("organizations/me/products")
  suspend fun addProduct(@Body request: ProductServiceRequest): ApiResponse<List<ProductService>>

  @DELETE("organizations/me/products/{productId}")
  suspend fun removeProduct(@Path("productId") productId: String): ApiResponse<List<ProductService>>

  // Creators
  @GET("creators")
  suspend fun listCreators(@QueryMap query: Map<String, String>): PaginatedResponse<CreatorProfile>

  @GET("creators/{id}")
  suspend fun getCreatorProfile(@Path("id") id: String): ApiResponse<CreatorDetailData>

  @PUT("creators/me")
  suspend fun updateMyCreatorProfile(@Body request: UpdateCreatorRequest): ApiResponse<CreatorProfile>

  @POST("creators/me/portfolio")
  suspend fun addPortfolioItem(@Body request: PortfolioItemRequest): ApiResponse<List<PortfolioItem>>

  @DELETE("creators/me/portfolio/{itemId}")
  suspend fun deletePortfolioItem(@Path("itemId") itemId: String): ApiResponse<List<PortfolioItem>>

  @POST("creators/me/sample-videos")
  suspend fun addSampleVideo(@Body request: SampleVideoRequest): ApiResponse<List<SampleAdVideo>>

  @DELETE("creators/me/sample-videos/{videoId}")
  suspend fun deleteSampleVideo(@Path("videoId") videoId: String): ApiResponse<List<SampleAdVideo>>

  // Social Accounts
  @GET("social-accounts")
  suspend fun getMySocialAccounts(): ApiResponse<List<SocialAccount>>

  @POST("social-accounts/connect")
  suspend fun connectSocialAccount(@Body request: ConnectSocialRequest): ApiResponse<SocialAccount>

  @DELETE("social-accounts/{platform}")
  suspend fun removeSocialAccount(@Path("platform") platform: String): ApiResponse<Unit>

  // Posts & Feed
  @GET("posts")
  suspend fun getFeed(@QueryMap query: Map<String, String>): PaginatedResponse<Post>

  @Multipart
  @POST("posts")
  suspend fun createPost(
    @Part("title") title: RequestBody?,
    @Part("content") content: RequestBody,
    @Part("postType") postType: RequestBody,
    @Part("tags") tags: RequestBody?,
    @Part("mediaUrl") mediaUrl: RequestBody?,
    @Part mediaFiles: List<MultipartBody.Part>
  ): ApiResponse<Post>

  @POST("posts/{id}/like")
  suspend fun toggleLike(@Path("id") postId: String): ApiResponse<LikeResponseData>

  @POST("posts/{id}/comments")
  suspend fun addComment(
    @Path("id") postId: String,
    @Body request: CommentRequest
  ): ApiResponse<CommentResponseData>

  @POST("posts/{id}/share")
  suspend fun sharePost(@Path("id") postId: String): ApiResponse<ShareResponseData>

  @DELETE("posts/{id}")
  suspend fun deletePost(@Path("id") postId: String): ApiResponse<Unit>

  @POST("posts/follow/{userId}")
  suspend fun toggleFollow(@Path("userId") userId: String): ApiResponse<FollowResponseData>

  // Campaigns
  @GET("campaigns")
  suspend fun listCampaigns(@QueryMap query: Map<String, String>): PaginatedResponse<Campaign>

  @GET("campaigns/mine")
  suspend fun getMyCampaigns(): ApiResponse<List<Campaign>>

  @GET("campaigns/{id}")
  suspend fun getCampaign(@Path("id") id: String): ApiResponse<CampaignDetailData>

  @POST("campaigns")
  suspend fun createCampaign(@Body request: CampaignRequest): ApiResponse<Campaign>

  @PUT("campaigns/{id}")
  suspend fun updateCampaign(
    @Path("id") id: String,
    @Body request: CampaignRequest
  ): ApiResponse<Campaign>

  @DELETE("campaigns/{id}")
  suspend fun deleteCampaign(@Path("id") id: String): ApiResponse<Unit>

  @GET("campaigns/{id}/recommendations")
  suspend fun getCampaignRecommendations(@Path("id") id: String): ApiResponse<List<RecommendedCreator>>

  // Applications & Collaborations
  @POST("applications")
  suspend fun applyToCampaign(@Body request: ApplyCampaignRequest): ApiResponse<Application>

  @POST("applications/invite")
  suspend fun inviteCreator(@Body request: InviteCreatorRequest): ApiResponse<Application>

  @GET("applications/mine")
  suspend fun getMyApplications(@QueryMap query: Map<String, String> = emptyMap()): ApiResponse<List<Application>>

  @GET("applications/organization")
  suspend fun getOrganizationApplications(@QueryMap query: Map<String, String> = emptyMap()): ApiResponse<List<Application>>

  @GET("applications/compare/{campaignId}")
  suspend fun compareApplicants(@Path("campaignId") campaignId: String): ApiResponse<List<Application>>

  @PATCH("applications/{id}/status")
  suspend fun updateApplicationStatus(
    @Path("id") id: String,
    @Body request: UpdateApplicationStatusRequest
  ): ApiResponse<ApplicationStatusUpdateData>

  @GET("collaborations")
  suspend fun getMyCollaborations(@QueryMap query: Map<String, String> = emptyMap()): ApiResponse<List<Collaboration>>

  @PATCH("collaborations/{id}/deliverables")
  suspend fun updateDeliverable(
    @Path("id") collabId: String,
    @Body request: UpdateDeliverableRequest
  ): ApiResponse<Collaboration>

  @POST("collaborations/{id}/complete")
  suspend fun completeCollaboration(@Path("id") collabId: String): ApiResponse<Collaboration>

  @POST("collaborations/{id}/reviews")
  suspend fun submitReview(
    @Path("id") collabId: String,
    @Body request: SubmitReviewRequest
  ): ApiResponse<Review>

  // Messages
  @GET("messages/conversations")
  suspend fun getConversations(): ApiResponse<List<Conversation>>

  @POST("messages/conversations")
  suspend fun createOrGetConversation(@Body request: CreateConversationRequest): ApiResponse<Conversation>

  @GET("messages/conversations/{conversationId}/messages")
  suspend fun getMessages(@Path("conversationId") conversationId: String): ApiResponse<List<ChatMessage>>

  @Multipart
  @POST("messages/conversations/{conversationId}/messages")
  suspend fun sendMessage(
    @Path("conversationId") conversationId: String,
    @Part("content") content: RequestBody,
    @Part attachments: List<MultipartBody.Part>
  ): ApiResponse<ChatMessage>

  @POST("messages/conversations/{conversationId}/read")
  suspend fun markConversationRead(@Path("conversationId") conversationId: String): ApiResponse<Unit>

  // Notifications & Dashboard
  @GET("notifications")
  suspend fun getNotifications(): NotificationsResponse

  @PATCH("notifications/{id}/read")
  suspend fun markNotificationRead(@Path("id") id: String): ApiResponse<Unit>

  @POST("notifications/read-all")
  suspend fun markAllNotificationsRead(): ApiResponse<Unit>

  @GET("dashboard")
  suspend fun getDashboard(): DashboardResponse

  @GET("dashboard/categories")
  suspend fun getCategories(): ApiResponse<List<Category>>

  // Uploads
  @Multipart
  @POST("uploads")
  suspend fun uploadFile(@Part file: MultipartBody.Part): ApiResponse<UploadData>

  // Reports & Admin
  @POST("admin/reports")
  suspend fun createReport(@Body request: CreateReportRequest): ApiResponse<Report>

  @GET("admin/stats")
  suspend fun getAdminStats(): ApiResponse<AdminStats>

  @GET("admin/users")
  suspend fun getAdminUsers(@QueryMap query: Map<String, String> = emptyMap()): ApiResponse<List<User>>

  @PATCH("admin/users/{id}/status")
  suspend fun updateAdminUserStatus(
    @Path("id") id: String,
    @Body request: UpdateUserStatusRequest
  ): ApiResponse<User>

  @GET("admin/organizations")
  suspend fun getAdminOrganizations(): ApiResponse<List<Organization>>

  @PATCH("admin/organizations/{id}/verify")
  suspend fun verifyAdminOrganization(
    @Path("id") id: String,
    @Body request: VerifyOrgRequest
  ): ApiResponse<Organization>

  @GET("admin/reports")
  suspend fun getAdminReports(): ApiResponse<List<Report>>

  @PATCH("admin/reports/{id}")
  suspend fun resolveAdminReport(
    @Path("id") id: String,
    @Body request: ResolveReportRequest
  ): ApiResponse<Report>

  @GET("admin/posts")
  suspend fun getAdminPosts(): ApiResponse<List<Post>>

  @PATCH("admin/posts/{id}/moderate")
  suspend fun moderateAdminPost(
    @Path("id") id: String,
    @Body request: ModeratePostRequest
  ): ApiResponse<Post>

  @GET("admin/campaigns")
  suspend fun getAdminCampaigns(): ApiResponse<List<Campaign>>

  @POST("admin/categories")
  suspend fun createCategory(@Body request: CreateCategoryRequest): ApiResponse<Category>

  @DELETE("admin/categories/{id}")
  suspend fun deleteCategory(@Path("id") id: String): ApiResponse<Unit>
}
