import { Router } from 'express';
import { addReview, replyToReview } from '../controllers/review.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.post('/station/:stationId', authenticate, addReview);
router.post('/:reviewId/reply', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), replyToReview);

export default router;
