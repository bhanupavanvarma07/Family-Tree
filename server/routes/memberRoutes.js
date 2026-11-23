import { Router } from 'express';
import {
  addMember,
  updateMember,
  softDeleteMember,
  restoreMember,
  permanentlyDeleteMember,
  claimProfile,
} from '../controllers/memberController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole, requireMemberFamilyRole } from '../middleware/checkRole.js';

const router = Router();

// All member endpoints require authentication
router.use(requireAuth);

// Creation requires editor or owner permission on familyId
router.post('/', requireFamilyRole(['owner', 'editor']), addMember);

// Mutation endpoints strictly protected against IDOR
router.put('/:id', requireMemberFamilyRole(['owner', 'editor']), updateMember);
router.post('/:id/archive', requireMemberFamilyRole(['owner', 'editor']), softDeleteMember);
router.post('/:id/restore', requireMemberFamilyRole(['owner', 'editor']), restoreMember);
router.delete('/:id', requireMemberFamilyRole(['owner', 'editor']), permanentlyDeleteMember);

// Claim profile requires authentication and family access
router.post('/:id/claim', requireMemberFamilyRole(['owner', 'editor', 'viewer']), claimProfile);

export default router;
