const { body } = require('express-validator');

const createPostValidator = [
  body('content').trim().notEmpty().withMessage('Post content cannot be empty'),
  body('postType')
    .optional()
    .isIn([
      'text',
      'image',
      'video',
      'product_promotion',
      'campaign_announcement',
      'portfolio_showcase',
      'organization_update'
    ])
    .withMessage('Invalid post type')
];

const commentValidator = [
  body('content').trim().notEmpty().withMessage('Comment cannot be empty')
];

module.exports = { createPostValidator, commentValidator };

