const Application = require('../models/Application');
const Campaign = require('../models/Campaign');
const CreatorProfile = require('../models/CreatorProfile');
const Organization = require('../models/Organization');
const Collaboration = require('../models/Collaboration');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

async function ensureCollaborationAndRoom(application, campaign, actorId) {
  let collab = await Collaboration.findOne({ application: application._id });
  if (!collab) {
    let conversation = await Conversation.findOne({
      participants: { $all: [campaign.createdBy, application.applicant] },
      collaboration: null,
      roomType: 'direct'
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [campaign.createdBy, application.applicant],
        application: application._id,
        title: `${campaign.title} Collaboration`,
        roomType: 'collaboration'
      });
    } else {
      conversation.application = application._id;
      conversation.roomType = 'collaboration';
      conversation.title = `${campaign.title} Collaboration`;
      await conversation.save();
    }

    collab = await Collaboration.create({
      campaign: campaign._id,
      application: application._id,
      organization: campaign.organization,
      organizationUser: campaign.createdBy,
      creatorUser: application.applicant,
      collaborationType: application.collaborationType,
      title: campaign.title,
      agreedCompensation: {
        amount: application.expectedCompensation?.amount || campaign.budget?.min || 0,
        currency: application.expectedCompensation?.currency || campaign.budget?.currency || 'USD'
      },
      deliverables: (campaign.deliverables || []).map((d) => ({ title: d, status: 'pending' })),
      conversation: conversation._id
    });

    conversation.collaboration = collab._id;
    await conversation.save();
  }
  return collab;
}

exports.applyToCampaign = asyncHandler(async (req, res) => {
  const {
    campaignId,
    coverMessage,
    expectedCompensation,
    resumeUrl,
    sampleVideoUrl,
    portfolioLinks
  } = req.body;

  const campaign = await Campaign.findById(campaignId);
  if (!campaign || campaign.status !== 'open') {
    throw new ApiError(404, 'Open campaign not found.');
  }

  if (campaign.targetRole !== 'both' && campaign.targetRole !== req.user.role) {
    throw new ApiError(403, `This campaign is specifically open to ${campaign.targetRole}s.`);
  }

  const existing = await Application.findOne({
    campaign: campaign._id,
    applicant: req.user._id,
    type: 'application'
  });
  if (existing) {
    throw new ApiError(409, 'You have already applied to this campaign.');
  }

  const creatorProfile = await CreatorProfile.findOne({ user: req.user._id });

  const application = await Application.create({
    campaign: campaign._id,
    organization: campaign.organization,
    applicant: req.user._id,
    applicantRole: req.user.role,
    creatorProfile: creatorProfile?._id || null,
    collaborationType: campaign.collaborationType,
    type: 'application',
    coverMessage,
    expectedCompensation: expectedCompensation || { amount: 0, currency: 'USD' },
    resumeUrl: resumeUrl || creatorProfile?.resume?.resumeUrl || '',
    sampleVideoUrl: sampleVideoUrl || creatorProfile?.sampleAdVideos?.[0]?.url || '',
    portfolioLinks: portfolioLinks || [],
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Application submitted'
      }
    ]
  });

  await Campaign.findByIdAndUpdate(campaign._id, { $inc: { applicationsCount: 1 } });

  await createNotification({
    recipient: campaign.createdBy,
    sender: req.user._id,
    type: 'new_application',
    title: 'New Campaign Application',
    message: `${req.user.fullName} applied for "${campaign.title}".`,
    link: '/applications',
    metadata: { applicationId: application._id, campaignId: campaign._id }
  });

  const populated = await Application.findById(application._id)
    .populate('campaign', 'title collaborationType budget status')
    .populate('organization', 'name logoUrl')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    data: populated
  });
});

