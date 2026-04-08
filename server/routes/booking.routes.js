const express = require('express');
const router = express.Router();
const {
  createBooking,
  getBookings,
  getBooking,
  acceptBooking,
  startBooking,
  completeBooking,
  cancelBooking,
} = require('../controllers/booking.controller');
const {
  createBookingValidator,
  acceptBookingValidator,
  cancelBookingValidator,
} = require('../validators/booking.validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const injectSurgePrice = require('../middleware/surge.middleware');

router.post('/', auth, rbac('user'), createBookingValidator, validate, injectSurgePrice, createBooking);
router.get('/', auth, getBookings);
router.get('/:id', auth, getBooking);
router.patch('/:id/accept', auth, rbac('provider'), acceptBookingValidator, validate, acceptBooking);
router.patch('/:id/start', auth, rbac('provider'), startBooking);
router.patch('/:id/complete', auth, rbac('provider'), completeBooking);
router.patch('/:id/cancel', auth, cancelBookingValidator, validate, cancelBooking);

module.exports = router;
