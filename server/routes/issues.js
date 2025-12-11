const express = require('express');
const router = express.Router();
const issueController = require('../controllers/issueController');
const { auth, roleCheck } = require('../middleware/auth');

router.post('/', auth, roleCheck(['tenant']), issueController.createIssue);
router.get('/my-issues', auth, roleCheck(['tenant']), issueController.getMyIssues);
router.get('/property/:property_id', auth, roleCheck(['houseowner']), issueController.getPropertyIssues);
router.get('/:id', auth, issueController.getIssueDetail);
router.put('/:id/status', auth, roleCheck(['houseowner']), issueController.updateIssueStatus);
router.post('/:id/comments', auth, issueController.addIssueComment);
router.get('/:id/comments', auth, issueController.getIssueComments);

module.exports = router;
