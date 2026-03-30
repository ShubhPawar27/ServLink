const express = require('express');
const router = express.Router();
const {
  getStats,
  getUsers,
  getProviders,
  verifyProvider,
  toggleUserStatus,
  getBookings,
} = require('../controllers/admin.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

// All admin routes require admin role
router.use(auth, rbac('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/providers', getProviders);
router.get('/bookings', getBookings);
router.patch('/providers/:id/verify', verifyProvider);
router.patch('/users/:id/status', toggleUserStatus);

module.exports = router;
