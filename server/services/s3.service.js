const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const multer = require('multer');
const ApiError = require('../utils/apiError');

// Ensure AWS configured
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'dummy_key',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'dummy_secret',
  },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(ApiError.badRequest('Invalid file type. Only PDF, JPG, and PNG are allowed.'));
    }
  },
});

const uploadToS3 = async (fileBuffer, mimetype, folderPath) => {
  // Magic bytes check
  const fileType = await import('file-type');
  const typeInfo = await fileType.fileTypeFromBuffer(fileBuffer);

  if (!typeInfo) {
    throw ApiError.badRequest('Could not determine file type.');
  }

  const allowedExts = ['pdf', 'jpg', 'png'];
  if (!allowedExts.includes(typeInfo.ext)) {
    throw ApiError.badRequest('Magic byte validation failed. File is not a valid PDF, JPG, or PNG.');
  }

  const extension = typeInfo.ext;
  const key = `credentials/${folderPath}/${Date.now()}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET || 'servlink-vault',
    Key: key,
    Body: fileBuffer,
    ContentType: mimetype,
  });

  await s3Client.send(command);

  return key;
};

const getDocumentPresignedUrl = async (key) => {
  if (!key) return null;
  const command = new GetObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET || 'servlink-vault',
    Key: key,
  });

  // 24 hours expiry
  const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 24 * 60 * 60 });
  return signedUrl;
};

module.exports = {
  upload,
  uploadToS3,
  getDocumentPresignedUrl,
};
