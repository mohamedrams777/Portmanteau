const express = require('express');
const router = express.Router();
const creatorController = require('../controllers/creatorController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateCreatorValidator } = require('../validators/profileValidator');

/**
 * @openapi
 * /creators:
 *   get:
 *     tags: [Creators]
 *     summary: Search and filter influencers and freelancers
 */
router.get('/', optionalAuth, creatorController.listCreators);
router.put(
  '/me',
  protect,
  authorizeRoles('influencer', 'freelancer'),
  updateCreatorValidator,
  validate,
  creatorController.updateMyCreatorProfile
);
router.post('/me/portfolio', protect, authorizeRoles('influencer', 'freelancer'), creatorController.addPortfolioItem);
router.delete('/me/portfolio/:itemId', protect, authorizeRoles('influencer', 'freelancer'), creatorController.deletePortfolioItem);
router.post('/me/sample-videos', protect, authorizeRoles('influencer', 'freelancer'), creatorController.addSampleVideo);
router.delete('/me/sample-videos/:videoId', protect, authorizeRoles('influencer', 'freelancer'), creatorController.deleteSampleVideo);
router.get('/:id', optionalAuth, creatorController.getCreatorProfile);

module.exports = router;

