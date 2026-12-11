import React, { useMemo, useState } from 'react';
import {
  X,
  Cake,
  Heart,
  Sparkles,
  Calendar,
  ChevronRight,
  Bell,
  BellOff,
  CalendarPlus,
  Send,
} from 'lucide-react';
import {
  areMilestoneAlertsEnabled,
  setMilestoneAlertsEnabled,
  getNotificationPermissionState,
  requestMilestoneNotificationPermission,
  sendTestMilestoneNotification,
  buildWhatsAppWishUrl,
  downloadMilestoneICS,
} from '../../utils/notifications.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getDaysUntil(month, day) {
  if (!month || !day) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next < today) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return Math.round((next - today) / (1000 * 60 * 60 * 24));
}

export function computeFamilyMilestones(members = [], unions = []) {
  const currentYear = new Date().getFullYear();
  const activeMembers = members.filter(m => !m.isDeleted);
  const memberMap = new Map(activeMembers.map(m => [m.id, m]));
  const items = [];

  // Birthdays (Living members with month & day)
  activeMembers.forEach(m => {
    if (m.isAlive && m.dateOfBirth?.month && m.dateOfBirth?.day) {
      const daysUntil = getDaysUntil(m.dateOfBirth.month, m.dateOfBirth.day);
      if (daysUntil !== null) {
        const nextAge = m.dateOfBirth.year
          ? currentYear - m.dateOfBirth.year + (daysUntil === 0 || new Date().getMonth() + 1 <= m.dateOfBirth.month ? 0 : 1)
          : null;
        items.push({
          id: `bday_${m.id}`,
          type: 'birthday',
          title: `${m.firstName} ${m.lastName}`,
          subtitle: nextAge && nextAge > 0 ? `Turning ${nextAge}` : 'Birthday',
          dateLabel: `${MONTH_NAMES[m.dateOfBirth.month - 1]} ${m.dateOfBirth.day}`,
          month: m.dateOfBirth.month,
          day: m.dateOfBirth.day,
          daysUntil,
          member: m,
        });
      }
    }

    // Memorial Dates (Deceased members with death month & day)
    if (!m.isAlive && m.dateOfDeath?.month && m.dateOfDeath?.day) {
      const daysUntil = getDaysUntil(m.dateOfDeath.month, m.dateOfDeath.day);
      if (daysUntil !== null) {
        items.push({
          id: `memorial_${m.id}`,
          type: 'memorial',
          title: `${m.firstName} ${m.lastName}`,
          subtitle: 'Remembrance Day',
          dateLabel: `${MONTH_NAMES[m.dateOfDeath.month - 1]} ${m.dateOfDeath.day}`,
          month: m.dateOfDeath.month,
          day: m.dateOfDeath.day,
          daysUntil,
          member: m,
        });
      }
    }
  });

  // Wedding Anniversaries
  (unions || []).forEach(u => {
    if (u.status === 'divorced' || u.status === 'separated') return;
    if (!u.marriageDate?.month || !u.marriageDate?.day) return;
    const p1 = memberMap.get(u.partner1Id);
    const p2 = memberMap.get(u.partner2Id);
    if (!p1 || !p2) return;

    const daysUntil = getDaysUntil(u.marriageDate.month, u.marriageDate.day);
    if (daysUntil !== null) {
      const years = u.marriageDate.year ? currentYear - u.marriageDate.year : null;
      items.push({
        id: `anniv_${u.id}`,
        type: 'anniversary',
        title: `${p1.firstName} & ${p2.firstName}`,
        subtitle: years && years > 0 ? `${years}th Wedding Anniversary` : 'Wedding Anniversary',
        dateLabel: `${MONTH_NAMES[u.marriageDate.month - 1]} ${u.marriageDate.day}`,
        month: u.marriageDate.month,
        day: u.marriageDate.day,
        daysUntil,
        member: p1,
      });
    }
  });

  return items.sort((a, b) => a.daysUntil - b.daysUntil);
}

