const express = require('express');
const router = express.Router();
const organizationController = require('../controllers/organizationController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateOrgValidator } = require('../validators/profileValidator');

/**
 * @openapi
 * /organizations:
 *   get:
 *     tags: [Organizations]
 *     summary: Search and browse organizations
 */
router.get('/', optionalAuth, organizationController.listOrganizations);
router.put('/me', protect, authorizeRoles('organization'), updateOrgValidator, validate, organizationController.updateMyOrganization);
router.post('/me/products', protect, authorizeRoles('organization'), organizationController.addProduct);
router.delete('/me/products/:productId', protect, authorizeRoles('organization'), organizationController.removeProduct);
router.get('/:id', optionalAuth, organizationController.getOrganization);

module.exports = router;

