const { body } = require('express-validator');

const createCampaignValidator = [
  body('title').trim().notEmpty().withMessage('Campaign title is required'),
  body('description').trim().notEmpty().withMessage('Campaign description is required'),
  body('collaborationType')
    .isIn(['brand_ambassador', 'brand_collaborator'])
    .withMessage('Collaboration type must be brand_ambassador or brand_collaborator'),
  body('targetRole')
    .optional()
    .isIn(['influencer', 'freelancer', 'both'])
    .withMessage('Invalid target role'),
  body('category').trim().notEmpty().withMessage('Category is required')
];

module.exports = { createCampaignValidator };

