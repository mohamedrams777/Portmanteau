const CreatorProfile = require('../models/CreatorProfile');
const SocialAccount = require('../models/SocialAccount');
const Campaign = require('../models/Campaign');

function normalizeSet(arr = []) {
  return new Set(arr.map((item) => String(item).toLowerCase().trim()).filter(Boolean));
}

/**
 * Multi-factor creator recommendation score for a campaign.
 * Deliberately does NOT rank creators solely by follower counts:
 * - Category / niche relevance (30 pts)
 * - Skill & expertise match (25 pts)
 * - Platform fit & engagement quality (20 pts)
 * - Experience, portfolio & past collaboration ratings (15 pts)
 * - Budget compatibility (10 pts)
 */
function scoreCreatorForCampaign(creator, socialAccounts, campaign) {
  let score = 0;
  const matchReasons = [];

  // Role compatibility
  if (campaign.targetRole !== 'both' && creator.creatorType !== campaign.targetRole) {
    return { score: 0, matchReasons: [] };
  }

  const creatorCategories = normalizeSet([
    ...(creator.categories || []),
    ...(creator.expertise || [])
  ]);
  const creatorSkills = normalizeSet(creator.skills || []);
  const campaignCategory = (campaign.category || '').toLowerCase().trim();
  const campaignIndustry = (campaign.industry || '').toLowerCase().trim();
  const campaignSkills = normalizeSet(campaign.requiredSkills || []);

  // 1. Category / Niche Relevance (up to 30 pts)
  let nichePts = 0;
  if (campaignCategory && creatorCategories.has(campaignCategory)) {
    nichePts += 22;
    matchReasons.push(`Matches ${campaign.category} niche`);
  } else if (
    campaignCategory &&
    [...creatorCategories].some((c) => c.includes(campaignCategory) || campaignCategory.includes(c))
  ) {
    nichePts += 14;
    matchReasons.push(`Related category expertise`);
  }
  if (campaignIndustry && creatorCategories.has(campaignIndustry)) {
    nichePts += 8;
  }
  score += Math.min(30, nichePts);

  // 2. Skills Match (up to 25 pts)
  if (campaignSkills.size > 0) {
    let matchedSkills = 0;
    for (const reqSkill of campaignSkills) {
      if (
        creatorSkills.has(reqSkill) ||
        [...creatorSkills].some((s) => s.includes(reqSkill) || reqSkill.includes(s))
      ) {
        matchedSkills += 1;
      }
    }
    const skillRatio = matchedSkills / campaignSkills.size;
    const skillPts = Math.round(skillRatio * 25);
    score += skillPts;
    if (matchedSkills > 0) {
      matchReasons.push(`${matchedSkills}/${campaignSkills.size} required skills matched`);
    }
  } else {
    score += 15;
  }

  // 3. Platform Fit & Engagement Quality (up to 20 pts — NOT follower-count only)
  const reqPlatforms = normalizeSet(campaign.requiredPlatforms || []);
  const creatorPlatforms = new Set(socialAccounts.map((sa) => sa.platform));
  let platformPts = 0;
  if (reqPlatforms.size > 0) {
    let matchedPlatforms = 0;
    for (const p of reqPlatforms) {
      if (creatorPlatforms.has(p)) matchedPlatforms += 1;
    }
    platformPts += Math.round((matchedPlatforms / reqPlatforms.size) * 10);
    if (matchedPlatforms > 0) {
      matchReasons.push(`Active on required platform(s)`);
    }
  } else {
    platformPts += 6;
  }

  const bestEngagement = socialAccounts.reduce(
    (max, sa) => Math.max(max, Number(sa.metrics?.engagementRate) || 0),
    0
  );
  const maxFollowers = socialAccounts.reduce(
    (max, sa) => Math.max(max, Number(sa.metrics?.followersOrSubscribers) || 0),
    0
  );
  if (bestEngagement >= (campaign.minEngagementRate || 0) && bestEngagement > 0) {
    const engagementBonus = Math.min(10, Math.round(bestEngagement * 1.5));
    platformPts += engagementBonus;
    matchReasons.push(`${bestEngagement.toFixed(1)}% engagement rate`);
  } else if (maxFollowers >= (campaign.minFollowers || 0) && (campaign.minFollowers || 0) > 0) {
    platformPts += 5;
  }
  score += Math.min(20, platformPts);

  // 4. Experience, Portfolio & Collaboration Track Record (up to 15 pts)
  let trackPts = 0;
  if ((creator.portfolioItems || []).length > 0) trackPts += 5;
  if ((creator.sampleAdVideos || []).length > 0) trackPts += 4;
  if ((creator.experienceYears || 0) >= 2) trackPts += 3;
  if ((creator.ratingAverage || 0) >= 4) {
    trackPts += 3;
    matchReasons.push(`${creator.ratingAverage.toFixed(1)}/5 partner rating`);
  }
  score += Math.min(15, trackPts);

  // 5. Budget Compatibility (up to 10 pts)
  const campMax = Number(campaign.budget?.max) || 0;
  const creatorMin = Number(creator.expectedBudgetMin) || 0;
  if (campMax > 0 && creatorMin > 0) {
    if (creatorMin <= campMax) {
      score += 10;
      matchReasons.push('Budget aligned');
    } else if (creatorMin <= campMax * 1.25) {
      score += 5;
    }
  } else {
    score += 7;
  }

  return {
    score: Math.min(100, score),
    matchReasons: matchReasons.slice(0, 4)
  };
}

