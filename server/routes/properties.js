const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { auth, roleCheck } = require('../middleware/auth');

router.post('/', auth, roleCheck(['houseowner']), propertyController.createProperty);
router.get('/', propertyController.getAllProperties);
router.get('/owner/my-properties', auth, roleCheck(['houseowner']), propertyController.getOwnerProperties);
router.get('/:id', propertyController.getPropertyById);
router.put('/:id', auth, roleCheck(['houseowner']), propertyController.updateProperty);
router.delete('/:id', auth, roleCheck(['houseowner']), propertyController.deleteProperty);

module.exports = router;
