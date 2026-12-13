const express = require('express');
const router = express.Router();
const socialController = require('../controllers/socialController');
const { protect, authorizeRoles } = require('../middleware/auth');

router.get('/', protect, socialController.getMySocialAccounts);
router.post('/connect', protect, authorizeRoles('influencer', 'freelancer'), socialController.connectSocialAccount);
router.delete('/:platform', protect, authorizeRoles('influencer', 'freelancer'), socialController.removeSocialAccount);

module.exports = router;

