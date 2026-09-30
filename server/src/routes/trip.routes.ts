import { Router } from 'express';
import { planTrip } from '../controllers/trip.controller';

const router = Router();

router.post('/plan', planTrip);

export default router;
