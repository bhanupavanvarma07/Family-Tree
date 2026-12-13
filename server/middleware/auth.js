import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { getAccessSecret } from '../config/authConfig.js';

/**
 * Requires a valid, short-lived Bearer Access Token.
 * Refresh cookies are intentionally NOT accepted directly on resource routes;
 * clients must exchange their HTTP-only refresh cookie via POST /api/auth/refresh.
 */
export async function requireAuth(req, res, next) {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
    }

    const decoded = jwt.verify(token, getAccessSecret());
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account associated with token no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    logger.securityViolation({
      type: 'INVALID_AUTH_TOKEN',
      ip: req.ip || req.connection?.remoteAddress,
      target: req.originalUrl,
      details: err.message,
    });

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

/**
 * Optional Auth middleware: attaches req.user if a valid Bearer Access Token is present.
 */
export async function optionalAuth(req, res, next) {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = jwt.verify(token, getAccessSecret());
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }
    return next();
  } catch (err) {
    return next();
  }
}
