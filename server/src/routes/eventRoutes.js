import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  listEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validateZod.js';
import { eventSchema, idParamSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listEvents);
router.post('/', authorize('donor', 'admin'), validateBody(eventSchema), createEvent);
router.patch(
  '/:id',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  validateBody(eventSchema.partial()),
  updateEvent
);
router.delete(
  '/:id',
  authorize('donor', 'admin'),
  validateParams(idParamSchema),
  deleteEvent
);

export default router;
