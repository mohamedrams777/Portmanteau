import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  private buildParams(paramsObj: Record<string, any> = {}): HttpParams {
    let params = new HttpParams();
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return params;
  }

  // Feed & Posts
  getFeed(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/posts`, { params: this.buildParams(query) });
  }
  createPost(payload: FormData | Record<string, any>): Observable<any> {
    return this.http.post(`${this.base}/posts`, payload);
  }
  toggleLike(postId: string): Observable<any> {
    return this.http.post(`${this.base}/posts/${postId}/like`, {});
  }
  addComment(postId: string, content: string): Observable<any> {
    return this.http.post(`${this.base}/posts/${postId}/comments`, { content });
  }
  sharePost(postId: string): Observable<any> {
    return this.http.post(`${this.base}/posts/${postId}/share`, {});
  }
  deletePost(postId: string): Observable<any> {
    return this.http.delete(`${this.base}/posts/${postId}`);
  }
  toggleFollow(userId: string): Observable<any> {
    return this.http.post(`${this.base}/posts/follow/${userId}`, {});
  }

  // Organizations & Creators
  listOrganizations(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/organizations`, { params: this.buildParams(query) });
  }
  getOrganization(id: string): Observable<any> {
    return this.http.get(`${this.base}/organizations/${id}`);
  }
  updateMyOrganization(payload: any): Observable<any> {
    return this.http.put(`${this.base}/organizations/me`, payload);
  }
  addOrgProduct(payload: any): Observable<any> {
    return this.http.post(`${this.base}/organizations/me/products`, payload);
  }
  removeOrgProduct(productId: string): Observable<any> {
    return this.http.delete(`${this.base}/organizations/me/products/${productId}`);
  }

  listCreators(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/creators`, { params: this.buildParams(query) });
  }
  getCreator(id: string): Observable<any> {
    return this.http.get(`${this.base}/creators/${id}`);
  }
  updateMyCreatorProfile(payload: any): Observable<any> {
    return this.http.put(`${this.base}/creators/me`, payload);
  }
  addPortfolioItem(payload: any): Observable<any> {
    return this.http.post(`${this.base}/creators/me/portfolio`, payload);
  }
  deletePortfolioItem(itemId: string): Observable<any> {
    return this.http.delete(`${this.base}/creators/me/portfolio/${itemId}`);
  }
  addSampleVideo(payload: any): Observable<any> {
    return this.http.post(`${this.base}/creators/me/sample-videos`, payload);
  }
  deleteSampleVideo(videoId: string): Observable<any> {
    return this.http.delete(`${this.base}/creators/me/sample-videos/${videoId}`);
  }

  // Social Integrations
  getMySocialAccounts(): Observable<any> {
    return this.http.get(`${this.base}/social-accounts`);
  }
  connectSocialAccount(payload: { platform: string; handle: string; profileUrl?: string }): Observable<any> {
    return this.http.post(`${this.base}/social-accounts/connect`, payload);
  }
  removeSocialAccount(platform: string): Observable<any> {
    return this.http.delete(`${this.base}/social-accounts/${platform}`);
  }

  // Campaigns
  listCampaigns(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/campaigns`, { params: this.buildParams(query) });
  }
  getMyCampaigns(): Observable<any> {
    return this.http.get(`${this.base}/campaigns/mine`);
  }
  getCampaign(id: string): Observable<any> {
    return this.http.get(`${this.base}/campaigns/${id}`);
  }
  createCampaign(payload: any): Observable<any> {
    return this.http.post(`${this.base}/campaigns`, payload);
  }
  updateCampaign(id: string, payload: any): Observable<any> {
    return this.http.put(`${this.base}/campaigns/${id}`, payload);
  }
  deleteCampaign(id: string): Observable<any> {
    return this.http.delete(`${this.base}/campaigns/${id}`);
  }
  getCampaignRecommendations(id: string): Observable<any> {
    return this.http.get(`${this.base}/campaigns/${id}/recommendations`);
  }

  // Applications & Collaborations
  applyToCampaign(payload: any): Observable<any> {
    return this.http.post(`${this.base}/applications`, payload);
  }
  inviteCreator(payload: any): Observable<any> {
    return this.http.post(`${this.base}/applications/invite`, payload);
  }
  getMyApplications(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/applications/mine`, { params: this.buildParams(query) });
  }
  getOrganizationApplications(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/applications/organization`, { params: this.buildParams(query) });
  }
  compareCampaignApplicants(campaignId: string): Observable<any> {
    return this.http.get(`${this.base}/applications/compare/${campaignId}`);
  }
  updateApplicationStatus(id: string, payload: { status: string; note?: string; organizationNotes?: string }): Observable<any> {
    return this.http.patch(`${this.base}/applications/${id}/status`, payload);
  }
  getMyCollaborations(): Observable<any> {
    return this.http.get(`${this.base}/collaborations`);
  }
  updateDeliverable(collabId: string, payload: any): Observable<any> {
    return this.http.patch(`${this.base}/collaborations/${collabId}/deliverables`, payload);
  }
  completeCollaboration(collabId: string): Observable<any> {
    return this.http.post(`${this.base}/collaborations/${collabId}/complete`, {});
  }
  submitReview(collabId: string, payload: { rating: number; comment: string }): Observable<any> {
    return this.http.post(`${this.base}/collaborations/${collabId}/reviews`, payload);
  }

  // Messaging
  getConversations(): Observable<any> {
    return this.http.get(`${this.base}/messages/conversations`);
  }
  createOrGetConversation(payload: { participantId: string; title?: string }): Observable<any> {
    return this.http.post(`${this.base}/messages/conversations`, payload);
  }
  getMessages(conversationId: string): Observable<any> {
    return this.http.get(`${this.base}/messages/conversations/${conversationId}/messages`);
  }
  sendMessage(conversationId: string, payload: FormData | Record<string, any>): Observable<any> {
    return this.http.post(`${this.base}/messages/conversations/${conversationId}/messages`, payload);
  }

  // Notifications & Dashboard
  getNotifications(): Observable<any> {
    return this.http.get(`${this.base}/notifications`);
  }
  markNotificationRead(id: string): Observable<any> {
    return this.http.patch(`${this.base}/notifications/${id}/read`, {});
  }
  markAllNotificationsRead(): Observable<any> {
    return this.http.post(`${this.base}/notifications/read-all`, {});
  }
  getDashboard(): Observable<any> {
    return this.http.get(`${this.base}/dashboard`);
  }
  getCategories(): Observable<any> {
    return this.http.get(`${this.base}/dashboard/categories`);
  }

  // Uploads & Reports
  uploadFile(file: File): Observable<any> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post(`${this.base}/uploads`, fd);
  }
  createReport(payload: { targetType: string; targetId: string; reason: string; details?: string }): Observable<any> {
    return this.http.post(`${this.base}/admin/reports`, payload);
  }

  // Admin
  getAdminStats(): Observable<any> {
    return this.http.get(`${this.base}/admin/stats`);
  }
  getAdminUsers(query: Record<string, any> = {}): Observable<any> {
    return this.http.get(`${this.base}/admin/users`, { params: this.buildParams(query) });
  }
  updateAdminUserStatus(id: string, status: string): Observable<any> {
    return this.http.patch(`${this.base}/admin/users/${id}/status`, { status });
  }
  getAdminOrganizations(): Observable<any> {
    return this.http.get(`${this.base}/admin/organizations`);
  }
  verifyAdminOrganization(id: string, verificationStatus: string): Observable<any> {
    return this.http.patch(`${this.base}/admin/organizations/${id}/verify`, { verificationStatus });
  }
  getAdminReports(): Observable<any> {
    return this.http.get(`${this.base}/admin/reports`);
  }
  resolveAdminReport(id: string, status: string, adminNote: string): Observable<any> {
    return this.http.patch(`${this.base}/admin/reports/${id}`, { status, adminNote });
  }
  getAdminPosts(): Observable<any> {
    return this.http.get(`${this.base}/admin/posts`);
  }
  moderateAdminPost(id: string, moderationStatus: string): Observable<any> {
    return this.http.patch(`${this.base}/admin/posts/${id}/moderate`, { moderationStatus });
  }
  getAdminCampaigns(): Observable<any> {
    return this.http.get(`${this.base}/admin/campaigns`);
  }
  createCategory(payload: { name: string; type: string; description?: string }): Observable<any> {
    return this.http.post(`${this.base}/admin/categories`, payload);
  }
  deleteCategory(id: string): Observable<any> {
    return this.http.delete(`${this.base}/admin/categories/${id}`);
  }
}

