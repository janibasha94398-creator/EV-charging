const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');
const env = require('../config/env');

const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
const facilityDir = path.join(uploadsRoot, 'facilities');
const docsDir = path.join(uploadsRoot, 'documents');
const profileDir = path.join(uploadsRoot, 'profiles');

[uploadsRoot, facilityDir, docsDir, profileDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);
const DOC_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const DOC_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);

const makeStorage = (targetDir, prefix) =>
  multer.diskStorage({
    destination: (req, file, cb) => cb(null, targetDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = [...DOC_EXTS].includes(ext) ? ext : '.bin';
      const token = crypto.randomBytes(12).toString('hex');
      cb(null, `${prefix}-${Date.now()}-${token}${safeExt}`);
    },
  });

const imageFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (IMAGE_MIMES.has(file.mimetype) && IMAGE_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only JPG, JPEG, PNG, and WEBP image files are allowed.', 400), false);
  }
};

const documentFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (DOC_MIMES.has(file.mimetype) && DOC_EXTS.has(ext)) {
    cb(null, true);
  } else {
    cb(new AppError('Only PDF, JPG, PNG, and WEBP verification documents are allowed.', 400), false);
  }
};

const maxBytes = env.maxFileSizeMB * 1024 * 1024;

const uploadFacilityImages = multer({
  storage: makeStorage(facilityDir, 'facility'),
  fileFilter: imageFileFilter,
  limits: { fileSize: maxBytes, files: 5 },
});

const uploadVerificationDocs = multer({
  storage: makeStorage(docsDir, 'doc'),
  fileFilter: documentFileFilter,
  limits: { fileSize: maxBytes, files: 5 },
});

const uploadProfileImage = multer({
  storage: makeStorage(profileDir, 'avatar'),
  fileFilter: imageFileFilter,
  limits: { fileSize: Math.min(maxBytes, 3 * 1024 * 1024), files: 1 },
});

module.exports = {
  uploadFacilityImages,
  uploadVerificationDocs,
  uploadProfileImage,
  uploadsRoot,
  docsDir,
};
