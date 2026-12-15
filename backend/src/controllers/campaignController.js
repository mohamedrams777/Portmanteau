const Campaign = require('../models/Campaign');
const Organization = require('../models/Organization');
const Application = require('../models/Application');
const Post = require('../models/Post');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');
const { getRecommendedCreatorsForCampaign } = require('../services/recommendationService');

exports.listCampaigns = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const {
    q,
    category,
    industry,
    collaborationType,
    targetRole,
    platform,
    minBudget,
    maxBudget,
    status
  } = req.query;

  const filter = {};
  filter.status = status || 'open';

  if (category) filter.category = new RegExp(category, 'i');
  if (industry) filter.industry = new RegExp(industry, 'i');
  if (collaborationType) filter.collaborationType = collaborationType;
  if (targetRole && targetRole !== 'all') {
    filter.targetRole = { $in: [targetRole, 'both'] };
  }
  if (platform) {
    filter.requiredPlatforms = { $in: [platform] };
  }
  if (minBudget) {
    filter['budget.max'] = { $gte: Number(minBudget) || 0 };
  }
  if (maxBudget) {
    filter['budget.min'] = { $lte: Number(maxBudget) };
  }
  if (q) {
    filter.$or = [
      { title: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { category: new RegExp(q, 'i') },
      { requiredSkills: { $in: [new RegExp(q, 'i')] } }
    ];
  }

  const [items, total] = await Promise.all([
    Campaign.find(filter)
      .populate('organization', 'name logoUrl industry location isVerified user')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Campaign.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: items,
    meta: buildMeta(total, page, limit)
  });
});

exports.getCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
    .populate('organization', 'name logoUrl description industry website location isVerified user')
    .lean();

  if (!campaign) {
    throw new ApiError(404, 'Campaign not found.');
  }

  let myApplication = null;
  let recommendedCreators = [];

  if (req.user) {
    if (req.user.role === 'influencer' || req.user.role === 'freelancer') {
      myApplication = await Application.findOne({
        campaign: campaign._id,
        applicant: req.user._id
      }).lean();
    } else if (
      req.user.role === 'organization' &&
      campaign.createdBy.toString() === req.user._id.toString()
    ) {
      recommendedCreators = await getRecommendedCreatorsForCampaign(campaign._id, 6);
    }
  }

  res.json({
    success: true,
    data: {
      campaign,
      myApplication,
      recommendedCreators
    }
  });
});

exports.createCampaign = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id });
  if (!org) {
    throw new ApiError(404, 'Organization profile required to publish campaigns.');
  }

  const campaign = await Campaign.create({
    ...req.body,
    organization: org._id,
    createdBy: req.user._id,
    industry: req.body.industry || org.industry
  });

  // Auto-announce campaign on the social feed if requested (default true)
  if (req.body.announceInFeed !== false) {
    await Post.create({
      author: req.user._id,
      authorRole: 'organization',
      postType: 'campaign_announcement',
      feedCategory: 'campaigns',
      title: campaign.title,
      content: `${org.name} launched a new ${
        campaign.collaborationType === 'brand_ambassador' ? 'Brand Ambassador' : 'Brand Collaboration'
      } opportunity: ${campaign.description.slice(0, 260)}`,
      media: (campaign.media || []).slice(0, 2),
      tags: [campaign.category, ...(campaign.requiredSkills || []).slice(0, 3)],
      linkedCampaign: campaign._id
    });
  }

  const populated = await Campaign.findById(campaign._id)
    .populate('organization', 'name logoUrl industry isVerified user')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Campaign published successfully.',
    data: populated
  });
});

exports.updateCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found.');

  if (campaign.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this campaign.');
  }

  Object.assign(campaign, req.body);
  await campaign.save();

  res.json({
    success: true,
    message: 'Campaign updated successfully.',
    data: campaign
  });
});

exports.deleteCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) throw new ApiError(404, 'Campaign not found.');

  if (campaign.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this campaign.');
  }

  await campaign.deleteOne();
  res.json({
    success: true,
    message: 'Campaign deleted.'
  });
});

exports.getMyCampaigns = asyncHandler(async (req, res) => {
  const campaigns = await Campaign.find({ createdBy: req.user._id })
    .populate('organization', 'name logoUrl isVerified')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: campaigns
  });
});

exports.getCampaignRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await getRecommendedCreatorsForCampaign(req.params.id, 10);
  res.json({
    success: true,
    data: recommendations
  });
});

