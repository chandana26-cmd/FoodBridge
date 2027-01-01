import { Router } from 'express';
import {
  cancelDonation,
  createDonation,
  getDonationById,
  listDonations,
  updateDonation,
} from '../controllers/donationController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateZod.js';
import {
  donationCreateSchema,
  donationUpdateSchema,
  idParamSchema,
  reasonSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listDonations);
router.get('/:id', validateParams(idParamSchema), getDonationById);
router.post(
  '/',
  authorize('donor', 'admin'),
  validateBody(donationCreateSchema),
  createDonation
);
router.patch(
  '/:id',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  validateBody(donationUpdateSchema),
  updateDonation
);
router.patch(
  '/:id/cancel',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  validateBody(reasonSchema),
  cancelDonation
);

export default router;