async function getRecommendedCreatorsForCampaign(campaignId, limit = 8) {
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) return [];

  const profileQuery = {};
  if (campaign.targetRole !== 'both') {
    profileQuery.creatorType = campaign.targetRole;
  }

  const creators = await CreatorProfile.find(profileQuery)
    .populate('user', 'fullName avatarUrl isVerified status followersCount')
    .lean();

  const activeCreators = creators.filter((c) => c.user && c.user.status === 'active');
  const userIds = activeCreators.map((c) => c.user._id);
  const socialAccounts = await SocialAccount.find({ user: { $in: userIds } }).lean();
  const socialByUser = new Map();
  for (const sa of socialAccounts) {
    const uid = sa.user.toString();
    if (!socialByUser.has(uid)) socialByUser.set(uid, []);
    socialByUser.get(uid).push(sa);
  }

  const scored = activeCreators
    .map((creator) => {
      const accounts = socialByUser.get(creator.user._id.toString()) || [];
      const { score, matchReasons } = scoreCreatorForCampaign(creator, accounts, campaign);
      return {
        creator,
        socialAccounts: accounts,
        matchScore: score,
        matchReasons
      };
    })
    .filter((item) => item.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);

  return scored;
}

async function getRecommendedCampaignsForCreator(userId, creatorRole, limit = 8) {
  const creator = await CreatorProfile.findOne({ user: userId }).lean();
  const socialAccounts = await SocialAccount.find({ user: userId }).lean();
  const openCampaigns = await Campaign.find({
    status: 'open',
    targetRole: { $in: [creatorRole, 'both'] }
  })
    .populate('organization', 'name logoUrl industry isVerified location')
    .lean();

  if (!creator) {
    return openCampaigns.slice(0, limit).map((campaign) => ({
      campaign,
      matchScore: 50,
      matchReasons: ['Open opportunity matching your account role']
    }));
  }

  const scored = openCampaigns
    .map((campaign) => {
      const { score, matchReasons } = scoreCreatorForCampaign(creator, socialAccounts, campaign);
      return {
        campaign,
        matchScore: score,
        matchReasons
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);

  return scored;
}

module.exports = {
  scoreCreatorForCampaign,
  getRecommendedCreatorsForCampaign,
  getRecommendedCampaignsForCreator
};

