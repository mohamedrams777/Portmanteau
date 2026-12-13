const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const { createConversationValidator, sendMessageValidator } = require('../validators/messageValidator');

router.get('/conversations', protect, messageController.getConversations);
router.post('/conversations', protect, createConversationValidator, validate, messageController.createOrGetConversation);
router.get('/conversations/:conversationId/messages', protect, messageController.getMessages);
router.post(
  '/conversations/:conversationId/messages',
  protect,
  upload.array('attachments', 3),
  sendMessageValidator,
  validate,
  messageController.sendMessage
);
router.post('/conversations/:conversationId/read', protect, messageController.markConversationRead);

module.exports = router;