exports.inviteCreator = asyncHandler(async (req, res) => {
  const { campaignId, creatorUserId, coverMessage, expectedCompensation } = req.body;

  const campaign = await Campaign.findById(campaignId);
  if (!campaign) throw new ApiError(404, 'Campaign not found.');

  if (campaign.createdBy.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only send invitations for your own campaigns.');
  }

  const creatorUser = await User.findById(creatorUserId);
  if (!creatorUser || !['influencer', 'freelancer'].includes(creatorUser.role)) {
    throw new ApiError(404, 'Creator user not found.');
  }

  const creatorProfile = await CreatorProfile.findOne({ user: creatorUser._id });

  const existing = await Application.findOne({
    campaign: campaign._id,
    applicant: creatorUser._id,
    type: 'invitation'
  });
  if (existing) {
    throw new ApiError(409, 'An invitation has already been sent to this creator for this campaign.');
  }

  const invitation = await Application.create({
    campaign: campaign._id,
    organization: campaign.organization,
    applicant: creatorUser._id,
    applicantRole: creatorUser.role,
    creatorProfile: creatorProfile?._id || null,
    collaborationType: campaign.collaborationType,
    type: 'invitation',
    coverMessage,
    expectedCompensation: expectedCompensation || {
      amount: campaign.budget?.min || 0,
      currency: campaign.budget?.currency || 'USD'
    },
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        changedBy: req.user._id,
        note: 'Collaboration invitation sent'
      }
    ]
  });

  await createNotification({
    recipient: creatorUser._id,
    sender: req.user._id,
    type: 'collaboration_invitation',
    title: 'New Collaboration Invitation',
    message: `You were invited to collaborate on "${campaign.title}".`,
    link: '/applications',
    metadata: { applicationId: invitation._id, campaignId: campaign._id }
  });

  res.status(201).json({
    success: true,
    message: 'Collaboration invitation sent.',
    data: invitation
  });
});

exports.getMyApplications = asyncHandler(async (req, res) => {
  const { status, type } = req.query;
  const filter = { applicant: req.user._id };
  if (status) filter.status = status;
  if (type) filter.type = type;

  const applications = await Application.find(filter)
    .populate('campaign', 'title collaborationType budget duration deadline status category')
    .populate('organization', 'name logoUrl industry isVerified user')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: applications
  });
});

exports.getOrganizationApplications = asyncHandler(async (req, res) => {
  const org = await Organization.findOne({ user: req.user._id });
  if (!org) throw new ApiError(404, 'Organization profile not found.');

  const { campaignId, status, type } = req.query;
  const filter = { organization: org._id };
  if (campaignId) filter.campaign = campaignId;
  if (status) filter.status = status;
  if (type) filter.type = type;

  const applications = await Application.find(filter)
    .populate('campaign', 'title collaborationType budget status category')
    .populate('applicant', 'fullName avatarUrl role isVerified email')
    .populate('creatorProfile', 'displayName headline skills categories experienceYears ratingAverage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: applications
  });
});

exports.updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, organizationNotes } = req.body;
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found.');

  const campaign = await Campaign.findById(application.campaign);
  if (!campaign) throw new ApiError(404, 'Associated campaign not found.');

  const isApplicant = application.applicant.toString() === req.user._id.toString();
  const isOrgOwner = campaign.createdBy.toString() === req.user._id.toString();

  if (!isApplicant && !isOrgOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this application.');
  }

  // Enforce role permissions on transitions
  if (isApplicant && !isOrgOwner) {
    if (application.type === 'application' && status !== 'Withdrawn') {
      throw new ApiError(403, 'Applicants can only withdraw submitted applications.');
    }
    if (
      application.type === 'invitation' &&
      !['Accepted', 'Rejected', 'Withdrawn'].includes(status)
    ) {
      throw new ApiError(403, 'Creators can only accept or decline invitations.');
    }
  }

  application.status = status;
  if (organizationNotes !== undefined && isOrgOwner) {
    application.organizationNotes = organizationNotes;
  }
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note: note || `Status changed to ${status}`
  });
  await application.save();

  let collaboration = null;
  if (status === 'Accepted' || status === 'Collaboration Active') {
    collaboration = await ensureCollaborationAndRoom(application, campaign, req.user._id);
    if (status === 'Accepted') {
      application.status = 'Collaboration Active';
      application.statusHistory.push({
        status: 'Collaboration Active',
        changedBy: req.user._id,
        note: 'Private collaboration room activated'
      });
      await application.save();
    }
  }

  const recipient = isApplicant ? campaign.createdBy : application.applicant;
  await createNotification({
    recipient,
    sender: req.user._id,
    type: 'application_status',
    title: `Application ${application.status}`,
    message: `Status for "${campaign.title}" is now ${application.status}.`,
    link: collaboration ? '/messages' : '/applications',
    metadata: {
      applicationId: application._id,
      campaignId: campaign._id,
      collaborationId: collaboration?._id || null
    }
  });

  res.json({
    success: true,
    message: `Application updated to ${application.status}.`,
    data: { application, collaboration }
  });
});

exports.getCampaignApplicantsComparison = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.campaignId);
  if (!campaign) throw new ApiError(404, 'Campaign not found.');

  if (campaign.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to compare applicants for this campaign.');
  }

  const applications = await Application.find({ campaign: campaign._id })
    .populate('applicant', 'fullName avatarUrl role isVerified followersCount')
    .populate('creatorProfile')
    .lean();

  res.json({
    success: true,
    data: applications
  });
});

