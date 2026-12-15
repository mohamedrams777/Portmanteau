export type UserRole = 'organization' | 'influencer' | 'freelancer' | 'admin';

export interface User {
  _id: string;
  email: string;
  role: UserRole;
  fullName: string;
  username?: string;
  avatarUrl?: string;
  coverImageUrl?: string;
  isVerified: boolean;
  emailVerified: boolean;
  status: 'active' | 'suspended';
  followersCount: number;
  followingCount: number;
  themePreference?: 'light' | 'dark' | 'system';
  privacySettings?: {
    profileVisibility: 'public' | 'connections' | 'private';
    showContactEmail: boolean;
    allowDirectMessages: boolean;
  };
  profile?: any;
}

export interface SocialAccount {
  _id: string;
  user: string;
  platform: 'instagram' | 'youtube' | 'reddit';
  handle: string;
  profileUrl: string;
  verificationStatus: 'verified_api' | 'pending_oauth' | 'unverified' | 'demo_sample';
  dataSource: 'official_api' | 'demo_sample' | 'user_declared';
  isDemoData?: boolean;
  metrics?: {
    followersOrSubscribers: number | null;
    totalViews: number | null;
    engagementRate: number | null;
    averageLikes: number | null;
    averageComments: number | null;
    contentCategories?: string[];
    audienceDemographics?: {
      topAgeRange?: string;
      topLocations?: string[];
      genderSplitSummary?: string;
    };
    lastSyncedAt?: string;
  };
}

export interface Post {
  _id: string;
  author: User;
  authorRole: UserRole;
  postType: string;
  feedCategory: string;
  title?: string;
  content: string;
  media: { mediaType: 'image' | 'video'; url: string; thumbnailUrl?: string; caption?: string }[];
  tags: string[];
  linkedCampaign?: { _id: string; title: string; collaborationType: string; status: string; budget?: any };
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  comments: { _id: string; author: User; content: string; createdAt: string }[];
  isLiked?: boolean;
  isFollowingAuthor?: boolean;
  isDemoData?: boolean;
  createdAt: string;
}

export interface Campaign {
  _id: string;
  organization: any;
  createdBy: string;
  title: string;
  description: string;
  collaborationType: 'brand_ambassador' | 'brand_collaborator';
  targetRole: 'influencer' | 'freelancer' | 'both';
  category: string;
  industry?: string;
  requiredPlatforms: ('instagram' | 'youtube' | 'reddit')[];
  requiredSkills: string[];
  requirements?: string;
  deliverables: string[];
  minFollowers: number;
  minEngagementRate: number;
  budget: {
    min: number;
    max: number;
    currency: string;
    compensationType: string;
  };
  duration: string;
  deadline?: string;
  location: string;
  isRemote: boolean;
  media: { mediaType: 'image' | 'video'; url: string; caption?: string }[];
  status: 'draft' | 'open' | 'paused' | 'closed' | 'completed';
  applicationsCount: number;
  isDemoData?: boolean;
  createdAt: string;
}

export interface Application {
  _id: string;
  campaign: any;
  organization: any;
  applicant: any;
  applicantRole: 'influencer' | 'freelancer';
  creatorProfile?: any;
  collaborationType: 'brand_ambassador' | 'brand_collaborator';
  type: 'application' | 'invitation';
  coverMessage: string;
  expectedCompensation: { amount: number; currency: string; notes?: string };
  resumeUrl?: string;
  sampleVideoUrl?: string;
  portfolioLinks?: string[];
  status:
    | 'Pending'
    | 'Under Review'
    | 'Shortlisted'
    | 'Accepted'
    | 'Rejected'
    | 'Withdrawn'
    | 'Collaboration Active'
    | 'Completed';
  statusHistory: { status: string; note?: string; changedAt: string }[];
  organizationNotes?: string;
  createdAt: string;
}

export interface Conversation {
  _id: string;
  participants: (User & { online?: boolean })[];
  collaboration?: any;
  title?: string;
  roomType: 'direct' | 'application' | 'collaboration';
  lastMessage?: { content: string; sender: string; createdAt: string };
  unreadCount?: number;
  updatedAt: string;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender: User;
  content: string;
  attachments: { type: 'image' | 'video' | 'document' | 'portfolio'; url: string; name?: string }[];
  readBy: { user: string; readAt: string }[];
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  sender?: User;
  createdAt: string;
}

