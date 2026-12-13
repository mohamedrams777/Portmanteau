const CreatorProfile = require('../models/CreatorProfile');
const SocialAccount = require('../models/SocialAccount');
const Post = require('../models/Post');
const Review = require('../models/Review');
const Follow = require('../models/Follow');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');

exports.listCreators = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const {
    q,
    creatorType,
    category,
    skill,
    platform,
    minFollowers,
    minEngagement,
    minExperience,
    maxBudget,
    location
  } = req.query;

  const filter = {};
  if (creatorType && ['influencer', 'freelancer'].includes(creatorType)) {
    filter.creatorType = creatorType;
  }
  if (category) {
    filter.categories = { $in: [new RegExp(category, 'i')] };
  }
  if (skill) {
    filter.skills = { $in: [new RegExp(skill, 'i')] };
  }
  if (location) {
    filter.location = new RegExp(location, 'i');
  }
  if (minExperience) {
    filter.experienceYears = { $gte: Number(minExperience) || 0 };
  }
  if (maxBudget) {
    filter.expectedBudgetMin = { $lte: Number(maxBudget) };
  }
  if (q) {
    filter.$or = [
      { displayName: new RegExp(q, 'i') },
      { headline: new RegExp(q, 'i') },
      { bio: new RegExp(q, 'i') },
      { skills: { $in: [new RegExp(q, 'i')] } },
      { categories: { $in: [new RegExp(q, 'i')] } }
    ];
  }

  let creatorProfiles = await CreatorProfile.find(filter)
    .populate('user', 'fullName avatarUrl coverImageUrl isVerified followersCount status')
    .sort({ ratingAverage: -1, profileCompletion: -1, createdAt: -1 })
    .lean();

  creatorProfiles = creatorProfiles.filter((c) => c.user && c.user.status === 'active');

  const userIds = creatorProfiles.map((c) => c.user._id);
  const socialAccounts = await SocialAccount.find({ user: { $in: userIds } }).lean();
  const socialByUser = new Map();
  for (const sa of socialAccounts) {
    const uid = sa.user.toString();
    if (!socialByUser.has(uid)) socialByUser.set(uid, []);
    socialByUser.get(uid).push(sa);
  }

  let enriched = creatorProfiles.map((profile) => ({
    ...profile,
    socialAccounts: socialByUser.get(profile.user._id.toString()) || []
  }));

  if (platform) {
    enriched = enriched.filter((item) =>
      item.socialAccounts.some((sa) => sa.platform === platform)
    );
  }
  if (minFollowers) {
    const minF = Number(minFollowers) || 0;
    enriched = enriched.filter((item) =>
      item.socialAccounts.some((sa) => (sa.metrics?.followersOrSubscribers || 0) >= minF)
    );
  }
  if (minEngagement) {
    const minE = Number(minEngagement) || 0;
    enriched = enriched.filter((item) =>
      item.socialAccounts.some((sa) => (sa.metrics?.engagementRate || 0) >= minE)
    );
  }

  const total = enriched.length;
  const paged = enriched.slice(skip, skip + limit);

  res.json({
    success: true,
    data: paged,
    meta: buildMeta(total, page, limit)
  });
});

exports.getCreatorProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let profile = await CreatorProfile.findById(id).populate(
    'user',
    'fullName email avatarUrl coverImageUrl isVerified followersCount followingCount status privacySettings'
  );
  if (!profile) {
    profile = await CreatorProfile.findOne({ user: id }).populate(
      'user',
      'fullName email avatarUrl coverImageUrl isVerified followersCount followingCount status privacySettings'
    );
  }
  if (!profile) {
    throw new ApiError(404, 'Creator profile not found.');
  }

  const [socialAccounts, posts, reviews, isFollowing] = await Promise.all([
    SocialAccount.find({ user: profile.user._id }).lean(),
    Post.find({ author: profile.user._id, moderationStatus: 'approved' })
      .populate('author', 'fullName avatarUrl role isVerified')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
    Review.find({ reviewee: profile.user._id })
      .populate('reviewer', 'fullName avatarUrl role')
      .sort({ createdAt: -1 })
      .lean(),
    req.user
      ? Follow.exists({ follower: req.user._id, following: profile.user._id })
      : Promise.resolve(false)
  ]);

  res.json({
    success: true,
    data: {
      profile,
      socialAccounts,
      posts,
      reviews,
      isFollowing: Boolean(isFollowing)
    }
  });
});

exports.updateMyCreatorProfile = asyncHandler(async (req, res) => {
  const profile = await CreatorProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Creator profile not found.');
  }

  const allowedFields = [
    'displayName',
    'headline',
    'bio',
    'location',
    'contactPreferences',
    'expertise',
    'categories',
    'skills',
    'experienceYears',
    'expectedBudgetMin',
    'expectedBudgetMax',
    'currency',
    'openToAmbassador',
    'resume'
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  await profile.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: profile
  });
});

exports.addPortfolioItem = asyncHandler(async (req, res) => {
  const profile = await CreatorProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Creator profile not found.');

  profile.portfolioItems.unshift(req.body);
  await profile.save();

  res.status(201).json({
    success: true,
    message: 'Portfolio item added.',
    data: profile.portfolioItems
  });
});

exports.deletePortfolioItem = asyncHandler(async (req, res) => {
  const profile = await CreatorProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Creator profile not found.');

  profile.portfolioItems = profile.portfolioItems.filter(
    (item) => item._id.toString() !== req.params.itemId
  );
  await profile.save();

  res.json({
    success: true,
    message: 'Portfolio item removed.',
    data: profile.portfolioItems
  });
});

exports.addSampleVideo = asyncHandler(async (req, res) => {
  const profile = await CreatorProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Creator profile not found.');

  profile.sampleAdVideos.unshift(req.body);
  await profile.save();

  res.status(201).json({
    success: true,
    message: 'Sample promotional video added.',
    data: profile.sampleAdVideos
  });
});

exports.deleteSampleVideo = asyncHandler(async (req, res) => {
  const profile = await CreatorProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(404, 'Creator profile not found.');

  profile.sampleAdVideos = profile.sampleAdVideos.filter(
    (item) => item._id.toString() !== req.params.videoId
  );
  await profile.save();

  res.json({
    success: true,
    message: 'Sample video removed.',
    data: profile.sampleAdVideos
  });
});

