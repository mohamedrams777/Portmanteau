const mongoose = require('mongoose');

const portfolioItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    brandName: { type: String, default: '' },
    productName: { type: String, default: '' },
    mediaType: { type: String, enum: ['image', 'video', 'link'], default: 'image' },
    mediaUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    campaignResult: { type: String, default: '' },
    isDemoData: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const sampleVideoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    brandName: { type: String, default: '' },
    duration: { type: String, default: '' },
    description: { type: String, default: '' }
  },
  { _id: true }
);

const creatorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    creatorType: {
      type: String,
      enum: ['influencer', 'freelancer'],
      required: true,
      index: true
    },
    displayName: {
      type: String,
      required: true,
      trim: true
    },
    headline: {
      type: String,
      default: ''
    },
    bio: {
      type: String,
      default: ''
    },
    location: {
      type: String,
      default: '',
      index: true
    },
    contactPreferences: {
      preferredMethod: { type: String, default: 'platform_messages' },
      email: { type: String, default: '' },
      availability: { type: String, default: 'Available for collaborations' },
      responseTime: { type: String, default: 'Within 24 hours' }
    },
    expertise: [{ type: String, trim: true }],
    categories: [{ type: String, trim: true, index: true }],
    skills: [{ type: String, trim: true, index: true }],
    experienceYears: {
      type: Number,
      default: 0,
      min: 0
    },
    expectedBudgetMin: {
      type: Number,
      default: 0
    },
    expectedBudgetMax: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    openToAmbassador: {
      type: Boolean,
      default: true
    },
    resume: {
      summary: { type: String, default: '' },
      resumeUrl: { type: String, default: '' },
      experience: [
        {
          role: String,
          company: String,
          duration: String,
          description: String
        }
      ],
      education: [
        {
          degree: String,
          institution: String,
          year: String
        }
      ],
      certifications: [
        {
          name: String,
          issuer: String,
          year: String
        }
      ],
      achievements: [String],
      previousCollaborations: [
        {
          brandName: String,
          campaignTitle: String,
          role: String,
          year: String,
          outcome: String
        }
      ]
    },
    portfolioItems: [portfolioItemSchema],
    sampleAdVideos: [sampleVideoSchema],
    ratingAverage: {
      type: Number,
      default: 0
    },
    ratingCount: {
      type: Number,
      default: 0
    },
    completedCollaborationsCount: {
      type: Number,
      default: 0
    },
    profileCompletion: {
      type: Number,
      default: 20
    },
    isDemoData: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

creatorProfileSchema.methods.computeCompletion = function computeCompletion() {
  let score = 15;
  if (this.headline) score += 10;
  if (this.bio && this.bio.length >= 20) score += 15;
  if (this.location) score += 5;
  if (this.categories && this.categories.length > 0) score += 10;
  if (this.skills && this.skills.length > 0) score += 10;
  if (this.portfolioItems && this.portfolioItems.length > 0) score += 15;
  if (this.sampleAdVideos && this.sampleAdVideos.length > 0) score += 10;
  if (this.resume && (this.resume.summary || (this.resume.experience && this.resume.experience.length > 0))) {
    score += 10;
  }
  this.profileCompletion = Math.min(100, score);
  return this.profileCompletion;
};

creatorProfileSchema.pre('save', function updateCompletion(next) {
  this.computeCompletion();
  next();
});

creatorProfileSchema.index({
  displayName: 'text',
  headline: 'text',
  bio: 'text',
  skills: 'text',
  categories: 'text',
  expertise: 'text'
});

module.exports = mongoose.model('CreatorProfile', creatorProfileSchema);

