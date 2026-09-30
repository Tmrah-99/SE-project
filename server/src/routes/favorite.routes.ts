import { Router } from 'express';
import { toggleFavorite, getUserFavorites } from '../controllers/favorite.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/toggle/:stationId', toggleFavorite);
router.get('/', getUserFavorites);

export default router;
