import { Router } from 'express';
import {
  forgotPassword,
  getMe,
  login,
  register,
  resetPassword,
  resubmitVerification,
} from '../controllers/authController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validateZod.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  resubmitVerificationSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/forgot-password', validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validateBody(resetPasswordSchema), resetPassword);
router.get('/me', authenticate, getMe);
router.patch(
  '/ngo/verification',
  authenticate,
  authorize('ngo'),
  validateBody(resubmitVerificationSchema),
  resubmitVerification
);

export default router;
