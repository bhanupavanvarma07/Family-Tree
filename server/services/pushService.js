import webpush from 'web-push';
import PushSubscription from '../models/PushSubscription.js';
import logger from '../utils/logger.js';

let configuredSignature = null;

function ensureVapidConfigured() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:support@familytree.app').trim();

  if (!publicKey || !privateKey) {
    return false;
  }

  const sig = `${subject}|${publicKey}|${privateKey}`;
  if (configuredSignature !== sig) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredSignature = sig;
  }
  return true;
}

export function isPushConfigured() {
  return Boolean(
    (process.env.VAPID_PUBLIC_KEY || '').trim() &&
    (process.env.VAPID_PRIVATE_KEY || '').trim()
  );
}

export function getVapidPublicKey() {
  const key = (process.env.VAPID_PUBLIC_KEY || '').trim();
  return isPushConfigured() ? key : null;
}

/**
 * Dispatches a Web Push notification payload to all active subscriptions owned by recipientUserIds.
 * Automatically prunes 404/410 expired browser subscriptions.
 */
export async function sendPushToUsers(recipientUserIds = [], payload = {}) {
  if (!ensureVapidConfigured()) {
    return { configured: false, sent: 0 };
  }

  const ids = [...new Set((recipientUserIds || []).map((id) => id.toString()).filter(Boolean))];
  if (ids.length === 0) {
    return { configured: true, sent: 0 };
  }

  const subscriptions = await PushSubscription.find({ userId: { $in: ids } }).lean();
  if (subscriptions.length === 0) {
    return { configured: true, sent: 0 };
  }

  const bodyString = JSON.stringify({
    title: payload.title || 'F@milyTree Message',
    body: payload.body || 'You have a new message from your family',
    icon: payload.icon || '/icon.svg',
    badge: payload.badge || '/icon.svg',
    tag: payload.tag || 'familytree-chat',
    data: {
      url: payload.url || '/tree',
      conversationId: payload.conversationId || null,
      familyId: payload.familyId || null,
    },
  });

  let sent = 0;
  const expiredIds = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          bodyString,
          { TTL: 60 * 60 * 12 } // 12 hours
        );
        sent += 1;
      } catch (err) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          expiredIds.push(sub._id);
        } else {
          logger.warn('Web Push delivery warning', {
            statusCode: err?.statusCode,
            message: err?.message,
          });
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await PushSubscription.deleteMany({ _id: { $in: expiredIds } }).catch(() => {});
  }

  return { configured: true, sent, pruned: expiredIds.length };
}
