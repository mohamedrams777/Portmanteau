const mongoose = require('mongoose');

const APPLICATION_STATUSES = [
  'Pending',
  'Under Review',
  'Shortlisted',
  'Accepted',
  'Rejected',
  'Withdrawn',
  'Collaboration Active',
  'Completed'
];

const applicationSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    applicantRole: {
      type: String,
      enum: ['influencer', 'freelancer'],
      required: true
    },
    creatorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CreatorProfile',
      default: null
    },
    collaborationType: {
      type: String,
      enum: ['brand_ambassador', 'brand_collaborator'],
      required: true
    },
    type: {
      type: String,
      enum: ['application', 'invitation'],
      default: 'application',
      index: true
    },
    coverMessage: {
      type: String,
      required: true,
      maxlength: 3000
    },
    expectedCompensation: {
      amount: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' },
      notes: { type: String, default: '' }
    },
    resumeUrl: { type: String, default: '' },
    sampleVideoUrl: { type: String, default: '' },
    portfolioLinks: [{ type: String }],
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Pending',
      index: true
    },
    statusHistory: [
      {
        status: { type: String, enum: APPLICATION_STATUSES },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now }
      }
    ],
    organizationNotes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

applicationSchema.index({ campaign: 1, applicant: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;

