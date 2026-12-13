import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { getAccessSecret, getRefreshSecret, hashToken } from '../config/authConfig.js';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

function generateTokens(userId) {
  const accessToken = jwt.sign(
    { id: userId, jti: crypto.randomUUID() },
    getAccessSecret(),
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { id: userId, jti: crypto.randomUUID() },
    getRefreshSecret(),
    { expiresIn: '7d' }
  );
  return { accessToken, refreshToken };
}

function hasValidCsrfGuard(req) {
  // Custom header triggers CORS preflight, blocking cross-site CSRF form/fetch submits
  const xRequestedWith = req.get('x-requested-with');
  if (xRequestedWith && xRequestedWith.toLowerCase() === 'xmlhttprequest') {
    return true;
  }
  return process.env.NODE_ENV === 'test';
}

function getRefreshTokenCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true, // Prevents XSS theft
    secure: isProd,
    // Cross-domain deployments (e.g. Vercel frontend + Render backend) require SameSite=None and Secure=true
    sameSite: process.env.COOKIE_SAMESITE || (isProd ? 'none' : 'lax'),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
}

function setRefreshTokenCookie(res, token) {
  res.cookie('refreshToken', token, getRefreshTokenCookieOptions());
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// POST /api/auth/register
export async function register(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields.' });
    }

    const cleanEmail = email.toLowerCase().trim();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long and contain both letters and numbers.',
      });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      logger.authAttempt({ success: false, email: cleanEmail, ip, method: 'register', reason: 'Email already exists' });
      return res.status(400).json({ success: false, message: 'Email address is already registered.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password,
    });

    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    setRefreshTokenCookie(res, refreshToken);

    logger.authAttempt({ success: true, email: cleanEmail, ip, method: 'register' });

    res.status(201).json({
      success: true,
      user: user.toSafeObject(),
      accessToken,
    });
  } catch (error) {
    logger.authAttempt({ success: false, email: req.body?.email, ip, method: 'register', reason: error.message });
    next(error);
  }
}

// POST /api/auth/login
export async function login(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail }).select('+password');

    if (!user) {
      logger.authAttempt({ success: false, email: cleanEmail, ip, method: 'login', reason: 'User not found' });
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (!user.password) {
      logger.authAttempt({ success: false, email: cleanEmail, ip, method: 'login', reason: 'Registered via Google' });
      return res.status(400).json({
        success: false,
        message: 'This account was registered using Google Sign-In. Please sign in with Google.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.authAttempt({ success: false, email: cleanEmail, ip, method: 'login', reason: 'Incorrect password' });
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    setRefreshTokenCookie(res, refreshToken);

    logger.authAttempt({ success: true, email: cleanEmail, ip, method: 'login' });

    res.json({
      success: true,
      user: user.toSafeObject(),
      accessToken,
    });
  } catch (error) {
    logger.authAttempt({ success: false, email: req.body?.email, ip, method: 'login', reason: error.message });
    next(error);
  }
}

// POST /api/auth/refresh
export async function refreshToken(req, res, next) {
  try {
    if (!hasValidCsrfGuard(req)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Missing CSRF request header.' });
    }

    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'No refresh token provided.' });
    }

    const decoded = jwt.verify(token, getRefreshSecret());
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || !user.refreshToken || user.refreshToken !== hashToken(token)) {
      if (user?.refreshToken) {
        user.refreshToken = null;
        await user.save();
      }
      return res.status(401).json({ success: false, message: 'Invalid or revoked refresh token.' });
    }

    // Refresh Token Rotation: issue new access token AND new hashed refresh token
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);
    user.refreshToken = hashToken(newRefreshToken);
    await user.save();

    setRefreshTokenCookie(res, newRefreshToken);

    res.json({
      success: true,
      accessToken,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Refresh token expired or invalid.' });
  }
}

