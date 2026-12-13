const { body } = require('express-validator');

const updateOrgValidator = [
  body('name').optional().trim().notEmpty().withMessage('Organization name cannot be empty'),
  body('website').optional().trim()
];

const updateCreatorValidator = [
  body('displayName').optional().trim().notEmpty().withMessage('Display name cannot be empty')
];

module.exports = { updateOrgValidator, updateCreatorValidator };

