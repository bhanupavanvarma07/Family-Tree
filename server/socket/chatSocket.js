import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ChatMessage from '../models/ChatMessage.js';
import { getAccessSecret } from '../config/authConfig.js';
import { getUserFamilyIds, verifyConversationAccess, doUsersShareFamily } from '../services/chatAuthService.js';
import { checkUserFamilyPermission } from '../middleware/checkRole.js';
import logger from '../utils/logger.js';

let ioInstance = null;

// Track live sockets per authenticated userId: Map<userId, Set<socketId>>
const userSockets = new Map();

export function getIO() {
  return ioInstance;
}

export function isUserOnline(userId) {
  if (!userId) return false;
  const sockets = userSockets.get(userId.toString());
  return Boolean(sockets && sockets.size > 0);
}

export function getOnlineUserIds() {
  return Array.from(userSockets.keys());
}

/**
 * Emits a live tree sync event to everyone actively viewing `family:${familyId}`.
 */
export function emitTreeUpdated(familyId, actorUserId = null, summary = 'Family tree updated') {
  if (!ioInstance || !familyId) return;
  ioInstance.to(`family:${familyId.toString()}`).emit('tree:updated', {
    familyId: familyId.toString(),
    actorUserId: actorUserId ? actorUserId.toString() : null,
    summary,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Checks whether targetUserId currently has an active socket joined inside `conv:<conversationId>`.
 */
export function isUserViewingConversation(userId, conversationId) {
  if (!ioInstance || !userId || !conversationId) return false;
  const sockets = userSockets.get(userId.toString());
  if (!sockets || sockets.size === 0) return false;
  const room = ioInstance.sockets.adapter.rooms.get(`conv:${conversationId.toString()}`);
  if (!room) return false;
  for (const sid of sockets) {
    if (room.has(sid)) return true;
  }
  return false;
}

async function emitPresenceToUserFamilies(userId, isOnline, lastSeenAt = null) {
  if (!ioInstance) return;
  try {
    const familyIds = await getUserFamilyIds(userId);
    const payload = { userId: userId.toString(), isOnline, lastSeenAt };
    familyIds.forEach((fid) => {
      ioInstance.to(`family:${fid}`).emit('presence:update', payload);
    });
  } catch (err) {
    logger.warn('Presence broadcast failed', { message: err.message });
  }
}

export function initChatSocket(httpServer, allowedOrigins = []) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const cleanOrigin = origin.replace(/\/$/, '');
        if (
          allowedOrigins.includes(cleanOrigin) ||
          (process.env.NODE_ENV !== 'production' &&
            (cleanOrigin.startsWith('http://localhost:') || cleanOrigin.startsWith('http://127.0.0.1:')))
        ) {
          return callback(null, true);
        }
        return callback(new Error(`Socket CORS blocked origin: ${origin}`));
      },
      credentials: true,
    },
    pingTimeout: 25000,
    pingInterval: 20000,
  });

  // Authenticate every WebSocket handshake with short-lived Bearer Access JWT
  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication required for chat connection.'));
      }

      const decoded = jwt.verify(token, getAccessSecret());
      const user = await User.findById(decoded.id).select('_id name avatarUrl');
      if (!user) {
        return next(new Error('User not found.'));
      }

      socket.userId = user._id.toString();
      socket.userName = user.name;
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket authentication token.'));
    }
  });

  ioInstance.on('connection', async (socket) => {
    const uid = socket.userId;

    let set = userSockets.get(uid);
    const wasOffline = !set || set.size === 0;
    if (!set) {
      set = new Set();
      userSockets.set(uid, set);
    }
    set.add(socket.id);

    // Join personal room & authorized family rooms
    socket.join(`user:${uid}`);
    try {
      const familyIds = await getUserFamilyIds(uid);
      familyIds.forEach((fid) => socket.join(`family:${fid}`));
    } catch (err) {
      logger.warn('Failed joining initial family rooms', { message: err.message });
    }

    if (wasOffline) {
      emitPresenceToUserFamilies(uid, true, null);
    }

    // Allow client to join newly created/joined family rooms dynamically
    socket.on('family:subscribe', async ({ familyId } = {}) => {
      try {
        const perm = await checkUserFamilyPermission(uid, familyId, ['owner', 'editor', 'viewer']);
        if (perm.allowed) {
          socket.join(`family:${familyId.toString()}`);
        }
      } catch {}
    });

    // Join specific conversation room (verified against MongoDB permissions)
    socket.on('chat:join', async ({ conversationId } = {}, ack) => {
      try {
        const access = await verifyConversationAccess(uid, conversationId);
        if (!access.allowed) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden' });
          return;
        }
        const roomName = `conv:${conversationId}`;
        socket.join(roomName);
        if (typeof ack === 'function') ack({ ok: true });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Failed to join room' });
      }
    });

    socket.on('chat:leave', ({ conversationId } = {}) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    // Typing indicator inside an authorized conversation room
    socket.on('chat:typing', async ({ conversationId, isTyping } = {}) => {
      if (!conversationId) return;
      const roomName = `conv:${conversationId}`;
      if (!socket.rooms.has(roomName)) {
        const access = await verifyConversationAccess(uid, conversationId);
        if (!access.allowed) return;
        socket.join(roomName);
      }
      socket.to(roomName).emit('chat:typing', {
        conversationId,
        userId: uid,
        userName: socket.userName,
        isTyping: Boolean(isTyping),
      });
    });

    // Mark messages in conversation as delivered / read via socket for live double/blue ticks
    socket.on('chat:mark_read', async ({ conversationId } = {}) => {
      try {
        const access = await verifyConversationAccess(uid, conversationId);
        if (!access.allowed) return;

        const nowResult = await ChatMessage.updateMany(
          {
            conversationId,
            senderId: { $ne: uid },
            readBy: { $ne: uid },
            deletedForEveryone: false,
          },
          {
            $addToSet: { deliveredTo: uid, readBy: uid },
          }
        );

        if (nowResult.modifiedCount > 0) {
          const payload = {
            conversationId,
            userId: uid,
            delivered: true,
            read: true,
          };
          ioInstance.to(`conv:${conversationId}`).emit('chat:receipt_update', payload);
          access.participantIds.forEach((pid) => {
            if (pid !== uid) {
              ioInstance.to(`user:${pid}`).emit('chat:receipt_update', payload);
            }
          });
        }
      } catch (err) {
        logger.warn('Socket mark_read failed', { message: err.message });
      }
    });

    socket.on('disconnect', async () => {
      const current = userSockets.get(uid);
      if (current) {
        current.delete(socket.id);
        if (current.size === 0) {
          userSockets.delete(uid);
          const lastSeenAt = new Date();
          await User.findByIdAndUpdate(uid, { lastSeenAt }).catch(() => {});
          emitPresenceToUserFamilies(uid, false, lastSeenAt);
        }
      }
    });

    // 1-on-1 WebRTC Audio/Video Call Signaling (strictly restricted to relatives sharing a tree)
    const relayCallSignal = async (eventName, payload = {}, ack) => {
      try {
        const { targetUserId } = payload;
        if (!targetUserId || targetUserId === uid) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Invalid call recipient.' });
          return;
        }
        const allowed = await doUsersShareFamily(uid, targetUserId.toString());
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Forbidden: recipient does not share a family tree.' });
          return;
        }
        if (eventName === 'call:offer' && !isUserOnline(targetUserId)) {
          if (typeof ack === 'function') ack({ ok: false, offline: true, message: 'Relative is currently offline.' });
          return;
        }
        ioInstance.to(`user:${targetUserId.toString()}`).emit(eventName, {
          ...payload,
          fromUserId: uid,
          fromName: socket.userName,
        });
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, message: 'Signaling error.' });
      }
    };

    socket.on('call:offer', (payload, ack) => relayCallSignal('call:offer', payload, ack));
    socket.on('call:answer', (payload, ack) => relayCallSignal('call:answer', payload, ack));
    socket.on('call:ice', (payload, ack) => relayCallSignal('call:ice', payload, ack));
    socket.on('call:reject', (payload, ack) => relayCallSignal('call:reject', payload, ack));
    socket.on('call:end', (payload, ack) => relayCallSignal('call:end', payload, ack));
  });

  return ioInstance;
}
