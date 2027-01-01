import { Router } from 'express';
import {
  getNotifications,
  markAllRead,
  markRead,
  triggerExpiryCheck,
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';
import { validateParams } from '../middleware/validateZod.js';
import { idParamSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.post('/check-expiry', triggerExpiryCheck);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', validateParams(idParamSchema), markRead);

export default router;
