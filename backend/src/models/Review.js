const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    collaboration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collaboration',
      required: true
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1000
    }
  },
  { timestamps: true }
);

reviewSchema.index({ collaboration: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);

