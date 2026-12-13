const Notification = require('../models/Notification');
const { emitToUser } = require('../sockets/socketManager');

async function createNotification({
  recipient,
  sender = null,
  type,
  title,
  message,
  link = '',
  metadata = {}
}) {
  if (!recipient) return null;
  if (sender && recipient.toString() === sender.toString()) {
    return null;
  }

  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link,
    metadata
  });

  const populated = await notification.populate('sender', 'fullName avatarUrl role');
  emitToUser(recipient, 'notification:new', populated);
  return populated;
}

module.exports = { createNotification };

