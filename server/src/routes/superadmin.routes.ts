import { Router } from 'express';
import {
  getPlatformOverview,
  getAllUsers,
  updateUserRole,
  toggleUserStatus,
} from '../controllers/superadmin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireRole('SUPER_ADMIN'));

router.get('/overview', getPlatformOverview);
router.get('/users', getAllUsers);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', toggleUserStatus);

export default router;
