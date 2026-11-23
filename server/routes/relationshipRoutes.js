import { Router } from 'express';
import { addRelationship, deleteRelationship } from '../controllers/relationshipController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole, requireRelationshipFamilyRole } from '../middleware/checkRole.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireFamilyRole(['owner', 'editor']), addRelationship);
router.delete('/:id', requireRelationshipFamilyRole(['owner', 'editor']), deleteRelationship);

export default router;
