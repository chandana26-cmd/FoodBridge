import { Router } from 'express';
import { getImpactDashboard } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/impact', authenticate, getImpactDashboard);

export default router;
