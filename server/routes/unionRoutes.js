import { Router } from 'express';
import { createUnion, updateUnion, deleteUnion } from '../controllers/unionController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole, requireUnionFamilyRole } from '../middleware/checkRole.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireFamilyRole(['owner', 'editor']), createUnion);
router.put('/:id', requireUnionFamilyRole(['owner', 'editor']), updateUnion);
router.delete('/:id', requireUnionFamilyRole(['owner', 'editor']), deleteUnion);

export default router;
