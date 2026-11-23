import { Router } from 'express';
import {
  sendInvitation,
  getFamilyInvitations,
  verifyInvitation,
  acceptInvitation,
  revokeInvitation,
} from '../controllers/invitationController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFamilyRole } from '../middleware/checkRole.js';
import { invitationLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public route to inspect invite before logging in / accepting
router.get('/verify/:token', verifyInvitation);

// Authenticated routes
router.use(requireAuth);

router.post('/', invitationLimiter, requireFamilyRole(['owner', 'editor']), sendInvitation);
router.get('/', requireFamilyRole(['owner', 'editor', 'viewer']), getFamilyInvitations);
router.post('/accept/:token', acceptInvitation);
router.delete('/:id', revokeInvitation);

export default router;
