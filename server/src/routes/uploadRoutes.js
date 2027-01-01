import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadFoodImage, uploadNgoDocument } from '../middleware/upload.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();

router.use(authenticate);

// Helper wrapper so Multer limit/filter errors flow into our JSON errorHandler
function runUpload(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('File too large. Maximum size is 5 MB.', 400));
      }
      return next(err);
    });
  };
}

router.post(
  '/food-image',
  authorize('donor', 'admin'),
  runUpload(uploadFoodImage),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Please attach a food image file under field "image".', 400);
    }

    const imageUrl = `/uploads/food/${req.file.filename}`;
    res.status(201).json({
      success: true,
      message: 'Food image uploaded successfully.',
      data: {
        imageUrl,
        filename: req.file.filename,
        size: req.file.size,
      },
    });
  })
);

router.post(
  '/ngo-document',
  authorize('ngo'),
  runUpload(uploadNgoDocument),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Please attach a verification document under field "document".', 400);
    }

    const documentUrl = `/uploads/ngo-docs/${req.file.filename}`;
    req.user.ngoVerification.documentUrls = [
      ...(req.user.ngoVerification.documentUrls || []),
      documentUrl,
    ];
    await req.user.save();

    await recordAudit({
      actorId: req.user._id,
      actorRole: 'ngo',
      action: 'NGO_DOCUMENT_UPLOADED',
      targetModel: 'User',
      targetId: req.user._id,
      summary: `NGO "${req.user.organizationName || req.user.name}" uploaded a verification document`,
      metadata: { documentUrl },
    });

    res.status(201).json({
      success: true,
      message: 'Verification document uploaded successfully.',
      data: {
        documentUrl,
        documentUrls: req.user.ngoVerification.documentUrls,
      },
    });
  })
);

export default router;
