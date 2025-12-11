const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { auth, roleCheck } = require('../middleware/auth');

router.post(
  '/general',
  auth,
  roleCheck(['houseowner']),
  notificationController.sendGeneralNotification
);

router.get(
  '/tenant',
  auth,
  roleCheck(['tenant']),
  notificationController.getTenantNotifications
);

router.get(
  '/owner',
  auth,
  roleCheck(['houseowner']),
  notificationController.getOwnerNotifications
);

module.exports = router;
