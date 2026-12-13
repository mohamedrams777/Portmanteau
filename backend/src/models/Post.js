const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200
    },
    isModerated: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const postMediaSchema = new mongoose.Schema(
  {
    mediaType: { type: String, enum: ['image', 'video'], required: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    caption: { type: String, default: '' }
  },
  { _id: true }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    authorRole: {
      type: String,
      enum: ['organization', 'influencer', 'freelancer', 'admin'],
      required: true,
      index: true
    },
    postType: {
      type: String,
      enum: [
        'text',
        'image',
        'video',
        'product_promotion',
        'campaign_announcement',
        'portfolio_showcase',
        'organization_update'
      ],
      default: 'text',
      index: true
    },
    feedCategory: {
      type: String,
      enum: ['organizations', 'influencers', 'freelancers', 'campaigns'],
      required: true,
      index: true
    },
    title: {
      type: String,
      trim: true,
      default: ''
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000
    },
    media: [postMediaSchema],
    tags: [{ type: String, trim: true, index: true }],
    linkedCampaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    likesCount: { type: Number, default: 0 },
    comments: [commentSchema],
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 },
    moderationStatus: {
      type: String,
      enum: ['approved', 'flagged', 'removed'],
      default: 'approved',
      index: true
    },
    isDemoData: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('Post', postSchema);

