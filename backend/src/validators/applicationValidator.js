const { body } = require('express-validator');
const { APPLICATION_STATUSES } = require('../models/Application');

const createApplicationValidator = [
  body('campaignId').isMongoId().withMessage('Valid campaign ID is required'),
  body('coverMessage')
    .trim()
    .isLength({ min: 10 })
    .withMessage('Please provide a personalized cover message of at least 10 characters')
];

const inviteValidator = [
  body('campaignId').isMongoId().withMessage('Valid campaign ID is required'),
  body('creatorUserId').isMongoId().withMessage('Valid creator user ID is required'),
  body('coverMessage').trim().notEmpty().withMessage('Invitation message is required')
];

const updateStatusValidator = [
  body('status')
    .isIn(APPLICATION_STATUSES)
    .withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`)
];

module.exports = {
  createApplicationValidator,
  inviteValidator,
  updateStatusValidator
};

