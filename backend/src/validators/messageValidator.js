const { body } = require('express-validator');

const createConversationValidator = [
  body('participantId').isMongoId().withMessage('Valid recipient user ID is required')
];

const sendMessageValidator = [
  body('content').optional().isString(),
  body('attachments').optional().isArray()
];

module.exports = { createConversationValidator, sendMessageValidator };

