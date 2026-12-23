import PushSubscription from '../models/PushSubscription.js';
import { getVapidPublicKey, isPushConfigured, sendPushToUsers } from '../services/pushService.js';

export async function getPublicKey(req, res) {
  const publicKey = getVapidPublicKey();
  return res.json({
    success: true,
    configured: isPushConfigured(),
    publicKey,
  });
}

export async function subscribePush(req, res, next) {
  try {
    const { endpoint, keys } = req.body || {};
    if (
      typeof endpoint !== 'string' ||
      !endpoint.startsWith('https://') ||
      !keys ||
      typeof keys.p256dh !== 'string' ||
      typeof keys.auth !== 'string' ||
      !keys.p256dh.trim() ||
      !keys.auth.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid HTTPS Web Push subscription endpoint and encryption keys are required.',
      });
    }

    const userAgent = String(req.headers['user-agent'] || '').slice(0, 240);

    await PushSubscription.findOneAndUpdate(
      { endpoint: endpoint.trim() },
      {
        $set: {
          userId: req.user._id,
          endpoint: endpoint.trim(),
          keys: {
            p256dh: keys.p256dh.trim(),
            auth: keys.auth.trim(),
          },
          userAgent,
          lastUsedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({
      success: true,
      message: 'Background push notifications enabled for this device.',
    });
  } catch (error) {
    next(error);
  }
}

export async function unsubscribePush(req, res, next) {
  try {
    const { endpoint } = req.body || {};
    if (endpoint && typeof endpoint === 'string') {
      await PushSubscription.deleteOne({ userId: req.user._id, endpoint: endpoint.trim() });
    } else {
      await PushSubscription.deleteMany({ userId: req.user._id });
    }
    return res.json({
      success: true,
      message: 'Background push notifications disabled.',
    });
  } catch (error) {
    next(error);
  }
}

export async function sendTestPush(req, res, next) {
  try {
    if (!isPushConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'VAPID keys are not configured on the server yet.',
      });
    }

    const result = await sendPushToUsers([req.user._id], {
      title: 'F@milyTree Notifications Ready',
      body: `Hi ${req.user.name?.split(' ')[0] || 'there'}, background family chat alerts are active!`,
      tag: 'familytree-push-test',
      url: '/tree',
    });

    if (result.sent === 0) {
      return res.status(400).json({
        success: false,
        message: 'No active push subscription found for your account on this device.',
      });
    }

    return res.json({
      success: true,
      message: `Sent test notification to ${result.sent} device(s).`,
    });
  } catch (error) {
    next(error);
  }
}
