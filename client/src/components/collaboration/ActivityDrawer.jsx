import React from 'react';
import { X, History, UserPlus, Edit3, Trash2, Heart, ShieldCheck, Mail, Link as LinkIcon, Clock } from 'lucide-react';

const ACTION_ICONS = {
  MEMBER_CREATED: { icon: UserPlus, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  MEMBER_UPDATED: { icon: Edit3, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  MEMBER_ARCHIVED: { icon: Trash2, color: 'text-rose-600 bg-rose-50 border-rose-200' },
  MEMBER_RESTORED: { icon: UserPlus, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
  UNION_CREATED: { icon: Heart, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  RELATIONSHIP_CREATED: { icon: LinkIcon, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  PROFILE_CLAIMED: { icon: ShieldCheck, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  INVITATION_SENT: { icon: Mail, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
};

export default function ActivityDrawer({
  isOpen,
  onClose,
  activities = [],
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out text-slate-900 dark:text-slate-100">
      {/* Header */}
      <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-bold text-white">Collaboration History</h3>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Real-time activity audit trail tracking additions and modifications by all collaborators.
        </p>
      </div>

      {/* Activity Timeline List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white dark:bg-slate-900">
        {activities.length > 0 ? (
          activities.map((item, index) => {
            const config = ACTION_ICONS[item.action] || { icon: History, color: 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' };
            const IconComponent = config.icon;

            return (
              <div key={item.id || index} className="relative flex items-start gap-3 text-xs">
                {/* Timeline vertical connector */}
                {index < activities.length - 1 && (
                  <div className="absolute left-4 top-8 -bottom-4 w-px bg-slate-200 dark:bg-slate-800" />
                )}

                {/* Action Icon Badge */}
                <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${config.color}`}>
                  <IconComponent className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-3 rounded-2xl space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.performedBy?.name || 'Collaborator'}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {item.timestamp || 'Recently'}
                    </span>
                  </div>

                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {item.summary}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 text-xs flex flex-col items-center gap-2">
            <History className="w-8 h-8 text-slate-300 dark:text-slate-650 stroke-[1.5]" />
            <p>No activity records logged yet.</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 text-[11px] text-slate-500 dark:text-slate-400 text-center">
        Audited changes are preserved in the MongoDB ActivityLog collection.
      </div>
    </div>
  );
}
