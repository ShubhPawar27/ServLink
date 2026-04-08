const express = require('express');
const auth = require('../middleware/auth');
const { aiSessionRateLimiter } = require('../middleware/aiRateLimit');
const {
  startSession,
  streamMessage,
  confirmEstimate,
  getSession
} = require('../controllers/jobScoping.controller');

const router = express.Router();

router.post('/start', auth, aiSessionRateLimiter, startSession);
router.post('/:sessionId/message', auth, streamMessage);
router.post('/:sessionId/confirm', auth, confirmEstimate);
router.get('/:sessionId', auth, getSession);

module.exports = router;
