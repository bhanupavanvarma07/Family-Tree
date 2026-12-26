import mongoose from 'mongoose';
import Family from '../models/Family.js';
import FamilyMembership from '../models/FamilyMembership.js';
import User from '../models/User.js';
import ChatConversation from '../models/ChatConversation.js';
import ChatMessage from '../models/ChatMessage.js';
import { checkUserFamilyPermission } from '../middleware/checkRole.js';
import {
  doUsersShareFamily,
  getFamilyParticipantIds,
  getUserFamilyIds,
  verifyConversationAccess,
} from '../services/chatAuthService.js';
import { getIO, isUserOnline, isUserViewingConversation } from '../socket/chatSocket.js';
import { sendPushToUsers } from '../services/pushService.js';
import { deleteFromCloudinaryByUrl } from '../config/cloudinary.js';

const SAFE_TEXT_MAX = 4000;

function isValidMediaUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://')) return true;
  if (
    process.env.NODE_ENV !== 'production' &&
    (trimmed.startsWith('data:image/') || trimmed.startsWith('data:audio/'))
  ) {
    return true;
  }
  return false;
}

function formatMessageDoc(msg) {
  const obj = typeof msg.toObject === 'function' ? msg.toObject() : msg;
  if (obj.deletedForEveryone) {
    return {
      ...obj,
      text: '',
      mediaUrl: '',
      reactions: [],
    };
  }
  return obj;
}

function getPreviewLabel(type, text, poll) {
  if (type === 'image') return text ? `📷 ${text}` : '📷 Photo';
  if (type === 'audio') return '🎤 Voice message';
  if (type === 'poll') return `📊 ${poll?.question || 'Family Poll'}`;
  return text || '';
}

async function ensureFamilyConversation(familyId) {
  return ChatConversation.findOneAndUpdate(
    { familyId, type: 'family' },
    { $setOnInsert: { familyId, type: 'family', participants: [] } },
    { upsert: true, new: true }
  );
}

/**
 * GET /api/chat/conversations?familyId=...
 * Returns the active family's group chat, family collaborator contacts (with DM info & live online/lastSeen),
 * plus unread message counts.
 */
