import { Router } from 'express';
import { addReview, replyToReview, deleteReview } from '../controllers/review.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.post('/station/:stationId', authenticate, addReview);
router.post('/:reviewId/reply', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), replyToReview);
router.delete('/:reviewId', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), deleteReview);

export default router;
