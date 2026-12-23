import { Router } from 'express';
import {
  getPublicKey,
  subscribePush,
  unsubscribePush,
  sendTestPush,
} from '../controllers/pushController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/vapid-public-key', getPublicKey);
router.post('/subscribe', subscribePush);
router.post('/unsubscribe', unsubscribePush);
router.post('/test', sendTestPush);

export default router;
