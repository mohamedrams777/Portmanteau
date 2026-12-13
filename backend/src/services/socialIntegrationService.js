const env = require('../config/env');

/**
 * Fetches verified social statistics ONLY when official API credentials / public
 * official endpoints are available. Never fabricates follower or engagement metrics.
 */
async function fetchOfficialSocialMetrics(platform, handle) {
  const cleanHandle = (handle || '').replace(/^@/, '').trim();

  if (platform === 'youtube') {
    if (!env.socialApis.youtubeApiKey) {
      return {
        supported: true,
        connectedViaApi: false,
        dataSource: 'user_declared',
        verificationStatus: 'pending_oauth',
        note: 'YouTube Data API v3 key is not configured on the server. Profile link saved without fabricated metrics.',
        metrics: null
      };
    }
    try {
      const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(
        cleanHandle
      )}&key=${encodeURIComponent(env.socialApis.youtubeApiKey)}`;
      const resp = await fetch(url);
      if (!resp.ok) {
        throw new Error(`YouTube API returned ${resp.status}`);
      }
      const data = await resp.json();
      const channel = data.items && data.items[0];
      if (!channel) {
        return {
          supported: true,
          connectedViaApi: false,
          dataSource: 'user_declared',
          verificationStatus: 'unverified',
          note: 'No YouTube channel matched that handle.',
          metrics: null
        };
      }
      const stats = channel.statistics || {};
      return {
        supported: true,
        connectedViaApi: true,
        dataSource: 'official_api',
        verificationStatus: 'verified_api',
        externalId: channel.id,
        profileUrl: `https://www.youtube.com/@${cleanHandle}`,
        note: 'Synced directly from YouTube Data API v3.',
        metrics: {
          followersOrSubscribers: Number(stats.subscriberCount) || 0,
          totalViews: Number(stats.viewCount) || 0,
          engagementRate: null,
          averageLikes: null,
          averageComments: null,
          contentCategories: [],
          lastSyncedAt: new Date()
        }
      };
    } catch (err) {
      return {
        supported: true,
        connectedViaApi: false,
        dataSource: 'user_declared',
        verificationStatus: 'unverified',
        note: `Could not reach YouTube API: ${err.message}. Metrics were not fabricated.`,
        metrics: null
      };
    }
  }

  if (platform === 'reddit') {
    if (!env.socialApis.redditClientId || !env.socialApis.redditClientSecret) {
      return {
        supported: true,
        connectedViaApi: false,
        dataSource: 'user_declared',
        verificationStatus: 'pending_oauth',
        note: 'Reddit OAuth credentials are not configured on the server. Profile link saved without fabricated metrics.',
        metrics: null
      };
    }
    return {
      supported: true,
      connectedViaApi: false,
      dataSource: 'user_declared',
      verificationStatus: 'pending_oauth',
      note: 'Complete Reddit OAuth authorization in your account settings to sync verified karma & activity.',
      metrics: null
    };
  }

  if (platform === 'instagram') {
    if (!env.socialApis.instagramClientId || !env.socialApis.instagramClientSecret) {
      return {
        supported: true,
        connectedViaApi: false,
        dataSource: 'user_declared',
        verificationStatus: 'pending_oauth',
        note: 'Instagram Graph API credentials are not configured on the server. Profile link saved without fabricated metrics.',
        metrics: null
      };
    }
    return {
      supported: true,
      connectedViaApi: false,
      dataSource: 'user_declared',
      verificationStatus: 'pending_oauth',
      note: 'Complete Meta Instagram OAuth to sync verified reach and engagement metrics.',
      metrics: null
    };
  }

  return {
    supported: false,
    connectedViaApi: false,
    dataSource: 'user_declared',
    verificationStatus: 'unverified',
    note: 'Unsupported social platform.',
    metrics: null
  };
}

module.exports = { fetchOfficialSocialMetrics };

