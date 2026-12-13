const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/', protect, dashboardController.getDashboard);
router.get('/categories', dashboardController.getCategories);

module.exports = router;

