const crypto = require('crypto');
const User = require('../models/User');
const Organization = require('../models/Organization');
const CreatorProfile = require('../models/CreatorProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');
const env = require('../config/env');
const emailService = require('../services/emailService');

function getEmailLookupCandidates(req) {
  const normalized = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const raw = typeof req.rawEmail === 'string' ? req.rawEmail.trim().toLowerCase() : '';
  return Array.from(new Set([normalized, raw].filter(Boolean)));
}

async function buildAuthUserPayload(user) {
  let profile = null;
  if (user.role === 'organization') {
    profile = await Organization.findOne({ user: user._id }).lean();
  } else if (user.role === 'influencer' || user.role === 'freelancer') {
    profile = await CreatorProfile.findOne({ user: user._id }).lean();
  }
  const safeUser = user.toObject ? user.toObject() : { ...user };
  delete safeUser.password;
  delete safeUser.emailVerificationToken;
  delete safeUser.passwordResetToken;
  delete safeUser.passwordResetExpires;
  return { ...safeUser, profile };
}

exports.register = asyncHandler(async (req, res) => {
  const {
    email,
    password,
    fullName,
    role,
    organizationName,
    industry,
    headline,
    location
  } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const emailVerificationToken = crypto.randomBytes(24).toString('hex');
  const usernameBase = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 20);
  const username = `${usernameBase || 'user'}-${Math.floor(1000 + Math.random() * 9000)}`;

  const user = await User.create({
    email,
    password,
    fullName,
    role,
    username,
    emailVerificationToken,
    emailVerified: false
  });

  if (role === 'organization') {
    await Organization.create({
      user: user._id,
      name: organizationName || fullName,
      industry: industry || 'Technology',
      contactEmail: email,
      location: location || ''
    });
  } else if (role === 'influencer' || role === 'freelancer') {
    await CreatorProfile.create({
      user: user._id,
      creatorType: role,
      displayName: fullName,
      headline:
        headline ||
        (role === 'influencer' ? 'Content Creator & Brand Partner' : 'Creative & Marketing Specialist'),
      location: location || '',
      contactPreferences: { email }
    });
  }

  const token = signToken({ id: user._id, role: user.role });
  const userPayload = await buildAuthUserPayload(user);

  const emailConfigured = emailService.isEmailConfigured();
  if (emailConfigured) {
    emailService
      .sendVerificationEmail({
        to: user.email,
        fullName: user.fullName,
        verificationToken: emailVerificationToken
      })
      .catch((err) => console.warn('Verification email failed:', err.message));
  }

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    token,
    user: userPayload,
    ...(env.nodeEnv !== 'production' || !emailConfigured
      ? { emailVerificationPreviewToken: emailVerificationToken }
      : {})
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const emailCandidates = getEmailLookupCandidates(req);
  const user = await User.findOne({ email: { $in: emailCandidates } }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended by an administrator.');
  }

  const token = signToken({ id: user._id, role: user.role });
  const userPayload = await buildAuthUserPayload(user);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: userPayload
  });
});

exports.logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.'
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const userPayload = await buildAuthUserPayload(req.user);
  res.json({
    success: true,
    user: userPayload
  });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const token = req.body.token || req.query.token;
  if (!token) {
    throw new ApiError(400, 'Verification token is required.');
  }

  const user = await User.findOne({ emailVerificationToken: token }).select(
    '+emailVerificationToken'
  );
  if (!user) {
    throw new ApiError(400, 'Invalid or expired email verification token.');
  }

  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email address verified successfully.'
  });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  const token = crypto.randomBytes(24).toString('hex');
  req.user.emailVerificationToken = token;
  await req.user.save();

  const emailConfigured = emailService.isEmailConfigured();
  let emailSent = false;
  if (emailConfigured) {
    try {
      const result = await emailService.sendVerificationEmail({
        to: req.user.email,
        fullName: req.user.fullName,
        verificationToken: token
      });
      emailSent = Boolean(result?.sent);
    } catch (err) {
      throw new ApiError(502, 'Unable to send verification email right now. Please try again later.');
    }
  }

  res.json({
    success: true,
    emailSent,
    message: emailSent ? 'Verification email sent.' : 'Verification token generated.',
    ...(env.nodeEnv !== 'production' || !emailSent ? { emailVerificationPreviewToken: token } : {})
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const emailCandidates = getEmailLookupCandidates(req);
  const user = await User.findOne({ email: { $in: emailCandidates } });
  const emailConfigured = emailService.isEmailConfigured();

  if (!user) {
    return res.json({
      success: true,
      emailSent: emailConfigured,
      message: emailConfigured
        ? 'If an account matches that email, a password reset email has been sent.'
        : 'If an account matches that email, a password reset token has been generated.'
    });
  }

  const resetToken = crypto.randomBytes(24).toString('hex');
  user.passwordResetToken = resetToken;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  let emailSent = false;
  if (emailConfigured) {
    try {
      const result = await emailService.sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        resetToken
      });
      emailSent = Boolean(result?.sent);
    } catch (err) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();
      throw new ApiError(502, 'Unable to send password reset email right now. Please try again later.');
    }
  }

  res.json({
    success: true,
    emailSent,
    message: emailSent
      ? 'Password reset instructions have been sent to your email.'
      : 'Password reset instructions generated.',
    ...(env.nodeEnv !== 'production' || !emailSent ? { resetTokenPreview: resetToken } : {})
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
  const user = await User.findOne({
    passwordResetToken: token,
    passwordResetExpires: { $gt: new Date() }
  }).select('+passwordResetToken +passwordResetExpires +password');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully. You can now sign in.'
  });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const { fullName, avatarUrl, coverImageUrl, privacySettings, themePreference } = req.body;

  if (fullName) req.user.fullName = fullName;
  if (avatarUrl !== undefined) req.user.avatarUrl = avatarUrl;
  if (coverImageUrl !== undefined) req.user.coverImageUrl = coverImageUrl;
  if (privacySettings) {
    req.user.privacySettings = {
      ...req.user.privacySettings?.toObject?.(),
      ...privacySettings
    };
  }
  if (themePreference && ['light', 'dark', 'system'].includes(themePreference)) {
    req.user.themePreference = themePreference;
  }

  await req.user.save();
  const userPayload = await buildAuthUserPayload(req.user);

  res.json({
    success: true,
    message: 'Account settings updated.',
    user: userPayload
  });
});

