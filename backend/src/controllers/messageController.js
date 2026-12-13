const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { emitToConversation, emitToUser, isUserOnline } = require('../sockets/socketManager');
const { buildUploadedFileUrl, inferMediaType } = require('../services/storageService');

exports.getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'fullName avatarUrl role isVerified')
    .populate('collaboration', 'title status collaborationType')
    .sort({ updatedAt: -1 })
    .lean();

  const convIds = conversations.map((c) => c._id);
  const unreadAgg = await Message.aggregate([
    {
      $match: {
        conversation: { $in: convIds },
        sender: { $ne: req.user._id },
        'readBy.user': { $ne: req.user._id }
      }
    },
    { $group: { _id: '$conversation', count: { $sum: 1 } } }
  ]);
  const unreadMap = new Map(unreadAgg.map((u) => [u._id.toString(), u.count]));

  const enriched = conversations.map((conv) => ({
    ...conv,
    unreadCount: unreadMap.get(conv._id.toString()) || 0,
    participants: (conv.participants || []).map((p) => ({
      ...p,
      online: isUserOnline(p._id)
    }))
  }));

  res.json({
    success: true,
    data: enriched
  });
});

exports.createOrGetConversation = asyncHandler(async (req, res) => {
  const { participantId, title, roomType } = req.body;
  if (participantId === req.user._id.toString()) {
    throw new ApiError(400, 'Cannot create a conversation with yourself.');
  }

  const otherUser = await User.findById(participantId);
  if (!otherUser) throw new ApiError(404, 'Recipient user not found.');

  let conv = await Conversation.findOne({
    participants: { $all: [req.user._id, participantId], $size: 2 },
    collaboration: null
  })
    .populate('participants', 'fullName avatarUrl role isVerified')
    .lean();

  if (!conv) {
    const created = await Conversation.create({
      participants: [req.user._id, participantId],
      title: title || '',
      roomType: roomType || 'direct'
    });
    conv = await Conversation.findById(created._id)
      .populate('participants', 'fullName avatarUrl role isVerified')
      .lean();
  }

  res.status(200).json({
    success: true,
    data: conv
  });
});

exports.getMessages = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.conversationId);
  if (!conv) throw new ApiError(404, 'Conversation not found.');

  const isParticipant = conv.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied to this private conversation.');
  }

  const messages = await Message.find({ conversation: conv._id })
    .populate('sender', 'fullName avatarUrl role')
    .sort({ createdAt: 1 })
    .lean();

  // Mark unread messages as read
  await Message.updateMany(
    {
      conversation: conv._id,
      sender: { $ne: req.user._id },
      'readBy.user': { $ne: req.user._id }
    },
    { $push: { readBy: { user: req.user._id, readAt: new Date() } } }
  );

  res.json({
    success: true,
    data: messages
  });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.conversationId);
  if (!conv) throw new ApiError(404, 'Conversation not found.');

  const isParticipant = conv.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied to this private conversation.');
  }

  const attachments = Array.isArray(req.body.attachments) ? [...req.body.attachments] : [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      attachments.push({
        type: inferMediaType(file.mimetype),
        url: buildUploadedFileUrl(req, file),
        name: file.originalname,
        size: file.size
      });
    }
  }

  const content = (req.body.content || '').trim();
  if (!content && attachments.length === 0) {
    throw new ApiError(400, 'Message content or an attachment is required.');
  }

  const message = await Message.create({
    conversation: conv._id,
    sender: req.user._id,
    content,
    attachments,
    readBy: [{ user: req.user._id, readAt: new Date() }]
  });

  conv.lastMessage = {
    content: content || (attachments[0] ? `Sent ${attachments[0].type}` : ''),
    sender: req.user._id,
    createdAt: message.createdAt
  };
  await conv.save();

  const populated = await Message.findById(message._id)
    .populate('sender', 'fullName avatarUrl role')
    .lean();

  emitToConversation(conv._id, 'message:new', populated);

  for (const participantId of conv.participants) {
    if (participantId.toString() !== req.user._id.toString()) {
      emitToUser(participantId, 'message:new', populated);
      await createNotification({
        recipient: participantId,
        sender: req.user._id,
        type: 'new_message',
        title: `Message from ${req.user.fullName}`,
        message: content ? content.slice(0, 80) : 'Sent an attachment',
        link: '/messages',
        metadata: { conversationId: conv._id }
      });
    }
  }

  res.status(201).json({
    success: true,
    data: populated
  });
});

exports.markConversationRead = asyncHandler(async (req, res) => {
  const conv = await Conversation.findById(req.params.conversationId);
  if (!conv) throw new ApiError(404, 'Conversation not found.');

  const isParticipant = conv.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied.');
  }

  await Message.updateMany(
    {
      conversation: conv._id,
      sender: { $ne: req.user._id },
      'readBy.user': { $ne: req.user._id }
    },
    { $push: { readBy: { user: req.user._id, readAt: new Date() } } }
  );

  emitToConversation(conv._id, 'message:read', {
    conversationId: conv._id,
    userId: req.user._id
  });

  res.json({ success: true });
});

