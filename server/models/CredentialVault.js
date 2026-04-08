const mongoose = require('mongoose');

const credentialVaultSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    credentialType: {
      type: String,
      required: true,
      enum: [
        'wireman_license',
        'isi_certification',
        'trade_certificate',
        'police_verification',
        'gst_registration',
        'shop_establishment',
      ],
    },
    documentNumber: {
      type: String,
      required: true,
    },
    issuingAuthority: {
      type: String,
    },
    issueDate: {
      type: Date,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    documentKey: {
      type: String, // Storing the S3 Object Key here instance of the presigned URL, which expires
      required: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'expired'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Mongoose index on (providerId, credentialType) for fast lookups
credentialVaultSchema.index({ providerId: 1, credentialType: 1 });

module.exports = mongoose.model('CredentialVault', credentialVaultSchema);
