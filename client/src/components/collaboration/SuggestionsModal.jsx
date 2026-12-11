import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Inbox,
  ArrowRight,
  UserCheck,
} from 'lucide-react';

const FIELD_LABELS = {
  occupation: 'Occupation',
  location: 'Location',
  gotra: 'Gotra',
  intiperu: 'Intiperu',
  nativeVillage: 'Native Village',
  teluguName: 'Native Script Name',
  bio: 'Biography',
  firstName: 'First Name',
  lastName: 'Last Name',
};

export default function SuggestionsModal({
  isOpen,
  onClose,
  suggestions = [],
  members = [],
  canEdit = false,
  onApprove,
  onReject,
}) {
  const [processingId, setProcessingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const memberMap = new Map(members.map(m => [m.id, m]));
  const pending = suggestions.filter(s => s.status === 'pending');
  const resolved = suggestions.filter(s => s.status !== 'pending');

  const handleAction = async (id, actionFn) => {
    if (!actionFn) return;
    setProcessingId(id);
    setErrorMsg('');
    try {
      await actionFn(id);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg max-h-[85dvh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-amber-600 to-orange-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Suggested Profile Edits</h3>
              <p className="text-xs text-amber-100/90">
                {pending.length} pending review{pending.length === 1 ? '' : 's'} from relatives
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Pending Suggestions */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              Pending Requests ({pending.length})
            </h4>

            {pending.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                <UserCheck className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  All caught up!
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  No pending profile edit suggestions right now. View-only relatives can suggest updates from any profile drawer.
                </p>
              </div>
            ) : (
              pending.map((item) => {
                const target = memberMap.get(String(item.memberId?._id || item.memberId));
                const targetName = target
                  ? `${target.firstName} ${target.lastName}`
                  : item.memberId?.firstName
                    ? `${item.memberId.firstName} ${item.memberId.lastName}`
                    : 'Family Member';
                const suggesterName = item.suggestedBy
                  ? `${item.suggestedBy.firstName || ''} ${item.suggestedBy.lastName || ''}`.trim() || item.suggestedBy.email
                  : 'Relative';
                const changes = item.proposedChanges || {};

                return (
                  <div
                    key={item._id}
                    className="p-4 rounded-2xl bg-amber-50/50 dark:bg-slate-800/70 border border-amber-200/80 dark:border-amber-800/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-sm">
                          {targetName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Suggested by <span className="font-semibold text-slate-700 dark:text-slate-200">{suggesterName}</span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                        Pending
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {Object.entries(changes).map(([field, nextVal]) => {
                        const prevVal = target?.[field] || '—';
                        return (
                          <div
                            key={field}
                            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center gap-1.5 text-[11px]"
                          >
                            <span className="font-bold text-slate-600 dark:text-slate-300">
                              {FIELD_LABELS[field] || field}:
                            </span>
                            <span className="text-slate-400 line-through truncate max-w-[140px]">
                              {String(prevVal)}
                            </span>
                            <ArrowRight className="w-3 h-3 text-amber-500 shrink-0" />
                            <span className="font-semibold text-emerald-700 dark:text-emerald-300 break-all">
                              {String(nextVal || '(cleared)')}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {item.note && (
                      <p className="text-[11px] italic text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-200/60 dark:border-slate-700">
                        &ldquo;{item.note}&rdquo;
                      </p>
                    )}

                    {canEdit && (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={processingId === item._id}
                          onClick={() => handleAction(item._id, onReject)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 font-semibold transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Dismiss
                        </button>
                        <button
                          type="button"
                          disabled={processingId === item._id}
                          onClick={() => handleAction(item._id, onApprove)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors shadow-sm disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {processingId === item._id ? 'Applying...' : 'Approve & Apply'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Resolved History */}
          {resolved.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Recent Decisions ({resolved.length})
              </h4>
              <div className="space-y-2">
                {resolved.slice(0, 8).map((item) => {
                  const target = memberMap.get(String(item.memberId?._id || item.memberId));
                  const targetName = target
                    ? `${target.firstName} ${target.lastName}`
                    : item.memberId?.firstName
                      ? `${item.memberId.firstName} ${item.memberId.lastName}`
                      : 'Member';
                  const isApproved = item.status === 'approved';
                  return (
                    <div
                      key={item._id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {targetName}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {Object.keys(item.proposedChanges || {}).map(k => FIELD_LABELS[k] || k).join(', ')}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize shrink-0 ${
                          isApproved
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
