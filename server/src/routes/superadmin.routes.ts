import { Router } from 'express';
import {
  getPlatformOverview,
  getAllUsers,
  createUserAccount,
  updateUserRole,
  toggleUserStatus,
  resetUserPassword,
  unlockUserAccount,
  getActivityLogs,
  getSystemSettings,
  updateSystemSettings,
} from '../controllers/superadmin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireRole('SUPER_ADMIN'));

router.get('/overview', getPlatformOverview);
router.get('/users', getAllUsers);
router.post('/users', createUserAccount);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', toggleUserStatus);
router.patch('/users/:id/reset-password', resetUserPassword);
router.patch('/users/:id/unlock', unlockUserAccount);
router.get('/activity-log', getActivityLogs);
router.get('/settings', getSystemSettings);
router.put('/settings', updateSystemSettings);

export default router;
