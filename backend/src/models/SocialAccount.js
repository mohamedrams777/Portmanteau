const mongoose = require('mongoose');

const socialAccountSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    platform: {
      type: String,
      enum: ['instagram', 'youtube', 'reddit'],
      required: true,
      index: true
    },
    handle: {
      type: String,
      required: true,
      trim: true
    },
    profileUrl: {
      type: String,
      required: true,
      trim: true
    },
    externalId: {
      type: String,
      default: ''
    },
    verificationStatus: {
      type: String,
      enum: ['verified_api', 'pending_oauth', 'unverified', 'demo_sample'],
      default: 'unverified'
    },
    dataSource: {
      type: String,
      enum: ['official_api', 'demo_sample', 'user_declared'],
      default: 'user_declared'
    },
    isDemoData: {
      type: Boolean,
      default: false
    },
    metrics: {
      followersOrSubscribers: { type: Number, default: null },
      totalViews: { type: Number, default: null },
      engagementRate: { type: Number, default: null },
      averageLikes: { type: Number, default: null },
      averageComments: { type: Number, default: null },
      contentCategories: [{ type: String }],
      audienceDemographics: {
        topAgeRange: { type: String, default: '' },
        topLocations: [{ type: String }],
        genderSplitSummary: { type: String, default: '' }
      },
      lastSyncedAt: { type: Date, default: null }
    },
    accessToken: {
      type: String,
      select: false
    }
  },
  { timestamps: true }
);

socialAccountSchema.index({ user: 1, platform: 1 }, { unique: true });

module.exports = mongoose.model('SocialAccount', socialAccountSchema);

