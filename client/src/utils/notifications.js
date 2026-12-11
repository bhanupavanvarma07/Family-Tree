/**
 * Important Date Notifications, Recurring Calendar (.ics) Reminders, and WhatsApp Wishes
 */

const ALERTS_ENABLED_KEY = 'familytree_milestone_alerts_enabled';
const SENT_LOG_KEY = 'familytree_milestone_alerts_sent';

export function areMilestoneAlertsEnabled() {
  try {
    return localStorage.getItem(ALERTS_ENABLED_KEY) === 'true';
  } catch (e) {
    return false;
  }
}

export function setMilestoneAlertsEnabled(val) {
  try {
    localStorage.setItem(ALERTS_ENABLED_KEY, String(Boolean(val)));
  } catch (e) {}
}

export function getNotificationPermissionState() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function requestMilestoneNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    setMilestoneAlertsEnabled(true);
    return 'granted';
  }
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    setMilestoneAlertsEnabled(true);
  }
  return result;
}

async function showBrowserNotification(title, body, tag) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icon.svg',
          badge: '/icon.svg',
          vibrate: [150, 80, 150],
          data: { url: '/tree' },
        });
        return true;
      }
    }
  } catch (e) {
    // Fallback to standard Notification API
  }

  try {
    new Notification(title, {
      body,
      tag,
      icon: '/icon.svg',
    });
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Checks upcoming milestones (today, tomorrow, or within 3 days) and dispatches deduplicated
 * browser notifications once per milestone per calendar day.
 */
export async function triggerUpcomingMilestoneNotifications(milestones = [], familyName = 'Your Family Tree') {
  if (!areMilestoneAlertsEnabled()) return [];
  if (getNotificationPermissionState() !== 'granted') return [];

  const todayKey = new Date().toISOString().slice(0, 10);
  let sentMap = {};
  try {
    sentMap = JSON.parse(localStorage.getItem(SENT_LOG_KEY) || '{}');
  } catch (e) {
    sentMap = {};
  }

  const due = (milestones || []).filter(m => m.daysUntil !== null && m.daysUntil <= 3);
  const triggered = [];

  for (const item of due.slice(0, 5)) {
    const dedupKey = `${todayKey}_${item.id}`;
    if (sentMap[dedupKey]) continue;

    const whenText =
      item.daysUntil === 0
        ? 'Today!'
        : item.daysUntil === 1
          ? 'Tomorrow'
          : `In ${item.daysUntil} days`;

    const emoji =
      item.type === 'birthday' ? '🎂' : item.type === 'anniversary' ? '💍' : '🕯️';

    const title = `${emoji} ${item.title} — ${whenText}`;
    const body = `${item.subtitle} (${item.dateLabel}) in ${familyName}`;

    const ok = await showBrowserNotification(title, body, item.id);
    if (ok) {
      sentMap[dedupKey] = true;
      triggered.push(item);
    }
  }

  // Prune old date keys
  const cleanedMap = {};
  Object.entries(sentMap).forEach(([k, v]) => {
    if (k.startsWith(todayKey)) cleanedMap[k] = v;
  });

  try {
    localStorage.setItem(SENT_LOG_KEY, JSON.stringify(cleanedMap));
  } catch (e) {}

  return triggered;
}

export async function sendTestMilestoneNotification(familyName = 'F@milyTree') {
  return showBrowserNotification(
    '🔔 Important Date Alerts Enabled!',
    `You will be reminded about upcoming birthdays, anniversaries, and memorials in ${familyName}.`,
    'test_milestone_alert'
  );
}

/**
 * Builds a pre-filled WhatsApp greeting link for birthdays & anniversaries.
 */
export function buildWhatsAppWishUrl(milestone) {
  if (!milestone) return '#';
  const when =
    milestone.daysUntil === 0
      ? 'today'
      : milestone.daysUntil === 1
        ? 'in advance for tomorrow'
        : `for ${milestone.dateLabel}`;

  let text = '';
  if (milestone.type === 'birthday') {
    text = `🎂 Happy Birthday ${milestone.title}! Wishing you joy, good health, and blessings ${when}! 🎉🌳`;
  } else if (milestone.type === 'anniversary') {
    text = `💍 Happy Wedding Anniversary ${milestone.title}! Wishing you many more wonderful years together! ❤️🌳`;
  } else {
    text = `🕯️ Remembering ${milestone.title} with love and gratitude on ${milestone.dateLabel}. 🌳`;
  }

  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Generates and downloads a recurring yearly .ics Calendar Event with a 1-day-before reminder.
 */
export function downloadMilestoneICS(milestone, familyName = 'Family Tree') {
  if (!milestone || !milestone.month || !milestone.day) return;

  const now = new Date();
  const pad2 = (n) => String(n).padStart(2, '0');

  let targetYear = now.getFullYear();
  const thisYearDate = new Date(targetYear, milestone.month - 1, milestone.day);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (thisYearDate < todayStart) targetYear += 1;

  const startStr = `${targetYear}${pad2(milestone.month)}${pad2(milestone.day)}`;
  const nextDay = new Date(targetYear, milestone.month - 1, milestone.day + 1);
  const endStr = `${nextDay.getFullYear()}${pad2(nextDay.getMonth() + 1)}${pad2(nextDay.getDate())}`;

  const summary =
    milestone.type === 'birthday'
      ? `🎂 ${milestone.title}'s Birthday`
      : milestone.type === 'anniversary'
        ? `💍 ${milestone.title} Anniversary`
        : `🕯️ ${milestone.title} Remembrance`;

  const description = `${milestone.subtitle} (${familyName} — F@milyTree)`;
  const uid = `${milestone.id}@familytree.app`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//F@milyTree//Important Dates//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${startStr}`,
    `DTEND;VALUE=DATE:${endStr}`,
    'RRULE:FREQ=YEARLY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:Tomorrow: ${summary}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:PT8H',
    'ACTION:DISPLAY',
    `DESCRIPTION:Today: ${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${milestone.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-reminder.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
