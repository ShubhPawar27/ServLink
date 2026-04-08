const CredentialVault = require('../models/CredentialVault');
const Provider = require('../models/Provider');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const { uploadToS3, getDocumentPresignedUrl } = require('../services/s3.service');
const { updateProviderBadge } = require('../services/badgeEngine');

exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw ApiError.badRequest('No file uploaded');
    }

    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    const folderPath = provider._id.toString();
    const documentKey = await uploadToS3(req.file.buffer, req.file.mimetype, folderPath);
    const documentUrl = await getDocumentPresignedUrl(documentKey);

    ApiResponse.success(res, 'File uploaded to S3 successfully', {
      documentKey,
      documentUrl,
    });
  } catch (error) {
    next(error);
  }
};

exports.submitCredential = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    const {
      credentialType,
      documentNumber,
      issuingAuthority,
      issueDate,
      expiryDate,
      documentKey, // Sent back from the upload S3 step
    } = req.body;

    // Check if one already exists for this type
    let vault = await CredentialVault.findOne({ providerId: provider._id, credentialType });

    if (vault) {
      vault.documentNumber = documentNumber;
      vault.issuingAuthority = issuingAuthority;
      vault.issueDate = issueDate;
      vault.expiryDate = expiryDate;
      vault.documentKey = documentKey;
      vault.verificationStatus = 'pending';
      vault.rejectionReason = '';
      vault.verifiedAt = null;
      vault.verifiedBy = null;
    } else {
      vault = new CredentialVault({
        providerId: provider._id,
        credentialType,
        documentNumber,
        issuingAuthority,
        issueDate,
        expiryDate,
        documentKey,
      });
    }

    await vault.save();

    ApiResponse.success(res, 'Credential submitted successfully', { credential: vault });
  } catch (error) {
    next(error);
  }
};

exports.getMyCredentials = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      throw ApiError.notFound('Provider profile not found');
    }

    const credentials = await CredentialVault.find({ providerId: provider._id });

    // Attach signed URLs
    const docs = await Promise.all(
      credentials.map(async (doc) => {
        const obj = doc.toObject();
        obj.documentUrl = await getDocumentPresignedUrl(doc.documentKey);
        return obj;
      })
    );

    ApiResponse.success(res, 'Credentials retrieved', { credentials: docs });
  } catch (error) {
    next(error);
  }
};

exports.getPublicCredentials = async (req, res, next) => {
  try {
    const providerId = req.params.id;

    // Only return verified docs to the public
    const credentials = await CredentialVault.find({
      providerId,
      verificationStatus: 'verified',
    });

    const docs = await Promise.all(
      credentials.map(async (doc) => {
        const obj = doc.toObject();
        obj.documentUrl = await getDocumentPresignedUrl(doc.documentKey);
        // Exclude internal notes from public view
        delete obj.adminNotes;
        delete obj.rejectionReason;
        return obj;
      })
    );

    ApiResponse.success(res, 'Verified credentials retrieved', { credentials: docs });
  } catch (error) {
    next(error);
  }
};

exports.adminGetPendingCredentials = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const credentials = await CredentialVault.find({ verificationStatus: 'pending' })
      .populate({
        path: 'providerId',
        populate: { path: 'user', select: 'name email phone' },
      })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: 1 });

    const total = await CredentialVault.countDocuments({ verificationStatus: 'pending' });

    const docs = await Promise.all(
      credentials.map(async (doc) => {
        const obj = doc.toObject();
        obj.documentUrl = await getDocumentPresignedUrl(doc.documentKey);
        return obj;
      })
    );

    ApiResponse.paginated(res, 'Pending credentials retrieved', docs, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

exports.adminVerifyCredential = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminNotes } = req.body;

    const cred = await CredentialVault.findById(id);
    if (!cred) throw ApiError.notFound('Credential not found');

    cred.verificationStatus = 'verified';
    cred.verifiedBy = req.user._id;
    cred.verifiedAt = new Date();
    if (adminNotes) cred.adminNotes = adminNotes;
    
    await cred.save();
    await updateProviderBadge(cred.providerId);

    ApiResponse.success(res, 'Credential verified successfully', { credential: cred });
  } catch (error) {
    next(error);
  }
};

exports.adminRejectCredential = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason, adminNotes } = req.body;

    if (!rejectionReason) throw ApiError.badRequest('Rejection reason is required');

    const cred = await CredentialVault.findById(id);
    if (!cred) throw ApiError.notFound('Credential not found');

    cred.verificationStatus = 'rejected';
    cred.rejectionReason = rejectionReason;
    if (adminNotes) cred.adminNotes = adminNotes;
    
    await cred.save();
    await updateProviderBadge(cred.providerId);

    ApiResponse.success(res, 'Credential rejected', { credential: cred });
  } catch (error) {
    next(error);
  }
};
