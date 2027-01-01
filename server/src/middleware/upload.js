import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { AppError } from '../utils/errors.js';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');
const FOOD_DIR = path.join(UPLOAD_ROOT, 'food');
const DOCS_DIR = path.join(UPLOAD_ROOT, 'ngo-docs');

fs.mkdirSync(FOOD_DIR, { recursive: true });
fs.mkdirSync(DOCS_DIR, { recursive: true });

function makeStorage(targetDir) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, targetDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.bin';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });
}

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DOC_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

function makeFilter(allowedSet, label) {
  return (req, file, cb) => {
    if (!allowedSet.has(file.mimetype)) {
      return cb(new AppError(`Invalid file type. Allowed: ${label}.`, 400));
    }
    return cb(null, true);
  };
}

export const uploadFoodImage = multer({
  storage: makeStorage(FOOD_DIR),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: makeFilter(IMAGE_MIMES, 'JPG, PNG, or WEBP images'),
}).single('image');

export const uploadNgoDocument = multer({
  storage: makeStorage(DOCS_DIR),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: makeFilter(DOC_MIMES, 'PDF, JPG, PNG, or WEBP documents'),
}).single('document');

export { UPLOAD_ROOT };