export async function getConversations(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    let activeFamilyId = req.query?.familyId;

    if (activeFamilyId) {
      const perm = await checkUserFamilyPermission(uid, activeFamilyId, ['owner', 'editor', 'viewer']);
      if (!perm.family) {
        return res.status(404).json({ success: false, message: 'Family tree not found.' });
      }
      if (!perm.allowed) {
        return res.status(403).json({ success: false, message: 'Access denied to this family chat.' });
      }
    } else {
      const userFamIds = await getUserFamilyIds(uid);
      activeFamilyId = userFamIds[0] || null;
    }

    if (!activeFamilyId) {
      return res.json({
        success: true,
        familyGroup: null,
        contacts: [],
        conversations: [],
        totalUnread: 0,
      });
    }

    const [family, groupConv, memberships] = await Promise.all([
      Family.findById(activeFamilyId).select('familyName familyCode createdBy').lean(),
      ensureFamilyConversation(activeFamilyId),
      FamilyMembership.find({ familyId: activeFamilyId, status: 'active' })
        .populate('userId', 'name email avatarUrl lastSeenAt')
        .lean(),
    ]);

    // Build unified unique contact list (creator + active memberships)
    const contactMap = new Map();
    if (family?.createdBy) {
      const ownerUser = await User.findById(family.createdBy)
        .select('name email avatarUrl lastSeenAt')
        .lean();
      if (ownerUser) {
        contactMap.set(ownerUser._id.toString(), {
          userId: ownerUser._id.toString(),
          name: ownerUser.name,
          avatarUrl: ownerUser.avatarUrl || '',
          lastSeenAt: ownerUser.lastSeenAt || null,
          isOnline: isUserOnline(ownerUser._id),
          role: 'owner',
        });
      }
    }

    memberships.forEach((m) => {
      const u = m.userId;
      if (!u || !u._id) return;
      const id = u._id.toString();
      if (!contactMap.has(id)) {
        contactMap.set(id, {
          userId: id,
          name: u.name,
          avatarUrl: u.avatarUrl || '',
          lastSeenAt: u.lastSeenAt || null,
          isOnline: isUserOnline(id),
          role: m.role,
        });
      }
    });

    const otherContacts = Array.from(contactMap.values()).filter((c) => c.userId !== uidStr);

    // Find all existing DM conversations involving current user and other family contacts
    const dmKeys = otherContacts.map((c) => [uidStr, c.userId].sort().join('_'));
    const dmConvs = dmKeys.length
      ? await ChatConversation.find({ type: 'dm', dmKey: { $in: dmKeys } }).lean()
      : [];
    const dmByOtherId = new Map();
    dmConvs.forEach((dc) => {
      const other = (dc.participants || []).find((p) => p.toString() !== uidStr)?.toString();
      if (other) dmByOtherId.set(other, dc);
    });

    const allConvIds = [groupConv._id, ...dmConvs.map((d) => d._id)];

    // Compute unread counts per conversation in a single aggregation query
    const unreadAgg = await ChatMessage.aggregate([
      {
        $match: {
          conversationId: { $in: allConvIds },
          senderId: { $ne: uid },
          deletedForEveryone: false,
          deletedFor: { $ne: uid },
          readBy: { $ne: uid },
        },
      },
      { $group: { _id: '$conversationId', count: { $sum: 1 } } },
    ]);

    const unreadMap = new Map();
    unreadAgg.forEach((row) => unreadMap.set(row._id.toString(), row.count));

    const familyGroupPayload = {
      _id: groupConv._id,
      type: 'family',
      familyId: activeFamilyId,
      title: `${family?.familyName || 'Family'} Chat`,
      subtitle: `${contactMap.size} member${contactMap.size === 1 ? '' : 's'}`,
      participantCount: contactMap.size,
      pinnedMessageId: groupConv.pinnedMessageId || null,
      lastMessageAt: groupConv.lastMessageAt,
      lastMessageText: groupConv.lastMessageText,
      lastMessageType: groupConv.lastMessageType,
      lastMessageSenderId: groupConv.lastMessageSenderId,
      announcementsOnly: Boolean(groupConv.announcementsOnly),
      isMuted: (groupConv.mutedBy || []).some((m) => m.toString() === uidStr),
      unreadCount: unreadMap.get(groupConv._id.toString()) || 0,
    };

    const enrichedContacts = otherContacts
      .map((c) => {
        const dm = dmByOtherId.get(c.userId) || null;
        return {
          ...c,
          conversationId: dm ? dm._id.toString() : null,
          lastMessageAt: dm?.lastMessageAt || null,
          lastMessageText: dm?.lastMessageText || '',
          lastMessageType: dm?.lastMessageType || '',
          lastMessageSenderId: dm?.lastMessageSenderId || null,
          isMuted: (dm?.mutedBy || []).some((m) => m.toString() === uidStr),
          unreadCount: dm ? unreadMap.get(dm._id.toString()) || 0 : 0,
        };
      })
      .sort((a, b) => {
        const tA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const tB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        if (tA !== tB) return tB - tA;
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    const totalUnread =
      familyGroupPayload.unreadCount +
      enrichedContacts.reduce((acc, c) => acc + c.unreadCount, 0);

    return res.json({
      success: true,
      familyGroup: familyGroupPayload,
      contacts: enrichedContacts,
      totalUnread,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/dm
 * Opens or creates a canonical 1-on-1 DM conversation between two relatives sharing a family tree.
 */
export async function openOrCreateDM(req, res, next) {
  try {
    const uidStr = req.user._id.toString();
    const { targetUserId, familyId } = req.body || {};

    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ success: false, message: 'A valid target user ID is required.' });
    }
    if (targetUserId.toString() === uidStr) {
      return res.status(400).json({ success: false, message: 'Cannot start a direct chat with yourself.' });
    }

    const shareFamily = await doUsersShareFamily(uidStr, targetUserId.toString());
    if (!shareFamily) {
      return res.status(403).json({
        success: false,
        message: 'Direct messages are restricted to members sharing a family tree.',
      });
    }

    const dmKey = [uidStr, targetUserId.toString()].sort().join('_');
    const participants = [uidStr, targetUserId.toString()].sort();

    const conversation = await ChatConversation.findOneAndUpdate(
      { dmKey },
      {
        $setOnInsert: {
          type: 'dm',
          dmKey,
          participants,
          familyId: familyId && mongoose.Types.ObjectId.isValid(familyId) ? familyId : null,
        },
      },
      { upsert: true, new: true }
    );

    const targetUser = await User.findById(targetUserId)
      .select('name avatarUrl lastSeenAt')
      .lean();

    return res.json({
      success: true,
      conversation,
      peer: targetUser
        ? {
            userId: targetUser._id.toString(),
            name: targetUser.name,
            avatarUrl: targetUser.avatarUrl || '',
            lastSeenAt: targetUser.lastSeenAt || null,
            isOnline: isUserOnline(targetUser._id),
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/chat/conversations/:id/messages?before=...&limit=40
 */
export async function getMessages(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit || '45', 10), 1), 80);
    const before = req.query.before;

    const access = await verifyConversationAccess(uid, id);
    if (!access.conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden: no access to this conversation.' });
    }

    const query = {
      conversationId: id,
      deletedFor: { $ne: uid },
    };
    if (before && !Number.isNaN(Date.parse(before))) {
      query.createdAt = { $lt: new Date(before) };
    }

    const rawMessages = await ChatMessage.find(query)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .populate('senderId', 'name avatarUrl')
      .lean();

    const hasMore = rawMessages.length > limit;
    const sliced = hasMore ? rawMessages.slice(0, limit) : rawMessages;
    const chronological = sliced.reverse().map(formatMessageDoc);

    // Mark incoming messages in this batch as delivered (and emit live delivery receipt)
    const deliverRes = await ChatMessage.updateMany(
      {
        conversationId: id,
        senderId: { $ne: uid },
        deliveredTo: { $ne: uid },
        deletedForEveryone: false,
      },
      { $addToSet: { deliveredTo: uid } }
    );

    const io = getIO();
    if (io && deliverRes.modifiedCount > 0) {
      io.to(`conv:${id}`).emit('chat:receipt_update', {
        conversationId: id,
        userId: uid.toString(),
        delivered: true,
        read: false,
      });
    }

    let pinnedMessage = null;
    if (access.conversation.pinnedMessageId) {
      const pMsg = await ChatMessage.findById(access.conversation.pinnedMessageId)
        .populate('senderId', 'name avatarUrl')
        .lean();
      if (pMsg && !pMsg.deletedForEveryone) {
        pinnedMessage = formatMessageDoc(pMsg);
      }
    }

    return res.json({
      success: true,
      messages: chronological,
      hasMore,
      pinnedMessage,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/messages
 */
export async function sendMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;
    const {
      type = 'text',
      text = '',
      mediaUrl = '',
      mediaDurationSec = 0,
      poll = null,
      replyToId = null,
    } = req.body || {};

    const access = await verifyConversationAccess(uid, id);
    if (!access.conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden: cannot send to this conversation.' });
    }

    if (
      access.conversation.type === 'family' &&
      access.conversation.announcementsOnly &&
      !['owner', 'editor'].includes(access.role)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only Family Owners or Editors can send messages while Announcements-Only mode is enabled.',
      });
    }

    const cleanType = ['text', 'image', 'audio', 'poll'].includes(type) ? type : 'text';
    const cleanText = typeof text === 'string' ? text.trim().slice(0, SAFE_TEXT_MAX) : '';

    if (cleanType === 'text' && !cleanText) {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty.' });
    }

    if ((cleanType === 'image' || cleanType === 'audio') && !isValidMediaUrl(mediaUrl)) {
      return res.status(400).json({
        success: false,
        message: 'A valid uploaded HTTPS media URL is required.',
      });
    }

    let cleanPoll = undefined;
    if (cleanType === 'poll') {
      const q = typeof poll?.question === 'string' ? poll.question.trim().slice(0, 280) : '';
      const rawOpts = Array.isArray(poll?.options) ? poll.options : [];
      const cleanOpts = rawOpts
        .map((o, idx) => {
          const optText = typeof o === 'string' ? o.trim() : typeof o?.text === 'string' ? o.text.trim() : '';
          return optText ? { id: `opt_${idx + 1}`, text: optText.slice(0, 120), votes: [] } : null;
        })
        .filter(Boolean)
        .slice(0, 6);

      if (!q || cleanOpts.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'A poll requires a question and at least 2 options.',
        });
      }
      cleanPoll = {
        question: q,
        allowMultiple: Boolean(poll?.allowMultiple),
        options: cleanOpts,
      };
    }

    // Optional quote-reply (strictly scoped to the SAME conversation to prevent cross-chat leaks)
    let replyToSnapshot = undefined;
    if (replyToId && mongoose.Types.ObjectId.isValid(replyToId)) {
      const targetReply = await ChatMessage.findOne({
        _id: replyToId,
        conversationId: id,
        deletedForEveryone: false,
      })
        .populate('senderId', 'name')
        .lean();

      if (targetReply) {
        replyToSnapshot = {
          messageId: targetReply._id,
          senderId: targetReply.senderId?._id || targetReply.senderId,
          senderName: targetReply.senderId?.name || 'Family Member',
          text: getPreviewLabel(targetReply.type, targetReply.text).slice(0, 220),
          type: targetReply.type,
        };
      }
    }

    const recipientIds = access.participantIds.filter((pid) => pid !== uidStr);
    // Any online recipient receives delivery tick immediately
    const onlineRecipients = recipientIds.filter((pid) => isUserOnline(pid));
    const readingRecipients = recipientIds.filter((pid) => isUserViewingConversation(pid, id));

    const msg = await ChatMessage.create({
      conversationId: id,
      familyId: access.conversation.familyId || null,
      senderId: uid,
      type: cleanType,
      text: cleanType === 'poll' ? cleanPoll.question : cleanText,
      mediaUrl: cleanType === 'image' || cleanType === 'audio' ? mediaUrl.trim() : '',
      mediaDurationSec: cleanType === 'audio' ? Math.max(0, Math.min(600, Number(mediaDurationSec) || 0)) : 0,
      poll: cleanPoll,
      replyTo: replyToSnapshot,
      deliveredTo: [...new Set([uidStr, ...onlineRecipients, ...readingRecipients])],
      readBy: [...new Set([uidStr, ...readingRecipients])],
    });

    const preview = getPreviewLabel(cleanType, cleanText, cleanPoll).slice(0, 240);
    await ChatConversation.findByIdAndUpdate(id, {
      lastMessageAt: msg.createdAt,
      lastMessageText: preview,
      lastMessageType: cleanType,
      lastMessageSenderId: uid,
    });

    const populated = await ChatMessage.findById(msg._id)
      .populate('senderId', 'name avatarUrl')
      .lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${id}`).emit('chat:new_message', {
        conversationId: id,
        message: formatted,
      });

      // Notify every participant's user room for live unread badges & toast previews
      recipientIds.forEach((pid) => {
        io.to(`user:${pid}`).emit('chat:unread_bump', {
          conversationId: id,
          familyId: access.conversation.familyId ? access.conversation.familyId.toString() : null,
          senderId: uidStr,
          senderName: req.user.name,
          preview,
          type: cleanType,
          message: formatted,
        });
      });
    }

    // Background Web Push for recipients not currently focused in this chat room & not muted
    const mutedSet = new Set((access.conversation.mutedBy || []).map((x) => x.toString()));
    const pushTargets = recipientIds.filter(
      (pid) => !mutedSet.has(pid) && !isUserViewingConversation(pid, id)
    );
    if (pushTargets.length > 0) {
      let pushTitle = req.user.name || 'Family Message';
      if (access.conversation.type === 'family' && access.conversation.familyId) {
        const fam = await Family.findById(access.conversation.familyId).select('familyName').lean();
        if (fam?.familyName) {
          pushTitle = `${req.user.name} • ${fam.familyName}`;
        }
      }

      sendPushToUsers(pushTargets, {
        title: pushTitle,
        body: preview || 'Sent an attachment',
        tag: `conv-${id}`,
        url: `/tree?chat=${encodeURIComponent(id)}`,
        conversationId: id,
        familyId: access.conversation.familyId ? access.conversation.familyId.toString() : null,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: formatted,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/read
 */
export async function markConversationRead(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;

    const access = await verifyConversationAccess(uid, id);
    if (!access.conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const result = await ChatMessage.updateMany(
      {
        conversationId: id,
        senderId: { $ne: uid },
        readBy: { $ne: uid },
        deletedForEveryone: false,
      },
      { $addToSet: { deliveredTo: uid, readBy: uid } }
    );

    const io = getIO();
    if (io && result.modifiedCount > 0) {
      const payload = { conversationId: id, userId: uidStr, delivered: true, read: true };
      io.to(`conv:${id}`).emit('chat:receipt_update', payload);
      access.participantIds.forEach((pid) => {
        if (pid !== uidStr) {
          io.to(`user:${pid}`).emit('chat:receipt_update', payload);
        }
      });
    }

    return res.json({ success: true, markedCount: result.modifiedCount });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/chat/messages/:id
 */
export async function editMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;
    const cleanText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, SAFE_TEXT_MAX) : '';

    if (!cleanText) {
      return res.status(400).json({ success: false, message: 'Updated message text cannot be empty.' });
    }

    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const access = await verifyConversationAccess(uid, msg.conversationId);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    if (msg.senderId.toString() !== uid.toString()) {
      return res.status(403).json({ success: false, message: 'Only the sender can edit a message.' });
    }

    if (msg.deletedForEveryone || msg.type !== 'text') {
      return res.status(400).json({ success: false, message: 'Only active text messages can be edited.' });
    }

    msg.text = cleanText;
    msg.editedAt = new Date();
    await msg.save();

    if (
      access.conversation.lastMessageAt &&
      msg.createdAt &&
      Math.abs(access.conversation.lastMessageAt.getTime() - msg.createdAt.getTime()) < 1000
    ) {
      await ChatConversation.findByIdAndUpdate(msg.conversationId, {
        lastMessageText: cleanText.slice(0, 240),
      });
    }

    const populated = await ChatMessage.findById(msg._id).populate('senderId', 'name avatarUrl').lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${msg.conversationId}`).emit('chat:message_updated', {
        conversationId: msg.conversationId.toString(),
        message: formatted,
      });
    }

    return res.json({ success: true, message: formatted });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/chat/messages/:id?scope=me|everyone
 */
export async function deleteMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;
    const scope = req.query.scope === 'everyone' ? 'everyone' : 'me';

    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const access = await verifyConversationAccess(uid, msg.conversationId);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    if (scope === 'me') {
      await ChatMessage.findByIdAndUpdate(id, { $addToSet: { deletedFor: uid } });
      return res.json({ success: true, scope: 'me', messageId: id });
    }

    const isSender = msg.senderId.toString() === uid.toString();
    const isFamilyOwner = access.conversation.type === 'family' && access.role === 'owner';

    if (!isSender && !isFamilyOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the sender or family owner can delete a message for everyone.',
      });
    }

    const oldMediaUrl = msg.mediaUrl;
    msg.deletedForEveryone = true;
    msg.text = '';
    msg.mediaUrl = '';
    msg.reactions = [];
    await msg.save();

    if (oldMediaUrl) {
      deleteFromCloudinaryByUrl(oldMediaUrl).catch(() => {});
    }

    if (access.conversation.pinnedMessageId?.toString() === id) {
      await ChatConversation.findByIdAndUpdate(msg.conversationId, { pinnedMessageId: null });
    }
    if (
      access.conversation.lastMessageAt &&
      msg.createdAt &&
      Math.abs(access.conversation.lastMessageAt.getTime() - msg.createdAt.getTime()) < 1000
    ) {
      await ChatConversation.findByIdAndUpdate(msg.conversationId, {
        lastMessageText: '🚫 This message was deleted',
      });
    }

    const populated = await ChatMessage.findById(msg._id).populate('senderId', 'name avatarUrl').lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${msg.conversationId}`).emit('chat:message_updated', {
        conversationId: msg.conversationId.toString(),
        message: formatted,
      });
    }

    return res.json({ success: true, scope: 'everyone', message: formatted });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/messages/:id/react
 */
export async function reactToMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;
    const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim().slice(0, 12) : '';

    if (!emoji) {
      return res.status(400).json({ success: false, message: 'An emoji reaction is required.' });
    }

    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const access = await verifyConversationAccess(uid, msg.conversationId);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    if (msg.deletedForEveryone) {
      return res.status(400).json({ success: false, message: 'Cannot react to a deleted message.' });
    }

    const existingIdx = msg.reactions.findIndex(
      (r) => r.userId.toString() === uidStr && r.emoji === emoji
    );

    if (existingIdx >= 0) {
      msg.reactions.splice(existingIdx, 1);
    } else {
      // Allow 1 active reaction per user per message (WhatsApp behavior)
      msg.reactions = msg.reactions.filter((r) => r.userId.toString() !== uidStr);
      msg.reactions.push({ emoji, userId: uid });
    }
    await msg.save();

    const populated = await ChatMessage.findById(msg._id).populate('senderId', 'name avatarUrl').lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${msg.conversationId}`).emit('chat:message_updated', {
        conversationId: msg.conversationId.toString(),
        message: formatted,
      });
    }

    return res.json({ success: true, message: formatted });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/pin
 */
