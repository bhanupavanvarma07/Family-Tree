import crypto from 'crypto';
import PushSubscription from '../models/PushSubscription.js';
import FamilyMember from '../models/FamilyMember.js';
import FamilyUnion from '../models/FamilyUnion.js';
import Family from '../models/Family.js';
import { getFamilyParticipantIds } from '../services/chatAuthService.js';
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
      body: `Hi ${req.user.name?.split(' ')[0] || 'there'}, background family alerts are active!`,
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

function timingSafeMatch(provided = '', expected = '') {
  const bufA = Buffer.from(String(provided));
  const bufB = Buffer.from(String(expected));
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * POST /api/push/cron/daily-milestones
 * Triggered once per day by GitHub Actions / Render Cron using `x-cron-secret`.
 * Dispatches birthday, memorial, and wedding anniversary push alerts for today's dates.
 */
export async function runDailyMilestonesPush(req, res, next) {
  try {
    const expectedSecret = (process.env.CRON_SECRET || '').trim();
    if (!expectedSecret) {
      return res.status(503).json({
        success: false,
        message: 'CRON_SECRET is not configured on the server.',
      });
    }

    const providedSecret = req.headers['x-cron-secret'] || '';
    if (!timingSafeMatch(providedSecret, expectedSecret)) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized cron secret.',
      });
    }

    if (!isPushConfigured()) {
      return res.json({ success: true, configured: false, notificationsSent: 0 });
    }

    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const day = now.getUTCDate();

    const [membersToday, unionsToday] = await Promise.all([
      FamilyMember.find({
        isDeleted: false,
        $or: [
          { 'dateOfBirth.month': month, 'dateOfBirth.day': day },
          { isAlive: false, 'dateOfDeath.month': month, 'dateOfDeath.day': day },
        ],
      })
        .select('familyId firstName lastName isAlive dateOfBirth dateOfDeath')
        .lean(),
      FamilyUnion.find({
        'marriageDate.month': month,
        'marriageDate.day': day,
      })
        .select('familyId partner1Id partner2Id marriageDate')
        .populate('partner1Id', 'firstName')
        .populate('partner2Id', 'firstName')
        .lean(),
    ]);

    const eventsByFamily = new Map();
    const addEvent = (famId, evt) => {
      const fid = famId?.toString();
      if (!fid) return;
      const list = eventsByFamily.get(fid) || [];
      list.push(evt);
      eventsByFamily.set(fid, list);
    };

    membersToday.forEach((m) => {
      if (m.dateOfBirth?.month === month && m.dateOfBirth?.day === day) {
        addEvent(m.familyId, `🎂 ${m.firstName} ${m.lastName || ''}'s Birthday is today!`);
      }
      if (!m.isAlive && m.dateOfDeath?.month === month && m.dateOfDeath?.day === day) {
        addEvent(m.familyId, `🕯️ Remembering ${m.firstName} ${m.lastName || ''} today.`);
      }
    });

    unionsToday.forEach((u) => {
      const p1 = u.partner1Id?.firstName || 'Partner 1';
      const p2 = u.partner2Id?.firstName || 'Partner 2';
      addEvent(u.familyId, `💍 ${p1} & ${p2}'s Wedding Anniversary is today!`);
    });

    let totalSent = 0;
    for (const [famId, summaries] of eventsByFamily.entries()) {
      const [family, participantIds] = await Promise.all([
        Family.findById(famId).select('familyName').lean(),
        getFamilyParticipantIds(famId),
      ]);
      if (participantIds.length === 0 || summaries.length === 0) continue;

      const title = `${family?.familyName || 'Family'} Milestone Reminder`;
      const body =
        summaries.length === 1
          ? summaries[0].trim()
          : `${summaries[0].trim()} (+${summaries.length - 1} more today)`;

      const result = await sendPushToUsers(participantIds, {
        title,
        body,
        tag: `milestones-${famId}-${month}-${day}`,
        url: '/tree',
        familyId: famId,
      });
      totalSent += result.sent || 0;
    }

    return res.json({
      success: true,
      familiesWithMilestones: eventsByFamily.size,
      notificationsSent: totalSent,
    });
  } catch (error) {
    next(error);
  }
}
