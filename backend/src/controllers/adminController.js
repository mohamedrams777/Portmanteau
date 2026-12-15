const User = require('../models/User');
const Organization = require('../models/Organization');
const Post = require('../models/Post');
const Campaign = require('../models/Campaign');
const Application = require('../models/Application');
const Collaboration = require('../models/Collaboration');
const Report = require('../models/Report');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.getPlatformStats = asyncHandler(async (req, res) => {
  const [
    usersByRole,
    totalPosts,
    totalCampaigns,
    openCampaigns,
    totalApplications,
    activeCollaborations,
    openReports,
    pendingOrgs
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Post.countDocuments(),
    Campaign.countDocuments(),
    Campaign.countDocuments({ status: 'open' }),
    Application.countDocuments(),
    Collaboration.countDocuments({ status: 'active' }),
    Report.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    Organization.countDocuments({ verificationStatus: 'pending' })
  ]);

  res.json({
    success: true,
    data: {
      usersByRole,
      totalPosts,
      totalCampaigns,
      openCampaigns,
      totalApplications,
      activeCollaborations,
      openReports,
      pendingOrgs
    }
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { role, status, q } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) {
    filter.$or = [
      { fullName: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') }
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, data: users });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended'].includes(status)) {
    throw new ApiError(400, 'Status must be active or suspended.');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!user) throw new ApiError(404, 'User not found.');
  res.json({ success: true, message: `User ${status}.`, data: user });
});

exports.listOrganizationsAdmin = asyncHandler(async (req, res) => {
  const orgs = await Organization.find()
    .populate('user', 'fullName email status')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: orgs });
});

exports.verifyOrganization = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.body;
  if (!['verified', 'rejected', 'pending'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid verification status.');
  }
  const isVerified = verificationStatus === 'verified';
  const org = await Organization.findByIdAndUpdate(
    req.params.id,
    { verificationStatus, isVerified },
    { new: true }
  );
  if (!org) throw new ApiError(404, 'Organization not found.');

  await User.findByIdAndUpdate(org.user, { isVerified });
  res.json({ success: true, message: `Organization marked ${verificationStatus}.`, data: org });
});

exports.listReports = asyncHandler(async (req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'fullName email role')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: reports });
});

exports.createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details
  });
  res.status(201).json({
    success: true,
    message: 'Report submitted for administrator review.',
    data: report
  });
});

exports.resolveReport = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status, adminNote, resolvedBy: req.user._id },
    { new: true }
  );
  if (!report) throw new ApiError(404, 'Report not found.');
  res.json({ success: true, message: 'Report updated.', data: report });
});

exports.moderatePost = asyncHandler(async (req, res) => {
  const { moderationStatus } = req.body;
  if (!['approved', 'flagged', 'removed'].includes(moderationStatus)) {
    throw new ApiError(400, 'Invalid moderation status.');
  }
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { moderationStatus },
    { new: true }
  );
  if (!post) throw new ApiError(404, 'Post not found.');
  res.json({ success: true, message: `Post marked as ${moderationStatus}.`, data: post });
});

exports.listAllPostsAdmin = asyncHandler(async (req, res) => {
  const posts = await Post.find()
    .populate('author', 'fullName email role')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, data: posts });
});

exports.listAllCampaignsAdmin = asyncHandler(async (req, res) => {
  const campaigns = await Campaign.find()
    .populate('organization', 'name isVerified')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, data: campaigns });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, type, description } = req.body;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const category = await Category.create({ name, slug, type, description });
  res.status(201).json({ success: true, data: category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Category removed.' });
});