export async function togglePinMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;
    const { messageId } = req.body || {};

    const access = await verifyConversationAccess(uid, id);
    if (!access.conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    if (access.conversation.type === 'family' && !['owner', 'editor'].includes(access.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only family owners or editors can pin family announcements.',
      });
    }

    let pinnedMessage = null;
    let nextPinnedId = null;

    if (messageId) {
      if (!mongoose.Types.ObjectId.isValid(messageId)) {
        return res.status(400).json({ success: false, message: 'Invalid message ID.' });
      }
      const target = await ChatMessage.findOne({
        _id: messageId,
        conversationId: id,
        deletedForEveryone: false,
      })
        .populate('senderId', 'name avatarUrl')
        .lean();

      if (!target) {
        return res.status(404).json({ success: false, message: 'Message not found in this conversation.' });
      }
      nextPinnedId = target._id;
      pinnedMessage = formatMessageDoc(target);
    }

    await ChatConversation.findByIdAndUpdate(id, { pinnedMessageId: nextPinnedId });

    const io = getIO();
    if (io) {
      io.to(`conv:${id}`).emit('chat:pin_updated', {
        conversationId: id,
        pinnedMessage,
      });
    }

    return res.json({ success: true, pinnedMessage });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/messages/:id/star
 * Toggles personal star bookmark on a message.
 */
