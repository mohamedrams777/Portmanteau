const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const { createPostValidator, commentValidator } = require('../validators/postValidator');

/**
 * @openapi
 * /posts:
 *   get:
 *     tags: [Feed]
 *     summary: Retrieve social feed filtered by category (organizations, influencers, freelancers, campaigns, following)
 */
router.get('/', optionalAuth, postController.getFeed);
router.post('/', protect, upload.array('mediaFiles', 4), createPostValidator, validate, postController.createPost);
router.post('/:id/like', protect, postController.toggleLike);
router.post('/:id/comments', protect, commentValidator, validate, postController.addComment);
router.post('/:id/share', protect, postController.sharePost);
router.delete('/:id', protect, postController.deletePost);
router.post('/follow/:userId', protect, postController.toggleFollow);

module.exports = router;