export default function MilestonesDrawer({
  isOpen,
  onClose,
  members,
  unions,
  familyName = 'F@milyTree',
  onSelectMember,
}) {
  const [filter, setFilter] = useState('upcoming'); // 'upcoming' | 'all'
  const [alertsEnabled, setAlertsEnabled] = useState(() => areMilestoneAlertsEnabled());
  const [permissionState, setPermissionState] = useState(() => getNotificationPermissionState());
  const [alertStatusMsg, setAlertStatusMsg] = useState('');

  const handleToggleAlerts = async () => {
    setAlertStatusMsg('');
    if (alertsEnabled) {
      setMilestoneAlertsEnabled(false);
      setAlertsEnabled(false);
      setAlertStatusMsg('Browser reminders turned off.');
      return;
    }

    const perm = await requestMilestoneNotificationPermission();
    setPermissionState(perm);
    if (perm === 'granted') {
      setAlertsEnabled(true);
      await sendTestMilestoneNotification(familyName);
      setAlertStatusMsg('Enabled! You will receive reminders up to 3 days ahead.');
    } else if (perm === 'denied') {
      setAlertStatusMsg('Blocked in browser settings. Use "Calendar .ics" below for reminders.');
    } else if (perm === 'unsupported') {
      setAlertStatusMsg('Browser alerts unavailable here. Use "Calendar .ics" below.');
    }
  };

  const allMilestones = useMemo(
    () => computeFamilyMilestones(members, unions),
    [members, unions]
  );

  const visibleMilestones = useMemo(() => {
    if (filter === 'all') return allMilestones;
    return allMilestones.filter(item => item.daysUntil <= 60);
  }, [allMilestones, filter]);

  if (!isOpen) return null;

  const formatCountdown = (days) => {
    if (days === 0) return 'Today!';
    if (days === 1) return 'Tomorrow';
    return `In ${days} days`;
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="p-6 bg-gradient-to-br from-amber-600 via-orange-600 to-rose-600 text-white relative shrink-0">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
            <Cake className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-100">
              Family Calendar
            </span>
            <h3 className="text-lg font-bold">Birthdays &amp; Anniversaries</h3>
          </div>
        </div>
        <p className="text-xs text-amber-100/90 mt-2">
          Never miss a birthday, wedding anniversary, or ancestral remembrance day.
        </p>

        {/* Filter Pills & Notification Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                filter === 'upcoming'
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Next 60 Days ({allMilestones.filter(i => i.daysUntil <= 60).length})
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                filter === 'all'
                  ? 'bg-white text-orange-700 shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              All Dates ({allMilestones.length})
            </button>
          </div>

          <button
            onClick={handleToggleAlerts}
            title={permissionState === 'denied' ? 'Notifications blocked in browser settings' : 'Toggle important date alerts'}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
              alertsEnabled && permissionState === 'granted'
                ? 'bg-emerald-400/25 text-white border border-emerald-200/50'
                : 'bg-white/15 text-white/95 hover:bg-white/25 border border-white/20'
            }`}
          >
            {alertsEnabled && permissionState === 'granted' ? (
              <>
                <Bell className="w-3.5 h-3.5 text-emerald-200" /> Alerts On
              </>
            ) : (
              <>
                <BellOff className="w-3.5 h-3.5" /> Enable Alerts
              </>
            )}
          </button>
        </div>

        {alertStatusMsg && (
          <p className="mt-2 text-[11px] text-amber-100 bg-black/20 rounded-lg px-2.5 py-1.5">
            {alertStatusMsg}
          </p>
        )}
      </div>

      {/* Milestones List */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3 text-xs">
        {visibleMilestones.length > 0 ? (
          visibleMilestones.map(item => (
            <div
              key={item.id}
              className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5 transition-colors hover:border-amber-200 dark:hover:border-slate-700"
            >
              <button
                type="button"
                onClick={() => {
                  onSelectMember?.(item.member);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 text-left group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === 'birthday'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                        : item.type === 'anniversary'
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                        : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {item.type === 'birthday' && <Cake className="w-5 h-5" />}
                    {item.type === 'anniversary' && <Heart className="w-5 h-5" />}
                    {item.type === 'memorial' && <Sparkles className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.subtitle} • {item.dateLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.daysUntil <= 7
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {formatCountdown(item.daysUntil)}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>

              {/* Quick Actions: WhatsApp Wish + Calendar Reminder (.ics) */}
              <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                <a
                  href={buildWhatsAppWishUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px] transition-colors"
                >
                  <Send className="w-3 h-3" />
                  {item.type === 'memorial' ? 'Share Tribute' : 'WhatsApp Wish'}
                </a>
                <button
                  type="button"
                  onClick={() => downloadMilestoneICS(item, familyName)}
                  title="Download yearly recurring reminder for Google/Apple Calendar"
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] transition-colors"
                >
                  <CalendarPlus className="w-3 h-3 text-orange-500" />
                  Calendar .ics
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 px-4 space-y-2">
            <Calendar className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              No milestones in this range yet
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
              Add full birth dates (Month &amp; Day) on member profiles or marriage dates on couple unions to track upcoming celebrations.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
