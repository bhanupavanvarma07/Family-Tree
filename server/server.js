import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config();

import express from 'express';
import http from 'http';
import mongoose from 'mongoose';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import { validateRuntimeConfig } from './config/authConfig.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimiter.js';
import { sanitizeInputs } from './utils/sanitizer.js';
import logger from './utils/logger.js';

import authRoutes from './routes/authRoutes.js';
import familyRoutes from './routes/familyRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import unionRoutes from './routes/unionRoutes.js';
import relationshipRoutes from './routes/relationshipRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import invitationRoutes from './routes/invitationRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import suggestionRoutes from './routes/suggestionRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import { initChatSocket } from './socket/chatSocket.js';

const app = express();
let PORT = parseInt(process.env.PORT || '5001', 10);

// Parse allowed client origins (supports comma-separated list and strips trailing slashes)
const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
const allowedOrigins = rawClientUrl
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Always permit local development origins in non-production only
if (process.env.NODE_ENV !== 'production') {
  ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173'].forEach((url) => {
    if (!allowedOrigins.includes(url)) allowedOrigins.push(url);
  });
}

// Trust proxy for secure cookies and rate-limiting when behind reverse proxies (Render, AWS, Nginx)
app.set('trust proxy', 1);

// Disable X-Powered-By header
app.disable('x-powered-by');

// Enforce HTTPS in production
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// 1. HTTP Security Headers with Helmet (including CSP)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://accounts.google.com/gsi/client'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com/gsi/style'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://res.cloudinary.com',
          'https://images.unsplash.com',
          'https://lh3.googleusercontent.com',
          'https://*.googleusercontent.com',
        ],
        mediaSrc: ["'self'", 'blob:', 'data:', 'https://res.cloudinary.com'],
        connectSrc: [
          "'self'",
          ...allowedOrigins,
          'https://*.onrender.com',
          'wss://*.onrender.com',
          'https://*.up.railway.app',
          'wss://*.up.railway.app',
          'https://*.railway.app',
          'wss://*.railway.app',
          ...(process.env.NODE_ENV !== 'production' ? ['ws://localhost:*', 'ws://127.0.0.1:*'] : []),
          'https://accounts.google.com',
          'https://oauth2.googleapis.com',
          'https://res.cloudinary.com',
          'https://images.unsplash.com',
          'https://*.googleusercontent.com',
        ],
        frameSrc: ["'self'", 'https://accounts.google.com'],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. Strict CORS Configuration supporting multi-origin and clean URLs
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server) or matching allowedOrigins
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (
        allowedOrigins.includes(cleanOrigin) ||
        (process.env.NODE_ENV !== 'production' && cleanOrigin.startsWith('http://localhost:'))
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Blocked by CORS policy: Origin ${origin} is not allowed.`));
      }
    },
    credentials: true,
  })
);

// 3. Payload Size Limits to Prevent Denial of Service
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4. NoSQL Injection Prevention: scrubs '$' and '.' from incoming payloads
app.use(
  mongoSanitize({
    replaceWith: '_',
    onSanitize: ({ req, key }) => {
      logger.warn(`Sanitized potential NoSQL injection operator in field: ${key}`);
    },
  })
);

// 5. XSS Input Sanitization: strips dangerous HTML and script tags from text inputs
app.use(sanitizeInputs);

// 6. Cookie Parser
app.use(cookieParser());

// 7. Prevent browser/proxy caching of private & auth API responses + Apply General Rate Limiter
app.use('/api/', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
});
app.use('/api/', generalApiLimiter);

// Health Check Endpoint with live MongoDB readiness
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady || process.env.NODE_ENV === 'test' ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    service: 'F@milyTree API',
    database: dbReady ? 'connected' : 'disconnected',
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// Mount Protected & Audited API Routes
app.use('/api/auth', authRoutes);
app.use('/api/families', familyRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/unions', unionRoutes);
app.use('/api/relationships', relationshipRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/suggestions', suggestionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/feedback', feedbackRoutes);

// Ensure unknown /api/* routes return structured JSON 404 (never raw HTML)
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Serve static client assets in production if client/dist exists (supports all-in-one fullstack deployment)
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use(errorHandler);

function startServer(httpServer, portToTry) {
  httpServer.listen(portToTry, () => {
    PORT = portToTry;
    console.log(`🚀 F@milyTree API Server running on port ${portToTry}`);
    console.log(`🌐 Accepting client requests from: ${allowedOrigins.join(', ')}`);
  });

  httpServer.removeAllListeners('error');
  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`⚠️ Port ${portToTry} is occupied. Trying next port: ${portToTry + 1}...`);
        startServer(httpServer, portToTry + 1);
      } else {
        console.error(`🚨 Fatal: Port ${portToTry} is already in use in production!`);
        process.exit(1);
      }
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });

  httpServer.requestTimeout = 30000;
  httpServer.headersTimeout = 35000;
  httpServer.keepAliveTimeout = 65000;

  return httpServer;
}

let activeServer = null;

async function startApp() {
  try {
    validateRuntimeConfig();
    // Connect to MongoDB first
    await connectDB();

    const httpServer = http.createServer(app);
    initChatSocket(httpServer, allowedOrigins);

    // Start API + Socket.io only after database connection (migrations live in server/scripts/backfillFamilyCodes.js)
    activeServer = startServer(httpServer, PORT);
  } catch (error) {
    console.error('F@milyTree startup failed:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Closing server gracefully...`);
  if (activeServer) {
    await new Promise((resolve) => activeServer.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (process.env.NODE_ENV !== 'test') {
  startApp();
}

export { app, startApp };
export default app;
