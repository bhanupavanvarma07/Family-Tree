import React from 'react';
import { X, Users, ShieldCheck, Shield, User, Trash2 } from 'lucide-react';

export default function CollaboratorsModal({
  isOpen,
  onClose,
  collaborators,
  onUpdateRole,
  onRemoveCollaborator,
  currentUserRole = 'owner',
}) {
  if (!isOpen) return null;

  const isOwner = currentUserRole === 'owner';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Family Tree Collaborators</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage user permissions and team members collaborating on this tree.
          </p>
        </div>

        {/* Collaborators List */}
        <div className="p-6 space-y-3 overflow-y-auto flex-1 text-xs bg-white dark:bg-slate-900">
          {collaborators.map(c => {
            const isCollaboratorOwner = c.role === 'owner';

            return (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {c.avatarUrl ? (
                    <img src={c.avatarUrl} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-900/40">
                      {c.name?.[0]}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{c.name}</p>
                      {c.isYou && (
                        <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.2 rounded-full border border-indigo-200 dark:border-indigo-800">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{c.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOwner && !isCollaboratorOwner && !c.isYou ? (
                    <select
                      value={c.role}
                      onChange={(e) => onUpdateRole(c.id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium text-xs outline-none focus:border-indigo-500"
                    >
                      <option value="editor" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Editor</option>
                      <option value="viewer" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Viewer</option>
                    </select>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                        isCollaboratorOwner
                          ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                          : c.role === 'editor'
                          ? 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {c.role}
                    </span>
                  )}

                  {isOwner && !isCollaboratorOwner && !c.isYou && (
                    <button
                      onClick={() => onRemoveCollaborator(c.id)}
                      title="Remove from family"
                      className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400">
          <span>{collaborators.length} active collaborators</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
