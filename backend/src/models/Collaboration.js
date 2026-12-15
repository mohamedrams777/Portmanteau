const mongoose = require('mongoose');

const collaborationSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      unique: true
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    organizationUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    creatorUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    collaborationType: {
      type: String,
      enum: ['brand_ambassador', 'brand_collaborator'],
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true
    },
    agreedCompensation: {
      amount: { type: Number, default: 0 },
      currency: { type: String, default: 'USD' }
    },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
      index: true
    },
    deliverables: [
      {
        title: { type: String, required: true },
        status: { type: String, enum: ['pending', 'submitted', 'approved'], default: 'pending' },
        proofUrl: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now }
      }
    ],
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Collaboration', collaborationSchema);

