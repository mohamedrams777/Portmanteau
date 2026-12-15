const Organization = require('../models/Organization');
const CreatorProfile = require('../models/CreatorProfile');
const SocialAccount = require('../models/SocialAccount');
const Campaign = require('../models/Campaign');
const Application = require('../models/Application');
const Collaboration = require('../models/Collaboration');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');
const {
  getRecommendedCreatorsForCampaign,
  getRecommendedCampaignsForCreator
} = require('../services/recommendationService');

exports.getDashboard = asyncHandler(async (req, res) => {
  const role = req.user.role;

  if (role === 'organization') {
    const org = await Organization.findOne({ user: req.user._id }).lean();
    const campaigns = await Campaign.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).lean();
    const campaignIds = campaigns.map((c) => c._id);

    const [applications, collaborations] = await Promise.all([
      Application.find({ campaign: { $in: campaignIds } })
        .populate('campaign', 'title collaborationType')
        .populate('applicant', 'fullName avatarUrl role isVerified')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Collaboration.find({ organizationUser: req.user._id })
        .populate('creatorUser', 'fullName avatarUrl role isVerified')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    const openCampaign = campaigns.find((c) => c.status === 'open');
    const recommendedCreators = openCampaign
      ? await getRecommendedCreatorsForCampaign(openCampaign._id, 5)
      : [];

    return res.json({
      success: true,
      role: 'organization',
      data: {
        organization: org,
        stats: {
          totalCampaigns: campaigns.length,
          openCampaigns: campaigns.filter((c) => c.status === 'open').length,
          totalApplications: applications.length,
          activeCollaborations: collaborations.filter((c) => c.status === 'active').length,
          brandAmbassadors: collaborations.filter(
            (c) => c.collaborationType === 'brand_ambassador'
          ).length
        },
        campaigns,
        recentApplications: applications,
        collaborations,
        recommendedCreators
      }
    });
  }

  if (role === 'influencer' || role === 'freelancer') {
    const [profile, socialAccounts, applications, collaborations, recommendedCampaigns, orgs] =
      await Promise.all([
        CreatorProfile.findOne({ user: req.user._id }).lean(),
        SocialAccount.find({ user: req.user._id }).lean(),
        Application.find({ applicant: req.user._id })
          .populate('campaign', 'title collaborationType budget status')
          .populate('organization', 'name logoUrl isVerified')
          .sort({ createdAt: -1 })
          .lean(),
        Collaboration.find({ creatorUser: req.user._id })
          .populate('organization', 'name logoUrl')
          .sort({ createdAt: -1 })
          .lean(),
        getRecommendedCampaignsForCreator(req.user._id, role, 6),
        Organization.find({ isVerified: true }).limit(4).lean()
      ]);

    return res.json({
      success: true,
      role,
      data: {
        profile,
        socialAccounts,
        stats: {
          profileCompletion: profile?.profileCompletion || 20,
          totalApplications: applications.filter((a) => a.type === 'application').length,
          invitationsCount: applications.filter(
            (a) => a.type === 'invitation' && a.status === 'Pending'
          ).length,
          activeCollaborations: collaborations.filter((c) => c.status === 'active').length,
          completedCollaborations: profile?.completedCollaborationsCount || 0,
          portfolioCount: profile?.portfolioItems?.length || 0
        },
        recentApplications: applications.slice(0, 8),
        invitations: applications.filter((a) => a.type === 'invitation'),
        collaborations,
        recommendedCampaigns,
        recommendedOrganizations: orgs
      }
    });
  }

  return res.json({
    success: true,
    role,
    data: {}
  });
});

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ type: 1, name: 1 }).lean();
  res.json({
    success: true,
    data: categories
  });
});

