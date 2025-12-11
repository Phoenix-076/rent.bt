const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const { auth, roleCheck } = require('../middleware/auth');

router.post('/apply', auth, roleCheck(['tenant']), tenantController.applyForProperty);
router.get('/my-applications', auth, roleCheck(['tenant']), tenantController.getMyApplications);
router.get('/my-rentals', auth, roleCheck(['tenant']), tenantController.getMyRentals);
router.get('/applications/:property_id', auth, roleCheck(['houseowner']), tenantController.getPropertyApplications);
router.put('/applications/:id/status', auth, roleCheck(['houseowner']), tenantController.updateApplicationStatus);
router.get('/active-tenants', auth, roleCheck(['houseowner']), tenantController.getActiveTenants);
router.put('/rentals/:rentalId/evict', auth, roleCheck(['houseowner']), tenantController.evictTenantRental);
router.put('/rentals/:rentalId/leave', auth, roleCheck(['tenant']), tenantController.requestMoveOut);
router.get('/evictions', auth, roleCheck(['tenant']), tenantController.getMyEvictions);
router.put('/evictions/:noticeId/appeal', auth, roleCheck(['tenant']), tenantController.appealEviction);
router.put('/evictions/:noticeId/respond', auth, roleCheck(['houseowner']), tenantController.respondEviction);

module.exports = router;
