import { Router } from 'express';
import { getStationManagerDashboard } from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.get(
  '/dashboard',
  authenticate,
  requireRole('ADMIN', 'SUPER_ADMIN'),
  getStationManagerDashboard
);

export default router;
