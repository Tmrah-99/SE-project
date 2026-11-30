import { Router } from 'express';
import authRoutes from './auth.routes';
import stationRoutes from './station.routes';
import sessionRoutes from './session.routes';
import reviewRoutes from './review.routes';
import favoriteRoutes from './favorite.routes';
import tripRoutes from './trip.routes';
import adminRoutes from './admin.routes';
import superadminRoutes from './superadmin.routes';
import vehicleRoutes from './vehicle.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/stations', stationRoutes);
router.use('/sessions', sessionRoutes);
router.use('/reviews', reviewRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/trip', tripRoutes);
router.use('/admin', adminRoutes);
router.use('/superadmin', superadminRoutes);
router.use('/vehicles', vehicleRoutes);

export default router;
