const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaignController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createCampaignValidator } = require('../validators/campaignValidator');

/**
 * @openapi
 * /campaigns:
 *   get:
 *     tags: [Campaigns]
 *     summary: Search and filter advertising campaigns and ambassador opportunities
 */
router.get('/', optionalAuth, campaignController.listCampaigns);
router.get('/mine', protect, authorizeRoles('organization'), campaignController.getMyCampaigns);
router.post('/', protect, authorizeRoles('organization'), createCampaignValidator, validate, campaignController.createCampaign);
router.get('/:id', optionalAuth, campaignController.getCampaign);
router.get('/:id/recommendations', protect, authorizeRoles('organization'), campaignController.getCampaignRecommendations);
router.put('/:id', protect, authorizeRoles('organization', 'admin'), campaignController.updateCampaign);
router.delete('/:id', protect, authorizeRoles('organization', 'admin'), campaignController.deleteCampaign);

module.exports = router;

