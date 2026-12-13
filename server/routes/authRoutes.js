import { Router } from 'express';
import {
  register,
  login,
  googleAuth,
  refreshToken,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, passwordResetLimiter, refreshLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Rate-limited authentication & registration endpoints
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/google', authLimiter, googleAuth);

// Password recovery with strict rate limiting
router.post('/forgot-password', passwordResetLimiter, forgotPassword);
router.post('/reset-password/:token', passwordResetLimiter, resetPassword);
router.post('/reset-password', passwordResetLimiter, resetPassword);

// Email verification
router.post('/verify-email/:token', verifyEmail);
router.get('/verify-email/:token', verifyEmail);

// Session management
router.post('/refresh', refreshLimiter, refreshToken);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
