import rateLimit from 'express-rate-limit';

/**
 * Rate Limiter for Authentication Endpoints (Login, Register, Forgot Password, Reset Password)
 * Restricts brute force attacks and credential stuffing: 10 attempts per 15 minutes per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
  },
});

/**
 * Password Reset Limiter (Stricter: max 5 requests per hour)
 */
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please wait an hour before trying again.',
  },
});

/**
 * General API Endpoint Rate Limiter
 * Restricts general scraping and DDoS: 300 requests per 15 minutes per IP.
 */
export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});

/**
 * File Upload Limiter
 * Restricts abuse of cloud storage quotas: 30 uploads per 15 minutes.
 */
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Upload limit exceeded. Please wait a few minutes before uploading more images.',
  },
});

/**
 * Invitation / Sharing Limiter
 * Restricts invitation email spam: 25 invites per 15 minutes.
 */
export const invitationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many invitations generated. Please wait a few minutes before generating more.',
  },
});

/**
 * Refresh Token Limiter
 * Allows normal rotation while guarding against refresh endpoint abuse: 60 per 15 minutes.
 */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many session refresh attempts. Please sign in again.',
  },
});

/**
 * Join-by-Code Limiter
 * Guards against brute-forcing short readable Family Codes: 20 per 15 minutes.
 */
export const joinFamilyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many join attempts. Please double-check your Family ID and try again shortly.',
  },
});

/**
 * Chat Messaging Burst Rate Limiter
 * Guards against automated chat/notification spam: 60 messages per minute.
 */
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'You are sending messages too quickly. Please pause a moment.',
  },
});
