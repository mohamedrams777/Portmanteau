const Organization = require('../models/Organization');
const Campaign = require('../models/Campaign');
const Collaboration = require('../models/Collaboration');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');

exports.listOrganizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { q, industry, category, verified } = req.query;

  const filter = {};
  if (industry) filter.industry = new RegExp(industry, 'i');
  if (category) filter.businessCategory = new RegExp(category, 'i');
  if (verified === 'true') filter.isVerified = true;
  if (q) {
    filter.$or = [
      { name: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { industry: new RegExp(q, 'i') },
      { businessCategory: new RegExp(q, 'i') }
    ];
  }

  const [items, total] = await Promise.all([
    Organization.find(filter)
      .populate('user', 'fullName avatarUrl isVerified followersCount status')
      .sort({ isVerified: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Organization.countDocuments(filter)
  ]);

  const activeItems = items.filter((org) => org.user && org.user.status === 'active');

  res.json({
    success: true,
    data: activeItems,
    meta: buildMeta(total, page, limit)
  });
});

exports.getOrganization = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let org = await Organization.findById(id).populate(
    'user',
    'fullName email avatarUrl coverImageUrl isVerified followersCount followingCount status'
  );
  if (!org) {
    org = await Organization.findOne({ user: id }).populate(
      'user',
      'fullName email avatarUrl coverImageUrl isVerified followersCount followingCount status'
    );
  }
  if (!org) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const [activeCampaigns, previousCampaigns, collaborations, posts, isFollowing] =
    await Promise.all([
      Campaign.find({ organization: org._id, status: 'open' }).sort({ createdAt: -1 }).lean(),
      Campaign.find({
        organization: org._id,
        status: { $in: ['completed', 'closed'] }
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Collaboration.find({ organization: org._id })
        .populate('creatorUser', 'fullName avatarUrl role isVerified')
        .sort({ createdAt: -1 })
        .lean(),
      Post.find({ author: org.user._id, moderationStatus: 'approved' })
        .populate('author', 'fullName avatarUrl role isVerified')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      req.user
        ? Follow.exists({ follower: req.user._id, following: org.user._id })
        : Promise.resolve(false)
    ]);

  const brandAmbassadors = collaborations.filter(
    (c) => c.collaborationType === 'brand_ambassador'
  );
  const collaborators = collaborations.filter(
    (c) => c.collaborationType === 'brand_collaborator'
  );

  res.json({
    success: true,
    data: {
      organization: org,
      activeCampaigns,
      previousCampaigns,
      brandAmbassadors,
      collaborators,
      posts,
      isFollowing: Boolean(isFollowing)
    }
  });
});

exports.updateMyOrganization = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id });
  if (!org) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const allowedFields = [
    'name',
    'tagline',
    'description',
    'industry',
    'businessCategory',
    'website',
    'contactEmail',
    'contactPhone',
    'location',
    'logoUrl',
    'coverImageUrl',
    'socialLinks',
    'productsAndServices'
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      org[field] = req.body[field];
    }
  }

  await org.save();

  if (req.body.logoUrl) {
    req.user.avatarUrl = req.body.logoUrl;
    await req.user.save();
  }

  res.json({
    success: true,
    message: 'Organization profile updated successfully.',
    data: org
  });
});

exports.addProduct = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id });
  if (!org) throw new ApiError(404, 'Organization profile not found.');

  org.productsAndServices.push(req.body);
  await org.save();

  res.status(201).json({
    success: true,
    message: 'Product/service added.',
    data: org.productsAndServices
  });
});

exports.removeProduct = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id });
  if (!org) throw new ApiError(404, 'Organization profile not found.');

  org.productsAndServices = org.productsAndServices.filter(
    (item) => item._id.toString() !== req.params.productId
  );
  await org.save();

  res.json({
    success: true,
    message: 'Product/service removed.',
    data: org.productsAndServices
  });
});

