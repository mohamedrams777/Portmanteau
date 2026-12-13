const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    collaborationType: {
      type: String,
      enum: ['brand_ambassador', 'brand_collaborator'],
      required: true,
      index: true
    },
    targetRole: {
      type: String,
      enum: ['influencer', 'freelancer', 'both'],
      default: 'both',
      index: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    industry: {
      type: String,
      default: '',
      index: true
    },
    requiredPlatforms: [
      {
        type: String,
        enum: ['instagram', 'youtube', 'reddit']
      }
    ],
    requiredSkills: [{ type: String, trim: true, index: true }],
    requirements: {
      type: String,
      default: ''
    },
    deliverables: [{ type: String, trim: true }],
    minFollowers: {
      type: Number,
      default: 0
    },
    minEngagementRate: {
      type: Number,
      default: 0
    },
    budget: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
      compensationType: {
        type: String,
        enum: ['fixed', 'monthly', 'commission', 'product_plus_fee'],
        default: 'fixed'
      }
    },
    duration: {
      type: String,
      default: '4 weeks'
    },
    startDate: { type: Date },
    deadline: { type: Date, index: true },
    location: { type: String, default: 'Remote' },
    isRemote: { type: Boolean, default: true },
    media: [
      {
        mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
        url: { type: String, required: true },
        caption: { type: String, default: '' }
      }
    ],
    status: {
      type: String,
      enum: ['draft', 'open', 'paused', 'closed', 'completed'],
      default: 'open',
      index: true
    },
    applicationsCount: {
      type: Number,
      default: 0
    },
    isDemoData: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

campaignSchema.index({ title: 'text', description: 'text', category: 'text', requiredSkills: 'text' });

module.exports = mongoose.model('Campaign', campaignSchema);