// POST /api/auth/logout
export async function logout(req, res, next) {
  try {
    if (!hasValidCsrfGuard(req)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Missing CSRF request header.' });
    }

    const token = req.cookies?.refreshToken;
    if (token) {
      try {
        const decoded = jwt.decode(token);
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, { refreshToken: null });
        }
      } catch (e) {}
    }

    const cookieOpts = getRefreshTokenCookieOptions();
    delete cookieOpts.maxAge; // Ensure immediate expiration
    res.clearCookie('refreshToken', cookieOpts);

    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/forgot-password (Generate Expiring Password Reset Token)
export async function forgotPassword(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide an email address.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });

    // Prevent user enumeration: always return same message regardless of whether user exists
    if (!user) {
      logger.authAttempt({ success: false, email: cleanEmail, ip, method: 'forgot-password', reason: 'Email not found' });
      return res.json({
        success: true,
        message: 'If an account exists with this email address, a password reset link has been dispatched.',
      });
    }

    // Generate crypto reset token (expires in 15 mins)
    const resetToken = user.generatePasswordResetToken();
    await user.save();

    logger.info(`Password reset token generated for ${cleanEmail} (expires in 15 mins)`);

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;

    // In a production environment with email SMTP, email would be dispatched here.
    // For local dev / audit, return resetUrl safely in non-production.
    res.json({
      success: true,
      message: 'If an account exists with this email address, a password reset link has been dispatched.',
      ...(process.env.NODE_ENV !== 'production' && { resetUrl, resetToken }),
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/reset-password/:token (Verify & Apply New Password)
export async function resetPassword(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  try {
    const rawToken = req.params.token || req.body.token;
    const { password } = req.body;

    if (!rawToken || !password) {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required.' });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long and contain both letters and numbers.',
      });
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Find user by hash and verify it has NOT expired
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      logger.authAttempt({ success: false, ip, method: 'reset-password', reason: 'Invalid or expired token' });
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired. Please request a new link.',
      });
    }

    // Update password, clear reset tokens, and revoke previous refresh tokens (session termination)
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.refreshToken = undefined;
    await user.save();

    // Generate fresh session tokens
    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    setRefreshTokenCookie(res, refreshToken);

    logger.authAttempt({ success: true, email: user.email, ip, method: 'reset-password' });

    res.json({
      success: true,
      message: 'Password reset successfully. You are now signed in.',
      user: user.toSafeObject(),
      accessToken,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/verify-email/:token (Email Verification)
export async function verifyEmail(req, res, next) {
  try {
    const rawToken = req.params.token;
    if (!rawToken) {
      return res.status(400).json({ success: false, message: 'Verification token is required.' });
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await User.findOne({
      verificationToken: tokenHash,
      verificationTokenExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Verification link is invalid or has expired.',
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpire = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Email verified successfully!',
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/me
export async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

// POST /api/auth/google
export async function googleAuth(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential token is required.' });
    }

    if (process.env.NODE_ENV === 'production' && !GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        success: false,
        message: 'Google Sign-In is not configured on the server.',
      });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID || undefined,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      logger.authAttempt({ success: false, ip, method: 'google', reason: 'Invalid Google token' });
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google credential token.',
      });
    }

    const { email, email_verified: emailVerified, name, picture, sub: googleId } = payload;
    if (!email || emailVerified === false) {
      return res.status(400).json({ success: false, message: 'Google account must have a verified email address.' });
    }

    const cleanEmail = email.toLowerCase();
    let user = await User.findOne({ email: cleanEmail });

    if (!user) {
      user = await User.create({
        name: name || cleanEmail.split('@')[0],
        email: cleanEmail,
        authProvider: 'google',
        googleId,
        avatarUrl: picture || '',
        isVerified: true,
      });
    } else {
      let modified = false;
      if (!user.googleId) {
        user.googleId = googleId;
        modified = true;
      }
      if (!user.avatarUrl && picture) {
        user.avatarUrl = picture;
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    }

    const { accessToken, refreshToken } = generateTokens(user._id);
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    setRefreshTokenCookie(res, refreshToken);

    logger.authAttempt({ success: true, email: cleanEmail, ip, method: 'google' });

    res.json({
      success: true,
      user: user.toSafeObject(),
      accessToken,
    });
  } catch (error) {
    logger.authAttempt({ success: false, ip, method: 'google', reason: error.message });
    next(error);
  }
}
