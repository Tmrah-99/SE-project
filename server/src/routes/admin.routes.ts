import { Router } from 'express';
import {
  exportStationReport,
  getStationAnalytics,
  getStationManagerDashboard,
} from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();
const manager = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN')];

router.get('/dashboard', ...manager, getStationManagerDashboard);
router.get('/analytics', ...manager, getStationAnalytics);
router.get('/reports', ...manager, exportStationReport);

export default router;
