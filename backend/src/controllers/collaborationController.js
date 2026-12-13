const Collaboration = require('../models/Collaboration');
const Application = require('../models/Application');
const Review = require('../models/Review');
const CreatorProfile = require('../models/CreatorProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

exports.getMyCollaborations = asyncHandler(async (req, res) => {
  const filter = {
    $or: [{ organizationUser: req.user._id }, { creatorUser: req.user._id }]
  };
  if (req.query.status) filter.status = req.query.status;

  const collaborations = await Collaboration.find(filter)
    .populate('campaign', 'title category collaborationType budget')
    .populate('organization', 'name logoUrl isVerified')
    .populate('organizationUser', 'fullName avatarUrl role')
    .populate('creatorUser', 'fullName avatarUrl role isVerified')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: collaborations
  });
});

exports.updateDeliverable = asyncHandler(async (req, res) => {
  const { deliverableId, status, proofUrl } = req.body;
  const collab = await Collaboration.findById(req.params.id);
  if (!collab) throw new ApiError(404, 'Collaboration not found.');

  const isParticipant =
    collab.organizationUser.toString() === req.user._id.toString() ||
    collab.creatorUser.toString() === req.user._id.toString();
  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to update this collaboration.');
  }

  const item = collab.deliverables.id(deliverableId);
  if (!item) throw new ApiError(404, 'Deliverable not found.');

  if (status) item.status = status;
  if (proofUrl !== undefined) item.proofUrl = proofUrl;
  item.updatedAt = new Date();
  await collab.save();

  const otherUser =
    collab.organizationUser.toString() === req.user._id.toString()
      ? collab.creatorUser
      : collab.organizationUser;

  await createNotification({
    recipient: otherUser,
    sender: req.user._id,
    type: 'collaboration_update',
    title: 'Deliverable Updated',
    message: `Deliverable "${item.title}" in "${collab.title}" marked as ${item.status}.`,
    link: '/applications'
  });

  res.json({
    success: true,
    data: collab
  });
});

exports.completeCollaboration = asyncHandler(async (req, res) => {
  const collab = await Collaboration.findById(req.params.id);
  if (!collab) throw new ApiError(404, 'Collaboration not found.');

  if (collab.organizationUser.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the organization can mark the collaboration completed.');
  }

  collab.status = 'completed';
  collab.endDate = new Date();
  await collab.save();

  await Application.findByIdAndUpdate(collab.application, {
    status: 'Completed',
    $push: {
      statusHistory: {
        status: 'Completed',
        changedBy: req.user._id,
        note: 'Collaboration marked completed'
      }
    }
  });

  await CreatorProfile.findOneAndUpdate(
    { user: collab.creatorUser },
    { $inc: { completedCollaborationsCount: 1 } }
  );

  await createNotification({
    recipient: collab.creatorUser,
    sender: req.user._id,
    type: 'collaboration_update',
    title: 'Collaboration Completed',
    message: `"${collab.title}" has been marked as completed!`,
    link: '/applications'
  });

  res.json({
    success: true,
    message: 'Collaboration completed.',
    data: collab
  });
});

exports.submitReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const collab = await Collaboration.findById(req.params.id);
  if (!collab) throw new ApiError(404, 'Collaboration not found.');

  const isOrg = collab.organizationUser.toString() === req.user._id.toString();
  const isCreator = collab.creatorUser.toString() === req.user._id.toString();
  if (!isOrg && !isCreator) {
    throw new ApiError(403, 'Not authorized to review this collaboration.');
  }

  const reviewee = isOrg ? collab.creatorUser : collab.organizationUser;
  const review = await Review.findOneAndUpdate(
    { collaboration: collab._id, reviewer: req.user._id },
    {
      collaboration: collab._id,
      reviewer: req.user._id,
      reviewee,
      rating: Number(rating),
      comment
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (isOrg) {
    const stats = await Review.aggregate([
      { $match: { reviewee: collab.creatorUser } },
      { $group: { _id: '$reviewee', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    if (stats[0]) {
      await CreatorProfile.findOneAndUpdate(
        { user: collab.creatorUser },
        { ratingAverage: Number(stats[0].avg.toFixed(2)), ratingCount: stats[0].count }
      );
    }
  }

  res.status(201).json({
    success: true,
    message: 'Review submitted.',
    data: review
  });
});

