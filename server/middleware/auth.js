import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../utils/logger.js';

const ACCESS_SECRET = process.env.JWT_SECRET || 'super_secret_familytree_access_key_2026';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'super_secret_familytree_refresh_key_2026';

export async function requireAuth(req, res, next) {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      // Check if refreshToken cookie is present as a fallback
      if (req.cookies?.refreshToken) {
        try {
          const decodedRefresh = jwt.verify(req.cookies.refreshToken, REFRESH_SECRET);
          const user = await User.findById(decodedRefresh.id).select('+refreshToken');
          if (user && user.refreshToken === req.cookies.refreshToken) {
            req.user = user;
            return next();
          }
        } catch (e) {}
      }

      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
    }

    try {
      const decoded = jwt.verify(token, ACCESS_SECRET);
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
      // If access token expired, try to fallback to refreshToken cookie
      if (err.name === 'TokenExpiredError' && req.cookies?.refreshToken) {
        try {
          const decodedRefresh = jwt.verify(req.cookies.refreshToken, REFRESH_SECRET);
          const user = await User.findById(decodedRefresh.id).select('+refreshToken');
          if (user && user.refreshToken === req.cookies.refreshToken) {
            req.user = user;
            return next();
          }
        } catch (refreshErr) {}
      }

      logger.securityViolation({
        type: 'INVALID_AUTH_TOKEN',
        ip: req.ip || req.connection.remoteAddress,
        target: req.originalUrl,
        details: err.message,
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token.',
      });
    }
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

// Optional Auth middleware: authenticates if token is valid, but allows guest access if not
export async function optionalAuth(req, res, next) {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, ACCESS_SECRET);
        const user = await User.findById(decoded.id);
        if (user) req.user = user;
      } catch (e) {
        if (req.cookies?.refreshToken) {
          try {
            const decodedRefresh = jwt.verify(req.cookies.refreshToken, REFRESH_SECRET);
            const user = await User.findById(decodedRefresh.id);
            if (user) req.user = user;
          } catch (re) {}
        }
      }
    }
    next();
  } catch (err) {
    next();
  }
}
