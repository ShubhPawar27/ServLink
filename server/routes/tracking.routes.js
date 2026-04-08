const express = require('express');
const router = express.Router();
const { getLatestPosition, generateShareUrl } = require('../controllers/tracking.controller');
const auth = require('../middleware/auth');

router.get('/:bookingId/latest', auth, getLatestPosition);
router.post('/:bookingId/share', auth, generateShareUrl);

module.exports = router;
