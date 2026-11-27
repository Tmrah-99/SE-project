import { Router } from 'express';
import {
  getStations,
  getNearestStations,
  getStationById,
  createStation,
  updateStation,
  deleteStation,
  updateStationStatus,
  setMaintenanceMode,
  updateStationOperations,
  overrideConnectorAvailability,
  updateStationPricing,
} from '../controllers/station.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();
const manager = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN')];

router.get('/', getStations);
router.get('/nearest', getNearestStations);
router.get('/:id', getStationById);

// Station management (Admin / Super Admin)
router.post('/', ...manager, createStation);
router.put('/:id', ...manager, updateStation);
router.delete('/:id', ...manager, deleteStation);

// Operations & availability control
router.patch('/:id/status', ...manager, updateStationStatus);
router.patch('/:id/maintenance', ...manager, setMaintenanceMode);
router.put('/:id/operations', ...manager, updateStationOperations);
router.put('/:id/pricing', ...manager, updateStationPricing);
router.patch('/:id/connectors/:connectorId/availability', ...manager, overrideConnectorAvailability);

export default router;
