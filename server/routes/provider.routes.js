const express = require('express');
const router = express.Router();
const {
  getProviders,
  getProvider,
  updateProfile,
  getDashboard,
  getServices,
} = require('../controllers/provider.controller');
const { updateProviderValidator, getProvidersValidator } = require('../validators/provider.validator');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');

router.get('/services', getServices);
router.get('/', getProvidersValidator, validate, getProviders);
router.get('/dashboard', auth, rbac('provider'), getDashboard);
router.put('/profile', auth, rbac('provider'), updateProviderValidator, validate, updateProfile);
router.get('/:id', getProvider);

module.exports = router;
