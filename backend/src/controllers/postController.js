const Post = require('../models/Post');
const Follow = require('../models/Follow');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { buildUploadedFileUrl, inferMediaType } = require('../services/storageService');

exports.getFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { category, q, authorId } = req.query;

  const filter = { moderationStatus: 'approved' };

  if (authorId) {
    filter.author = authorId;
  } else if (category === 'organizations') {
    filter.feedCategory = 'organizations';
  } else if (category === 'influencers') {
    filter.feedCategory = 'influencers';
  } else if (category === 'freelancers') {
    filter.feedCategory = 'freelancers';
  } else if (category === 'campaigns') {
    filter.feedCategory = 'campaigns';
  } else if (category === 'following' && req.user) {
    const followingDocs = await Follow.find({ follower: req.user._id }).select('following').lean();
    const ids = followingDocs.map((f) => f.following);
    filter.author = { $in: ids };
  }

  if (q) {
    filter.$or = [
      { title: new RegExp(q, 'i') },
      { content: new RegExp(q, 'i') },
      { tags: { $in: [new RegExp(q, 'i')] } }
    ];
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .populate('author', 'fullName avatarUrl role isVerified username')
      .populate('comments.author', 'fullName avatarUrl role isVerified')
      .populate('linkedCampaign', 'title collaborationType budget status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter)
  ]);

  let followingSet = new Set();
  if (req.user) {
    const follows = await Follow.find({ follower: req.user._id }).select('following').lean();
    followingSet = new Set(follows.map((f) => f.following.toString()));
  }

  const enriched = posts.map((post) => ({
    ...post,
    isLiked: req.user
      ? (post.likes || []).some((id) => id.toString() === req.user._id.toString())
      : false,
    isFollowingAuthor: post.author
      ? followingSet.has(post.author._id.toString())
      : false
  }));

  res.json({
    success: true,
    data: enriched,
    meta: buildMeta(total, page, limit)
  });
});

exports.createPost = asyncHandler(async (req, res) => {
  const { title, content, postType, feedCategory, tags, mediaUrl, mediaType, linkedCampaign } =
    req.body;

  const roleToFeedCategory = {
    organization: 'organizations',
    influencer: 'influencers',
    freelancer: 'freelancers',
    admin: 'organizations'
  };

  let resolvedCategory = feedCategory || roleToFeedCategory[req.user.role] || 'organizations';
  if (postType === 'campaign_announcement') {
    resolvedCategory = 'campaigns';
  }

  const media = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      media.push({
        mediaType: inferMediaType(file.mimetype) === 'video' ? 'video' : 'image',
        url: buildUploadedFileUrl(req, file)
      });
    }
  }
  if (mediaUrl) {
    media.push({
      mediaType: mediaType === 'video' ? 'video' : 'image',
      url: mediaUrl
    });
  }

  let parsedTags = [];
  if (Array.isArray(tags)) {
    parsedTags = tags;
  } else if (typeof tags === 'string' && tags.trim()) {
    parsedTags = tags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);
  }

  const post = await Post.create({
    author: req.user._id,
    authorRole: req.user.role,
    postType: postType || (media[0]?.mediaType === 'video' ? 'video' : media.length ? 'image' : 'text'),
    feedCategory: resolvedCategory,
    title: title || '',
    content,
    media,
    tags: parsedTags,
    linkedCampaign: linkedCampaign || null
  });

  const populated = await Post.findById(post._id)
    .populate('author', 'fullName avatarUrl role isVerified username')
    .populate('linkedCampaign', 'title collaborationType budget status')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Post published successfully.',
    data: { ...populated, isLiked: false, isFollowingAuthor: false }
  });
});

exports.toggleLike = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.moderationStatus === 'removed') {
    throw new ApiError(404, 'Post not found.');
  }

  const userId = req.user._id.toString();
  const alreadyLiked = post.likes.some((id) => id.toString() === userId);

  if (alreadyLiked) {
    post.likes = post.likes.filter((id) => id.toString() !== userId);
  } else {
    post.likes.push(req.user._id);
    await createNotification({
      recipient: post.author,
      sender: req.user._id,
      type: 'post_like',
      title: 'New Post Like',
      message: `${req.user.fullName} liked your post.`,
      link: `/feed`
    });
  }

  post.likesCount = post.likes.length;
  await post.save();

  res.json({
    success: true,
    data: {
      liked: !alreadyLiked,
      likesCount: post.likesCount
    }
  });
});

exports.addComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.moderationStatus === 'removed') {
    throw new ApiError(404, 'Post not found.');
  }

  post.comments.push({
    author: req.user._id,
    content: req.body.content
  });
  post.commentsCount = post.comments.length;
  await post.save();

  await createNotification({
    recipient: post.author,
    sender: req.user._id,
    type: 'post_comment',
    title: 'New Comment',
    message: `${req.user.fullName} commented on your post: "${req.body.content.slice(0, 60)}"`,
    link: `/feed`
  });

  const updated = await Post.findById(post._id)
    .populate('comments.author', 'fullName avatarUrl role isVerified')
    .select('comments commentsCount');

  res.status(201).json({
    success: true,
    data: {
      comments: updated.comments,
      commentsCount: updated.commentsCount
    }
  });
});

exports.sharePost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $inc: { sharesCount: 1 } },
    { new: true }
  );
  if (!post) throw new ApiError(404, 'Post not found.');

  res.json({
    success: true,
    data: { sharesCount: post.sharesCount }
  });
});

exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Post not found.');

  if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this post.');
  }

  await post.deleteOne();
  res.json({
    success: true,
    message: 'Post deleted.'
  });
});

exports.toggleFollow = asyncHandler(async (req, res) => {
  const targetUserId = req.params.userId;
  if (targetUserId === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot follow yourself.');
  }

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) throw new ApiError(404, 'User not found.');

  const existing = await Follow.findOne({
    follower: req.user._id,
    following: targetUserId
  });

  let following = false;
  if (existing) {
    await existing.deleteOne();
    await Promise.all([
      User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: -1 } }),
      User.findByIdAndUpdate(targetUserId, { $inc: { followersCount: -1 } })
    ]);
  } else {
    await Follow.create({ follower: req.user._id, following: targetUserId });
    following = true;
    await Promise.all([
      User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: 1 } }),
      User.findByIdAndUpdate(targetUserId, { $inc: { followersCount: 1 } })
    ]);
    await createNotification({
      recipient: targetUserId,
      sender: req.user._id,
      type: 'new_follower',
      title: 'New Follower',
      message: `${req.user.fullName} started following you.`,
      link: `/explore`
    });
  }

  const refreshed = await User.findById(targetUserId).select('followersCount');
  res.json({
    success: true,
    data: {
      following,
      followersCount: Math.max(0, refreshed.followersCount)
    }
  });
});

