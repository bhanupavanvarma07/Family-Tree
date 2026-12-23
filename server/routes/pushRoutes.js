import { Router } from 'express';
import {
  getPublicKey,
  subscribePush,
  unsubscribePush,
  sendTestPush,
  runDailyMilestonesPush,
} from '../controllers/pushController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Cron endpoint authenticated via shared x-cron-secret header (timing-safe)
router.post('/cron/daily-milestones', runDailyMilestonesPush);

router.use(requireAuth);

router.get('/vapid-public-key', getPublicKey);
router.post('/subscribe', subscribePush);
router.post('/unsubscribe', unsubscribePush);
router.post('/test', sendTestPush);

export default router;
