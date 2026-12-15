const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'Portmanteau API',
    timestamp: new Date().toISOString()
  });
});

router.use('/auth', require('./authRoutes'));
router.use('/organizations', require('./organizationRoutes'));
router.use('/creators', require('./creatorRoutes'));
router.use('/social-accounts', require('./socialRoutes'));
router.use('/posts', require('./postRoutes'));
router.use('/campaigns', require('./campaignRoutes'));
router.use('/applications', require('./applicationRoutes'));
router.use('/collaborations', require('./collaborationRoutes'));
router.use('/messages', require('./messageRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/uploads', require('./uploadRoutes'));

module.exports = router;

