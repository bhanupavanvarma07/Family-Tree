import { Router } from 'express';
import {
  createSuggestion,
  getSuggestions,
  approveSuggestion,
  rejectSuggestion,
} from '../controllers/suggestionController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole } from '../middleware/checkRole.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireFamilyRole(['owner', 'editor', 'viewer']), getSuggestions);
router.post('/', requireFamilyRole(['owner', 'editor', 'viewer']), createSuggestion);
router.post('/:id/approve', approveSuggestion);
router.post('/:id/reject', rejectSuggestion);

export default router;
