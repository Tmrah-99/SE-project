import { Router } from 'express';
import {
  startSession,
  updateTelemetry,
  stopSession,
  getUserSessions,
  getActiveSession,
} from '../controllers/session.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/start', startSession);
router.patch('/:id/telemetry', updateTelemetry);
router.post('/:id/stop', stopSession);
router.get('/history', getUserSessions);
router.get('/active', getActiveSession);

export default router;
