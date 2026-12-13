const User = require('../models/User');
const Organization = require('../models/Organization');
const CreatorProfile = require('../models/CreatorProfile');
const SocialAccount = require('../models/SocialAccount');
const Campaign = require('../models/Campaign');
const Post = require('../models/Post');
const Application = require('../models/Application');
const Collaboration = require('../models/Collaboration');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Category = require('../models/Category');
const Follow = require('../models/Follow');

async function seedDevelopmentData() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    return { seeded: false, message: 'Database already populated' };
  }

  // Seed Categories
  await Category.insertMany([
    { name: 'Consumer Tech', slug: 'consumer-tech', type: 'industry', description: 'Gadgets, software, and smart devices' },
    { name: 'Sustainable Fashion', slug: 'sustainable-fashion', type: 'industry', description: 'Eco-conscious apparel and accessories' },
    { name: 'Health & Wellness', slug: 'health-wellness', type: 'industry', description: 'Fitness, nutrition, and lifestyle brands' },
    { name: 'Tech & Gadgets', slug: 'tech-gadgets', type: 'creator_niche', description: 'Product reviews and tech storytelling' },
    { name: 'Lifestyle & Travel', slug: 'lifestyle-travel', type: 'creator_niche', description: 'Visual storytelling and daily lifestyle' },
    { name: 'Video Production', slug: 'video-production', type: 'skill', description: 'Commercial editing, reels, and motion graphics' },
    { name: 'Brand Strategy', slug: 'brand-strategy', type: 'skill', description: 'Creative direction and copywriting' }
  ]);

  // 1. Admin User
  const adminUser = await User.create({
    email: 'admin@adbridge.dev',
    password: 'Password123!',
    role: 'admin',
    fullName: 'AdBridge Operations',
    username: 'adbridge-admin',
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=240&auto=format&fit=crop',
    isVerified: true,
    emailVerified: true,
    isDemoData: true
  });

  // 2. Organization Accounts
  const orgUser1 = await User.create({
    email: 'brand@luminaaudio.dev',
    password: 'Password123!',
    role: 'organization',
    fullName: 'Lumina Audio',
    username: 'lumina-audio',
    avatarUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=240&auto=format&fit=crop',
    coverImageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop',
    isVerified: true,
    emailVerified: true,
    followersCount: 2,
    isDemoData: true
  });

  const org1 = await Organization.create({
    user: orgUser1._id,
    name: 'Lumina Audio',
    tagline: 'Studio-grade wireless acoustics engineered for creators.',
    description:
      'Lumina Audio designs spatial audio headphones, compact creator microphones, and portable speakers. We partner with tech reviewers, musicians, and video editors for authentic product storytelling.',
    industry: 'Consumer Tech',
    businessCategory: 'Electronics Brand',
    website: 'https://luminaaudio.example.com',
    contactEmail: 'partnerships@luminaaudio.dev',
    location: 'Austin, TX',
    logoUrl: orgUser1.avatarUrl,
    coverImageUrl: orgUser1.coverImageUrl,
    productsAndServices: [
      {
        name: 'Lumina Studio Pro ANC',
        category: 'Headphones',
        description: '48-hour battery spatial wireless headphones for creators.',
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop'
      },
      {
        name: 'Lumina PodMic Mini',
        category: 'Creator Audio',
        description: 'USB-C & wireless clip microphone with AI noise isolation.',
        imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop'
      }
    ],
    socialLinks: {
      instagram: 'https://instagram.com/luminaaudio',
      youtube: 'https://youtube.com/@luminaaudio'
    },
    verificationStatus: 'verified',
    isVerified: true,
    isDemoData: true
  });

  const orgUser2 = await User.create({
    email: 'hello@vervebotanicals.dev',
    password: 'Password123!',
    role: 'organization',
    fullName: 'Verve Botanicals',
    username: 'verve-botanicals',
    avatarUrl: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=240&auto=format&fit=crop',
    coverImageUrl: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=1200&auto=format&fit=crop',
    isVerified: true,
    emailVerified: true,
    followersCount: 1,
    isDemoData: true
  });

  const org2 = await Organization.create({
    user: orgUser2._id,
    name: 'Verve Botanicals',
    tagline: 'Refillable plant-powered skincare for everyday rituals.',
    description:
      'Sustainable skincare startup crafting dermatologist-tested botanical formulas in refillable glass packaging.',
    industry: 'Health & Wellness',
    businessCategory: 'DTC Skincare Startup',
    website: 'https://vervebotanicals.example.com',
    contactEmail: 'creators@vervebotanicals.dev',
    location: 'Portland, OR',
    logoUrl: orgUser2.avatarUrl,
    coverImageUrl: orgUser2.coverImageUrl,
    productsAndServices: [
      {
        name: 'Cloud Dew Barrier Serum',
        category: 'Skincare',
        description: 'Hydrating niacinamide + squalane daily serum.',
        imageUrl: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop'
      }
    ],
    verificationStatus: 'verified',
    isVerified: true,
    isDemoData: true
  });

  // 3. Influencer Accounts
  const infUser1 = await User.create({
    email: 'maya@creatorstudio.dev',
    password: 'Password123!',
    role: 'influencer',
    fullName: 'Maya Lin',
    username: 'maya-lin-tech',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&auto=format&fit=crop',
    coverImageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
    isVerified: true,
    emailVerified: true,
    followersCount: 2,
    isDemoData: true
  });

  const infProfile1 = await CreatorProfile.create({
    user: infUser1._id,
    creatorType: 'influencer',
    displayName: 'Maya Lin',
    headline: 'Tech & Desk Setup Creator | Deep-Dive Audio & Gear Reviews',
    bio: 'I produce cinematic hardware reviews, desk setup transformations, and honest audio comparisons for remote creatives and engineers.',
    location: 'San Francisco, CA',
    expertise: ['Consumer Tech', 'Audio Gear', 'Short-Form Video'],
    categories: ['Tech & Gadgets', 'Consumer Tech', 'Lifestyle & Travel'],
    skills: ['YouTube Reviews', 'Instagram Reels', 'Product Photography', 'Audio Testing'],
    experienceYears: 4,
    expectedBudgetMin: 1200,
    expectedBudgetMax: 3500,
    openToAmbassador: true,
    ratingAverage: 4.9,
    ratingCount: 6,
    completedCollaborationsCount: 8,
    resume: {
      summary: '4+ years producing high-retention hardware reviews and creator workflow breakdowns.',
      experience: [
        {
          role: 'Lead Tech Creator',
          company: 'Maya Lin Studio',
          duration: '2022 - Present',
          description: 'Produced 120+ sponsored and editorial tech reviews across YouTube and Instagram.'
        }
      ],
      education: [{ degree: 'B.S. Media & Communication', institution: 'UC Berkeley', year: '2021' }],
      certifications: [{ name: 'YouTube Creator Academy Certified', issuer: 'YouTube', year: '2023' }],
      achievements: ['Featured in Tech Desk Spotlight 2025', '6.4% avg engagement across reels'],
      previousCollaborations: [
        {
          brandName: 'Keychron',
          campaignTitle: 'Q1 Pro Wireless Launch',
          role: 'Lead Reviewer',
          year: '2025',
          outcome: '94K organic views & 4.2% click-through rate (demo sample)'
        }
      ]
    },
    portfolioItems: [
      {
        title: 'Minimalist Creator Desk Upgrade',
        description: '3-part Instagram Reel + YouTube integration showcasing ergonomic gear.',
        brandName: 'NordicDesk',
        productName: 'AeroStand Pro',
        mediaType: 'image',
        mediaUrl: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800&auto=format&fit=crop',
        campaignResult: '82,000 views • 6.1% engagement (Demo Sample)',
        isDemoData: true
      }
    ],
    sampleAdVideos: [
      {
        title: '60s Studio Headphone Commercial Sample',
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop',
        brandName: 'Lumina Demo Cut',
        duration: '0:45',
        description: 'Sample product hook + B-roll + call to action.'
      }
    ],
    isDemoData: true
  });

  await SocialAccount.insertMany([
    {
      user: infUser1._id,
      platform: 'youtube',
      handle: 'MayaLinTech',
      profileUrl: 'https://www.youtube.com/@MayaLinTech',
      verificationStatus: 'demo_sample',
      dataSource: 'demo_sample',
      isDemoData: true,
      metrics: {
        followersOrSubscribers: 148000,
        totalViews: 9400000,
        engagementRate: 6.4,
        averageLikes: 6200,
        averageComments: 410,
        contentCategories: ['Tech Reviews', 'Creator Gear'],
        audienceDemographics: {
          topAgeRange: '25-34',
          topLocations: ['United States', 'Canada', 'United Kingdom'],
          genderSplitSummary: '58% Male / 42% Female'
        },
        lastSyncedAt: new Date()
      }
    },
    {
      user: infUser1._id,
      platform: 'instagram',
      handle: 'mayalintech',
      profileUrl: 'https://www.instagram.com/mayalintech',
      verificationStatus: 'demo_sample',
      dataSource: 'demo_sample',
      isDemoData: true,
      metrics: {
        followersOrSubscribers: 86500,
        totalViews: 3200000,
        engagementRate: 5.8,
        averageLikes: 4300,
        averageComments: 195,
        contentCategories: ['Desk Setups', 'Reels'],
        audienceDemographics: {
          topAgeRange: '18-34',
          topLocations: ['United States', 'Germany'],
          genderSplitSummary: '51% Male / 49% Female'
        },
        lastSyncedAt: new Date()
      }
    }
  ]);

  // 4. Freelancer Account
  const freeUser1 = await User.create({
    email: 'alex@motioncraft.dev',
    password: 'Password123!',
    role: 'freelancer',
    fullName: 'Alex Rivera',
    username: 'alex-rivera-studio',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop',
    coverImageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=1200&auto=format&fit=crop',
    isVerified: true,
    emailVerified: true,
    followersCount: 1,
    isDemoData: true
  });

  await CreatorProfile.create({
    user: freeUser1._id,
    creatorType: 'freelancer',
    displayName: 'Alex Rivera',
    headline: 'Commercial Video Editor, Colorist & UGC Ad Director',
    bio: 'Independent creative director & video editor specializing in high-converting launch films, UGC ad hooks, and sound design for consumer brands.',
    location: 'New York, NY',
    expertise: ['Commercial Video Editing', 'Motion Graphics', 'Ad Creative Strategy'],
    categories: ['Video Production', 'Consumer Tech', 'Health & Wellness'],
    skills: ['Video Editing', 'Motion Graphics', 'Color Grading', 'Ad Copywriting', 'Sound Design'],
    experienceYears: 6,
    expectedBudgetMin: 800,
    expectedBudgetMax: 2800,
    openToAmbassador: false,
    ratingAverage: 4.95,
    ratingCount: 11,
    completedCollaborationsCount: 14,
    resume: {
      summary: '6 years directing and editing performance-driven video campaigns for DTC startups.',
      experience: [
        {
          role: 'Senior Commercial Editor',
          company: 'FramePulse Creative',
          duration: '2020 - 2025',
          description: 'Edited 70+ product launch ads across social channels.'
        }
      ],
      education: [{ degree: 'B.F.A. Film & Television', institution: 'NYU Tisch', year: '2019' }],
      certifications: [{ name: 'DaVinci Resolve Certified Colorist', issuer: 'Blackmagic Design', year: '2022' }],
      achievements: ['2.8x average ROAS lift on client launch creatives (Demo Sample)'],
      previousCollaborations: [
        {
          brandName: 'Verve Botanicals',
          campaignTitle: 'Refillable Rituals Launch',
          role: 'Lead Video Editor',
          year: '2025',
          outcome: 'Delivered 6 social cutdowns in 10 days'
        }
      ]
    },
    portfolioItems: [
      {
        title: 'Botanical Skincare Launch Film',
        description: '30s hero commercial + 3 vertical social cutdowns with kinetic typography.',
        brandName: 'Verve Botanicals',
        productName: 'Cloud Dew Serum',
        mediaType: 'image',
        mediaUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop',
        campaignResult: 'Delivered 6 ad variants • 3.4% CTR (Demo Sample)',
        isDemoData: true
      }
    ],
    sampleAdVideos: [
      {
        title: 'Fast-Cut Product Launch Reel',
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=600&auto=format&fit=crop',
        brandName: 'MotionCraft Reel',
        duration: '0:30',
        description: 'High-energy commercial pacing and motion graphics.'
      }
    ],
    isDemoData: true
  });

  await SocialAccount.create({
    user: freeUser1._id,
    platform: 'reddit',
    handle: 'alexrivera_edit',
    profileUrl: 'https://www.reddit.com/user/alexrivera_edit',
    verificationStatus: 'demo_sample',
    dataSource: 'demo_sample',
    isDemoData: true,
    metrics: {
      followersOrSubscribers: 14200,
      totalViews: 680000,
      engagementRate: 7.2,
      averageLikes: 420,
      averageComments: 65,
      contentCategories: ['Video Editing', 'Filmmaking'],
      lastSyncedAt: new Date()
    }
  });

  // 5. Campaigns
  const camp1 = await Campaign.create({
    organization: org1._id,
    createdBy: orgUser1._id,
    title: 'Lumina Studio Pro ANC — Creator Ambassador Program',
    description:
      'Seeking tech, productivity, and music creators to become long-term brand ambassadors for our flagship spatial ANC headphones. Includes monthly retainer, early hardware drops, and affiliate revenue share.',
    collaborationType: 'brand_ambassador',
    targetRole: 'influencer',
    category: 'Tech & Gadgets',
    industry: 'Consumer Tech',
    requiredPlatforms: ['youtube', 'instagram'],
    requiredSkills: ['YouTube Reviews', 'Instagram Reels', 'Audio Testing'],
    requirements: 'Minimum 4% engagement rate, clean audio/video production quality, authentic storytelling.',
    deliverables: [
      '1 Dedicated YouTube integration or review',
      '2 Vertical Instagram Reels per month',
      'High-resolution product lifestyle stills'
    ],
    minFollowers: 25000,
    minEngagementRate: 3.5,
    budget: { min: 1500, max: 3500, currency: 'USD', compensationType: 'monthly' },
    duration: '3 Months Ambassador Term',
    deadline: new Date(Date.now() + 21 * 86400000),
    location: 'Remote (US / Canada)',
    isRemote: true,
    media: [
      {
        mediaType: 'image',
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop',
        caption: 'Lumina Studio Pro ANC'
      }
    ],
    status: 'open',
    applicationsCount: 1,
    isDemoData: true
  });

  const camp2 = await Campaign.create({
    organization: org2._id,
    createdBy: orgUser2._id,
    title: 'Cloud Dew Serum — Commercial Video & Motion Ad Pack',
    description:
      'Looking for an experienced freelance video editor and motion designer to craft a 30-second hero ad plus 4 vertical cutdowns from raw 4K studio footage.',
    collaborationType: 'brand_collaborator',
    targetRole: 'freelancer',
    category: 'Video Production',
    industry: 'Health & Wellness',
    requiredPlatforms: ['instagram'],
    requiredSkills: ['Video Editing', 'Motion Graphics', 'Color Grading'],
    requirements: 'Portfolio demonstrating clean beauty/skincare or DTC commercial pacing.',
    deliverables: [
      '1x 30s 16:9 Hero Commercial',
      '4x 15s 9:16 Social Ad Variants',
      'Project source files'
    ],
    minFollowers: 0,
    minEngagementRate: 0,
    budget: { min: 1200, max: 2400, currency: 'USD', compensationType: 'fixed' },
    duration: '2 Weeks Sprint',
    deadline: new Date(Date.now() + 14 * 86400000),
    location: 'Remote',
    isRemote: true,
    media: [
      {
        mediaType: 'image',
        url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=900&auto=format&fit=crop',
        caption: 'Cloud Dew Barrier Serum'
      }
    ],
    status: 'open',
    applicationsCount: 0,
    isDemoData: true
  });

  // 6. Seed Social Feed Posts across all categories
  await Post.insertMany([
    {
      author: orgUser1._id,
      authorRole: 'organization',
      postType: 'campaign_announcement',
      feedCategory: 'campaigns',
      title: 'Now Recruiting: Lumina Studio Pro Brand Ambassadors',
      content:
        'We just opened our Q1 Brand Ambassador cohort for tech & audio creators! Monthly retainers + early hardware access + full creative freedom. Apply directly via Campaigns.',
      media: [
        {
          mediaType: 'image',
          url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop'
        }
      ],
      tags: ['TechReviews', 'BrandAmbassador', 'AudioGear'],
      linkedCampaign: camp1._id,
      likes: [infUser1._id, freeUser1._id],
      likesCount: 2,
      comments: [
        {
          author: infUser1._id,
          content: 'Love the matte acoustic finish on the Studio Pro! Just submitted my application.'
        }
      ],
      commentsCount: 1,
      sharesCount: 3,
      isDemoData: true
    },
    {
      author: infUser1._id,
      authorRole: 'influencer',
      postType: 'portfolio_showcase',
      feedCategory: 'influencers',
      title: 'Behind the Scenes: 48-Hour ANC Acoustic Test',
      content:
        'Wrapped up a studio comparison of wireless creator headphones in noisy cafes and editing suites. Check out my latest sample ad reel on my profile!',
      media: [
        {
          mediaType: 'image',
          url: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=900&auto=format&fit=crop'
        }
      ],
      tags: ['CreatorWorkflow', 'TechSetup', 'DemoShowcase'],
      likes: [orgUser1._id],
      likesCount: 1,
      commentsCount: 0,
      sharesCount: 1,
      isDemoData: true
    },
    {
      author: freeUser1._id,
      authorRole: 'freelancer',
      postType: 'portfolio_showcase',
      feedCategory: 'freelancers',
      title: 'New Commercial Color Grade & Motion Pack for DTC Launches',
      content:
        'Available for 2-week ad creative sprints this month. Sharing a frame from our recent botanical serum commercial shoot — clean skin tones + tactile typography.',
      media: [
        {
          mediaType: 'image',
          url: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=900&auto=format&fit=crop'
        }
      ],
      tags: ['VideoEditor', 'MotionDesign', 'CommercialAds'],
      likes: [orgUser2._id, infUser1._id],
      likesCount: 2,
      commentsCount: 0,
      sharesCount: 2,
      isDemoData: true
    },
    {
      author: orgUser2._id,
      authorRole: 'organization',
      postType: 'product_promotion',
      feedCategory: 'organizations',
      title: 'Introducing Cloud Dew Barrier Serum in 100% Refillable Glass',
      content:
        'Our cleanest hydration formula yet launches next month. Looking forward to collaborating with wellness storytellers and commercial editors.',
      media: [
        {
          mediaType: 'image',
          url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=900&auto=format&fit=crop'
        }
      ],
      tags: ['CleanBeauty', 'SustainablePackaging', 'Launch'],
      linkedCampaign: camp2._id,
      likes: [freeUser1._id],
      likesCount: 1,
      commentsCount: 0,
      sharesCount: 1,
      isDemoData: true
    }
  ]);

  // 7. Follow relationships
  await Follow.insertMany([
    { follower: infUser1._id, following: orgUser1._id },
    { follower: freeUser1._id, following: orgUser1._id },
    { follower: freeUser1._id, following: orgUser2._id },
    { follower: orgUser1._id, following: infUser1._id },
    { follower: orgUser2._id, following: freeUser1._id }
  ]);

  // 8. Sample Application & Active Collaboration + Private Room
  const app1 = await Application.create({
    campaign: camp1._id,
    organization: org1._id,
    applicant: infUser1._id,
    applicantRole: 'influencer',
    creatorProfile: infProfile1._id,
    collaborationType: 'brand_ambassador',
    type: 'application',
    coverMessage:
      'Hi Lumina team! I specialize in spatial audio & creator workflow hardware reviews and would love to represent Studio Pro ANC across my YouTube and Instagram channels.',
    expectedCompensation: { amount: 2200, currency: 'USD', notes: 'Monthly ambassador retainer' },
    sampleVideoUrl: infProfile1.sampleAdVideos[0].url,
    portfolioLinks: ['https://www.youtube.com/@MayaLinTech'],
    status: 'Collaboration Active',
    statusHistory: [
      { status: 'Pending', changedBy: infUser1._id, note: 'Application submitted' },
      { status: 'Shortlisted', changedBy: orgUser1._id, note: 'Strong engagement & audio niche fit' },
      { status: 'Collaboration Active', changedBy: orgUser1._id, note: 'Ambassador partnership confirmed' }
    ]
  });

  const conv1 = await Conversation.create({
    participants: [orgUser1._id, infUser1._id],
    application: app1._id,
    title: 'Lumina Studio Pro ANC — Ambassador Room',
    roomType: 'collaboration',
    lastMessage: {
      content: 'Welcome aboard Maya! Your Studio Pro sample kit ships tomorrow morning.',
      sender: orgUser1._id,
      createdAt: new Date()
    }
  });

  const collab1 = await Collaboration.create({
    campaign: camp1._id,
    application: app1._id,
    organization: org1._id,
    organizationUser: orgUser1._id,
    creatorUser: infUser1._id,
    collaborationType: 'brand_ambassador',
    title: camp1.title,
    agreedCompensation: { amount: 2200, currency: 'USD' },
    status: 'active',
    deliverables: [
      { title: 'YouTube Review Integration', status: 'submitted', proofUrl: 'https://youtube.com/@MayaLinTech' },
      { title: '2x Instagram Reels', status: 'pending', proofUrl: '' }
    ],
    conversation: conv1._id
  });

  conv1.collaboration = collab1._id;
  await conv1.save();

  await Message.insertMany([
    {
      conversation: conv1._id,
      sender: orgUser1._id,
      content: 'Welcome aboard Maya! Your Studio Pro sample kit ships tomorrow morning.',
      readBy: [{ user: orgUser1._id }, { user: infUser1._id }]
    },
    {
      conversation: conv1._id,
      sender: infUser1._id,
      content: 'Thank you! Excited to test the spatial ANC in studio and share our storyboard.',
      readBy: [{ user: infUser1._id }]
    }
  ]);

  return { seeded: true, adminEmail: adminUser.email };
}

module.exports = { seedDevelopmentData };