export async function toggleStarMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;

    const msg = await ChatMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const access = await verifyConversationAccess(uid, msg.conversationId);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const idx = (msg.starredBy || []).findIndex((u) => u.toString() === uidStr);
    if (idx >= 0) {
      msg.starredBy.splice(idx, 1);
    } else {
      msg.starredBy.push(uid);
    }
    await msg.save();

    const populated = await ChatMessage.findById(msg._id).populate('senderId', 'name avatarUrl').lean();
    return res.json({ success: true, message: formatMessageDoc(populated) });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/messages/:id/forward
 * Forwards an authorized message to another authorized family/DM conversation.
 */
export async function forwardMessage(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;
    const { targetConversationId } = req.body || {};

    if (!targetConversationId || !mongoose.Types.ObjectId.isValid(targetConversationId)) {
      return res.status(400).json({ success: false, message: 'A valid target conversation ID is required.' });
    }

    const sourceMsg = await ChatMessage.findById(id);
    if (!sourceMsg || sourceMsg.deletedForEveryone) {
      return res.status(404).json({ success: false, message: 'Source message not found.' });
    }

    const [srcAccess, dstAccess] = await Promise.all([
      verifyConversationAccess(uid, sourceMsg.conversationId),
      verifyConversationAccess(uid, targetConversationId),
    ]);

    if (!srcAccess.allowed || !dstAccess.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden: access denied to source or target conversation.' });
    }

    if (
      dstAccess.conversation.type === 'family' &&
      dstAccess.conversation.announcementsOnly &&
      !['owner', 'editor'].includes(dstAccess.role)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Target family chat is currently restricted to Announcements-Only.',
      });
    }

    const recipientIds = dstAccess.participantIds.filter((pid) => pid !== uidStr);
    const onlineRecipients = recipientIds.filter((pid) => isUserOnline(pid));
    const readingRecipients = recipientIds.filter((pid) => isUserViewingConversation(pid, targetConversationId));

    const fwd = await ChatMessage.create({
      conversationId: targetConversationId,
      familyId: dstAccess.conversation.familyId || null,
      senderId: uid,
      type: sourceMsg.type === 'system' ? 'text' : sourceMsg.type,
      text: sourceMsg.text || '',
      mediaUrl: sourceMsg.mediaUrl || '',
      mediaDurationSec: sourceMsg.mediaDurationSec || 0,
      forwarded: true,
      deliveredTo: [...new Set([uidStr, ...onlineRecipients, ...readingRecipients])],
      readBy: [...new Set([uidStr, ...readingRecipients])],
    });

    const preview = getPreviewLabel(fwd.type, fwd.text).slice(0, 240);
    await ChatConversation.findByIdAndUpdate(targetConversationId, {
      lastMessageAt: fwd.createdAt,
      lastMessageText: preview,
      lastMessageType: fwd.type,
      lastMessageSenderId: uid,
    });

    const populated = await ChatMessage.findById(fwd._id).populate('senderId', 'name avatarUrl').lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${targetConversationId}`).emit('chat:new_message', {
        conversationId: targetConversationId,
        message: formatted,
      });
      recipientIds.forEach((pid) => {
        io.to(`user:${pid}`).emit('chat:unread_bump', {
          conversationId: targetConversationId,
          familyId: dstAccess.conversation.familyId ? dstAccess.conversation.familyId.toString() : null,
          senderId: uidStr,
          senderName: req.user.name,
          preview: `↪ ${preview}`,
          type: fwd.type,
          message: formatted,
        });
      });
    }

    const mutedSet = new Set((dstAccess.conversation.mutedBy || []).map((x) => x.toString()));
    const pushTargets = recipientIds.filter(
      (pid) => !mutedSet.has(pid) && !isUserViewingConversation(pid, targetConversationId)
    );
    if (pushTargets.length > 0) {
      sendPushToUsers(pushTargets, {
        title: req.user.name || 'Forwarded Family Message',
        body: `↪ ${preview}`,
        tag: `conv-${targetConversationId}`,
        url: `/tree?chat=${encodeURIComponent(targetConversationId)}`,
        conversationId: targetConversationId,
      }).catch(() => {});
    }

    return res.status(201).json({ success: true, message: formatted });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/mute
 */
export async function toggleMuteConversation(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;

    const access = await verifyConversationAccess(uid, id);
    if (!access.allowed || !access.conversation) {
      return res.status(access.conversation ? 403 : 404).json({ success: false, message: 'Conversation unavailable.' });
    }

    const conv = access.conversation;
    const idx = (conv.mutedBy || []).findIndex((x) => x.toString() === uidStr);
    let isMuted = false;
    if (idx >= 0) {
      conv.mutedBy.splice(idx, 1);
      isMuted = false;
    } else {
      conv.mutedBy.push(uid);
      isMuted = true;
    }
    await conv.save();

    return res.json({ success: true, isMuted });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/conversations/:id/settings
 * Owner-only settings (e.g., toggle announcementsOnly for Family Group Chat).
 */
export async function updateConversationSettings(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;

    const access = await verifyConversationAccess(uid, id);
    if (!access.allowed || !access.conversation) {
      return res.status(access.conversation ? 403 : 404).json({ success: false, message: 'Conversation unavailable.' });
    }

    if (access.conversation.type !== 'family' || access.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only the Family Owner can change group messaging settings.',
      });
    }

    access.conversation.announcementsOnly = Boolean(req.body?.announcementsOnly);
    await access.conversation.save();

    const io = getIO();
    if (io) {
      io.to(`conv:${id}`).emit('chat:settings_updated', {
        conversationId: id,
        announcementsOnly: access.conversation.announcementsOnly,
      });
    }

    return res.json({
      success: true,
      announcementsOnly: access.conversation.announcementsOnly,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/chat/messages/:id/vote
 * Casts or toggles a vote on a Poll message inside an authorized conversation.
 */
export async function votePoll(req, res, next) {
  try {
    const uid = req.user._id;
    const uidStr = uid.toString();
    const { id } = req.params;
    const { optionId } = req.body || {};

    if (!optionId || typeof optionId !== 'string') {
      return res.status(400).json({ success: false, message: 'A valid poll optionId is required.' });
    }

    const msg = await ChatMessage.findById(id);
    if (!msg || msg.deletedForEveryone || msg.type !== 'poll' || !msg.poll?.options?.length) {
      return res.status(404).json({ success: false, message: 'Active poll not found.' });
    }

    const access = await verifyConversationAccess(uid, msg.conversationId);
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const targetOpt = msg.poll.options.find((o) => o.id === optionId);
    if (!targetOpt) {
      return res.status(400).json({ success: false, message: 'Poll option not found.' });
    }

    const alreadyVotedTarget = (targetOpt.votes || []).some((v) => v.toString() === uidStr);

    if (!msg.poll.allowMultiple) {
      msg.poll.options.forEach((o) => {
        o.votes = (o.votes || []).filter((v) => v.toString() !== uidStr);
      });
    }

    if (alreadyVotedTarget) {
      targetOpt.votes = (targetOpt.votes || []).filter((v) => v.toString() !== uidStr);
    } else {
      targetOpt.votes.push(uid);
    }

    msg.markModified('poll');
    await msg.save();

    const populated = await ChatMessage.findById(msg._id).populate('senderId', 'name avatarUrl').lean();
    const formatted = formatMessageDoc(populated);

    const io = getIO();
    if (io) {
      io.to(`conv:${msg.conversationId}`).emit('chat:message_updated', {
        conversationId: msg.conversationId.toString(),
        message: formatted,
      });
    }

    return res.json({ success: true, message: formatted });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/chat/conversations/:id/media
 * Returns shared photos and voice notes for the conversation's Shared Media Gallery tab.
 */
export async function getConversationMedia(req, res, next) {
  try {
    const uid = req.user._id;
    const { id } = req.params;

    const access = await verifyConversationAccess(uid, id);
    if (!access.conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found.' });
    }
    if (!access.allowed) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const media = await ChatMessage.find({
      conversationId: id,
      type: { $in: ['image', 'audio'] },
      deletedForEveryone: false,
      deletedFor: { $ne: uid },
      mediaUrl: { $ne: '' },
    })
      .sort({ createdAt: -1 })
      .limit(80)
      .populate('senderId', 'name avatarUrl')
      .lean();

    return res.json({ success: true, media });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/chat/ice-servers
 * Returns STUN/TURN ICE server configuration for 1-on-1 WebRTC calls.
 */
export async function getIceServers(req, res) {
  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  const turnUrl = (process.env.TURN_URL || '').trim();
  const turnUsername = (process.env.TURN_USERNAME || '').trim();
  const turnCredential = (process.env.TURN_CREDENTIAL || '').trim();

  if (turnUrl) {
    iceServers.push({
      urls: turnUrl.split(',').map((u) => u.trim()).filter(Boolean),
      ...(turnUsername ? { username: turnUsername } : {}),
      ...(turnCredential ? { credential: turnCredential } : {}),
    });
  }

  return res.json({
    success: true,
    hasTurn: Boolean(turnUrl),
    iceServers,
  });
}
