import { Router } from 'express';
import {
  getAuditLogs,
  getNgoApplications,
  getUsers,
  verifyNgo,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateZod.js';
import { idParamSchema, verifyNgoSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/users', getUsers);
router.get('/ngos', getNgoApplications);
router.patch(
  '/ngos/:id/verify',
  validateParams(idParamSchema),
  validateBody(verifyNgoSchema),
  verifyNgo
);
router.get('/audit-logs', getAuditLogs);

export default router;
