const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    url: { type: String, default: '' }
  },
  { _id: true }
);

const organizationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    tagline: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    industry: {
      type: String,
      default: 'Technology',
      index: true
    },
    businessCategory: {
      type: String,
      default: 'Brand',
      index: true
    },
    website: {
      type: String,
      default: ''
    },
    contactEmail: {
      type: String,
      default: ''
    },
    contactPhone: {
      type: String,
      default: ''
    },
    location: {
      type: String,
      default: ''
    },
    logoUrl: {
      type: String,
      default: ''
    },
    coverImageUrl: {
      type: String,
      default: ''
    },
    productsAndServices: [productSchema],
    socialLinks: {
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      reddit: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' }
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    isDemoData: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

organizationSchema.index({ name: 'text', description: 'text', industry: 'text', businessCategory: 'text' });

module.exports = mongoose.model('Organization', organizationSchema);

