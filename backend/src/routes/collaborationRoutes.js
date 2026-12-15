const express = require('express');
const router = express.Router();
const collaborationController = require('../controllers/collaborationController');
const { protect, authorizeRoles } = require('../middleware/auth');

router.get('/', protect, collaborationController.getMyCollaborations);
router.patch('/:id/deliverables', protect, collaborationController.updateDeliverable);
router.post('/:id/complete', protect, authorizeRoles('organization'), collaborationController.completeCollaboration);
router.post('/:id/reviews', protect, collaborationController.submitReview);

module.exports = router;

