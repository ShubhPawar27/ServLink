const express = require('express');
const router = express.Router();
const {
  getSurgeMultiplier,
  setSurgeOverride,
  clearSurgeOverride,
  getAllSurgeStatus
} = require('../controllers/surge.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

// Public/User routes
router.get('/:category', auth, getSurgeMultiplier);

// Admin dashboard routes
router.get('/admin/status', auth, rbac('admin'), getAllSurgeStatus);
router.post('/override', auth, rbac('admin'), setSurgeOverride);
router.delete('/override/:category', auth, rbac('admin'), clearSurgeOverride);

module.exports = router;
