const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createApplicationValidator,
  inviteValidator,
  updateStatusValidator
} = require('../validators/applicationValidator');

router.post(
  '/',
  protect,
  authorizeRoles('influencer', 'freelancer'),
  createApplicationValidator,
  validate,
  applicationController.applyToCampaign
);
router.post(
  '/invite',
  protect,
  authorizeRoles('organization'),
  inviteValidator,
  validate,
  applicationController.inviteCreator
);
router.get('/mine', protect, authorizeRoles('influencer', 'freelancer'), applicationController.getMyApplications);
router.get('/organization', protect, authorizeRoles('organization'), applicationController.getOrganizationApplications);
router.get('/compare/:campaignId', protect, authorizeRoles('organization', 'admin'), applicationController.getCampaignApplicantsComparison);
router.patch('/:id/status', protect, updateStatusValidator, validate, applicationController.updateApplicationStatus);

module.exports = router;

