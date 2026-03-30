const express = require('express');
const router = express.Router();
const { createReview, getProviderReviews } = require('../controllers/review.controller');
const { createReviewValidator } = require('../validators/review.validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.post('/', auth, rbac('user'), createReviewValidator, validate, createReview);
router.get('/provider/:id', getProviderReviews);

module.exports = router;
