const { body } = require('express-validator');

const registerValidator = [
  body('email').isEmail().withMessage('Valid email address is required').normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('role')
    .isIn(['organization', 'influencer', 'freelancer'])
    .withMessage('Role must be organization, influencer, or freelancer')
];

const captureRawEmail = (req, res, next) => {
  if (typeof req.body?.email === 'string') {
    req.rawEmail = req.body.email.trim().toLowerCase();
  }
  next();
};

const loginValidator = [
  captureRawEmail,
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
];

const forgotPasswordValidator = [
  captureRawEmail,
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail()
];

const resetPasswordValidator = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
];

module.exports = {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator
};

