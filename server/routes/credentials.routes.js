const express = require('express');
const router = express.Router();
const credentialController = require('../controllers/credential.controller');
const auth = require('../middleware/auth');
const rbac = require('../middleware/rbac');
const { upload } = require('../services/s3.service');

// Public route to view a provider's verified credentials
router.get('/provider/:id', credentialController.getPublicCredentials);

// Protected Provider Routes
router.use(auth);

// View own credentials
router.get('/my', rbac('provider'), credentialController.getMyCredentials);

// Upload document to S3 (returns S3 Key and presigned URL)
router.post(
  '/upload',
  rbac('provider'),
  upload.single('document'),
  credentialController.uploadFile
);

// Submit credential entry to Vault
router.post(
  '/',
  rbac('provider'),
  credentialController.submitCredential
);

module.exports = router;
