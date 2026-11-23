import React from 'react';
import { X, RotateCcw, Trash2, Archive, AlertTriangle } from 'lucide-react';
import { formatLifespan } from '../../utils/utils.js';

export default function TrashArchiveDrawer({
  isOpen,
  onClose,
  archivedMembers,
  onRestoreMember,
  onPermanentlyDeleteMember,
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
          <Archive className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white">Family Archive & Trash</h3>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Soft-deleted family members are archived here to protect genealogical records. You can restore them anytime.
        </p>
      </div>

      {/* List of Archived Members */}
      <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-white dark:bg-slate-900">
        {archivedMembers.length > 0 ? (
          archivedMembers.map(member => (
            <div
              key={member.id}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                {member.profileImage ? (
                  <img src={member.profileImage} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0 grayscale border border-slate-200 dark:border-slate-700" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold flex items-center justify-center shrink-0">
                    {member.firstName?.[0]}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {member.firstName} {member.lastName}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {formatLifespan(member.dateOfBirth, member.dateOfDeath, member.isAlive)} • Gen {member.generation || 1}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onRestoreMember(member.id)}
                  title="Restore to Tree"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 font-semibold transition-colors"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>

                <button
                  onClick={() => onPermanentlyDeleteMember(member.id)}
                  title="Permanently Delete"
                  className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 text-xs flex flex-col items-center gap-2">
            <Archive className="w-8 h-8 text-slate-300 dark:text-slate-600 stroke-[1.5]" />
            <p>Archive is empty.</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">No members have been soft-deleted.</p>
          </div>
        )}
      </div>

      {/* Footer Notice */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
        <span>Restoring a member automatically reconnects their valid relationships on the tree.</span>
      </div>
    </div>
  );
}
