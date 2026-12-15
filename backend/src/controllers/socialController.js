const SocialAccount = require('../models/SocialAccount');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { fetchOfficialSocialMetrics } = require('../services/socialIntegrationService');

exports.getMySocialAccounts = asyncHandler(async (req, res) => {
  const accounts = await SocialAccount.find({ user: req.user._id }).sort({ platform: 1 });
  res.json({
    success: true,
    data: accounts
  });
});

exports.connectSocialAccount = asyncHandler(async (req, res) => {
  const { platform, handle, profileUrl } = req.body;
  if (!['instagram', 'youtube', 'reddit'].includes(platform)) {
    throw new ApiError(400, 'Platform must be instagram, youtube, or reddit.');
  }
  if (!handle) {
    throw new ApiError(400, 'Account handle is required.');
  }

  const cleanHandle = handle.replace(/^@/, '').trim();
  const defaultUrls = {
    instagram: `https://www.instagram.com/${cleanHandle}`,
    youtube: `https://www.youtube.com/@${cleanHandle}`,
    reddit: `https://www.reddit.com/user/${cleanHandle}`
  };

  const syncResult = await fetchOfficialSocialMetrics(platform, cleanHandle);

  const account = await SocialAccount.findOneAndUpdate(
    { user: req.user._id, platform },
    {
      user: req.user._id,
      platform,
      handle: cleanHandle,
      profileUrl: profileUrl || syncResult.profileUrl || defaultUrls[platform],
      externalId: syncResult.externalId || '',
      verificationStatus: syncResult.verificationStatus,
      dataSource: syncResult.dataSource,
      isDemoData: false,
      metrics: syncResult.metrics || {
        followersOrSubscribers: null,
        totalViews: null,
        engagementRate: null,
        averageLikes: null,
        averageComments: null,
        contentCategories: [],
        lastSyncedAt: null
      }
    },
    { upsert: true, new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: syncResult.note,
    data: account
  });
});

exports.removeSocialAccount = asyncHandler(async (req, res) => {
  const { platform } = req.params;
  await SocialAccount.findOneAndDelete({ user: req.user._id, platform });
  res.json({
    success: true,
    message: `${platform} account disconnected.`
  });
});

