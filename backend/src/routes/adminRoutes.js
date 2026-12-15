const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/auth');

router.post('/reports', protect, adminController.createReport);

router.use(protect, authorizeRoles('admin'));
router.get('/stats', adminController.getPlatformStats);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.get('/organizations', adminController.listOrganizationsAdmin);
router.patch('/organizations/:id/verify', adminController.verifyOrganization);
router.get('/reports', adminController.listReports);
router.patch('/reports/:id', adminController.resolveReport);
router.get('/posts', adminController.listAllPostsAdmin);
router.patch('/posts/:id/moderate', adminController.moderatePost);
router.get('/campaigns', adminController.listAllCampaignsAdmin);
router.post('/categories', adminController.createCategory);
router.delete('/categories/:id', adminController.deleteCategory);

module.exports = router;

