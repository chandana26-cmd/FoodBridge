import { Router } from 'express';
import {
  collected,
  distribute,
  handover,
  listPickups,
  schedulePickup,
} from '../controllers/pickupController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateZod.js';
import {
  confirmDistributionSchema,
  idParamSchema,
  schedulePickupSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listPickups);
router.post(
  '/',
  authorize('donor', 'ngo', 'admin'),
  validateBody(schedulePickupSchema),
  schedulePickup
);
router.patch(
  '/:id/collected',
  authorize('ngo', 'admin'),
  validateParams(idParamSchema),
  collected
);
router.patch(
  '/:id/handover',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  handover
);
router.patch(
  '/:id/distribute',
  authorize('ngo', 'admin'),
  validateParams(idParamSchema),
  validateBody(confirmDistributionSchema),
  distribute
);

export default router;
