import { Router } from 'express';
import {
  createFamily,
  joinFamilyByCode,
  getMyFamilies,
  getFamilyById,
  updateFamily,
  getCompleteTree,
  updateFamilyLayout,
  getFamilyMemberships,
  updateMembershipRole,
  removeMembership,
  importTreeData,
  deleteFamily,
} from '../controllers/familyController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole } from '../middleware/checkRole.js';
import { joinFamilyLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.post('/', createFamily);
router.post('/join', joinFamilyLimiter, joinFamilyByCode);
router.get('/', getMyFamilies);
router.get('/:id', requireFamilyRole(['owner', 'editor', 'viewer']), getFamilyById);
router.put('/:id', requireFamilyRole(['owner']), updateFamily);
router.delete('/:id', requireFamilyRole(['owner']), deleteFamily);
router.get('/:id/tree', requireFamilyRole(['owner', 'editor', 'viewer']), getCompleteTree);
router.put('/:id/layout', requireFamilyRole(['owner', 'editor']), updateFamilyLayout);
router.post('/:id/import', requireFamilyRole(['owner', 'editor']), importTreeData);

// Collaborator memberships
router.get('/:id/memberships', requireFamilyRole(['owner', 'editor', 'viewer']), getFamilyMemberships);
router.put('/:id/memberships/:membershipId', requireFamilyRole(['owner']), updateMembershipRole);
router.delete('/:id/memberships/:membershipId', requireFamilyRole(['owner']), removeMembership);

export default router;
