const express = require('express');
const router = express.Router();
const { getMessages, sendMessage } = require('../controllers/message.controller');
const auth = require('../middleware/auth');

router.use(auth);

router.route('/:bookingId')
  .get(getMessages)
  .post(sendMessage);

module.exports = router;
