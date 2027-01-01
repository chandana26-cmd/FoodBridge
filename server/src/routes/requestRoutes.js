import { Router } from 'express';
import {
  approveRequest,
  cancelRequest,
  confirmComplete,
  createRequest,
  listRequests,
  markCollected,
  rejectRequest,
} from '../controllers/requestController.js';
import {
  authenticate,
  authorize,
  requireVerifiedNGO,
} from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateZod.js';
import {
  createRequestSchema,
  idParamSchema,
  reasonSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listRequests);
router.post(
  '/',
  authorize('ngo'),
  requireVerifiedNGO,
  validateBody(createRequestSchema),
  createRequest
);
router.patch(
  '/:id/approve',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  approveRequest
);
router.patch(
  '/:id/reject',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  validateBody(reasonSchema),
  rejectRequest
);
router.patch(
  '/:id/collected',
  authorize('ngo', 'admin'),
  validateParams(idParamSchema),
  markCollected
);
router.patch(
  '/:id/complete',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  confirmComplete
);
router.patch(
  '/:id/cancel',
  authorize('ngo', 'admin'),
  validateParams(idParamSchema),
  validateBody(reasonSchema),
  cancelRequest
);

export default router;
