import { Router } from 'express';
import {
  getStations,
  getNearestStations,
  getStationById,
  createStation,
  updateStation,
  deleteStation,
  updateStationStatus,
} from '../controllers/station.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.get('/', getStations);
router.get('/nearest', getNearestStations);
router.get('/:id', getStationById);

// Protected routes (Admin / Super Admin)
router.post('/', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), createStation);
router.put('/:id', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), updateStation);
router.delete('/:id', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), deleteStation);
router.patch('/:id/status', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), updateStationStatus);

export default router;
