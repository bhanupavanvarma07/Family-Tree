import { Router } from 'express';
import { getActivityLogs } from '../controllers/activityController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole } from '../middleware/checkRole.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireFamilyRole(['owner', 'editor', 'viewer']), getActivityLogs);

export default router;
