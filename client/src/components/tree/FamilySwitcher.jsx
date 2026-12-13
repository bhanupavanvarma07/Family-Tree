import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Check, Trash2, FolderPlus, KeyRound, Pencil, X } from 'lucide-react';

export default function FamilySwitcher({
  currentFamily,
  availableFamilies = [],
  onSelectFamily,
  onOpenNewTreeModal,
  onOpenJoinModal,
  onRenameFamily,
  onDeleteFamily,
  isLiveDb = true,
  currentUserRole = 'owner',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingFamId, setEditingFamId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(prev => !prev)}
        className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/80 dark:border-indigo-800/80 shadow-xs transition-colors cursor-pointer select-none"
      >
        <span className="truncate max-w-[100px] sm:max-w-[200px]">
          {currentFamily?.familyName || 'Family Tree'}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 text-xs text-slate-900 dark:text-slate-100">
          <div className="px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span>Your Family Trees ({availableFamilies.length})</span>
            {isLiveDb && (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> MongoDB
              </span>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/50">
            {availableFamilies.length === 0 ? (
              <div className="p-4 text-center text-slate-400 dark:text-slate-500 text-xs">
                No family trees in database yet.
              </div>
            ) : (
              availableFamilies.map(fam => {
                const famId = fam._id || fam.id;
                const isSelected = famId === currentFamily?._id || famId === currentFamily?.id;
                const isRenaming = editingFamId === famId;
                return (
                  <div
                    key={famId}
                    className={`group w-full px-3 py-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                      isSelected ? 'font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {isRenaming ? (
                      <form
                        className="flex-1 flex items-center gap-1.5 mr-1"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const clean = renameDraft.trim();
                          if (clean && onRenameFamily) {
                            await onRenameFamily(famId, clean);
                          }
                          setEditingFamId(null);
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 px-2 py-1 rounded-lg border border-indigo-400 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 outline-none"
                        />
                        <button
                          type="submit"
                          title="Save name"
                          className="p-1 rounded bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingFamId(null);
                          }}
                          className="p-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            onSelectFamily(fam);
                            setIsOpen(false);
                          }}
                          className="flex-1 text-left truncate mr-2"
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <p className="truncate text-xs font-semibold">{fam.familyName}</p>
                            {fam.familyCode && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded font-normal shrink-0">
                                {fam.familyCode}
                              </span>
                            )}
                          </div>
                          {fam.description && (
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{fam.description}</p>
                          )}
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mr-1" />}
                          {onRenameFamily && currentUserRole === 'owner' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingFamId(famId);
                                setRenameDraft(fam.familyName || '');
                              }}
                              title="Rename this family tree"
                              className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onDeleteFamily && currentUserRole === 'owner' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteFamily(famId);
                              }}
                              title="Delete this tree from database"
                              className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="p-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenJoinModal && onOpenJoinModal();
              }}
              className="w-full py-2 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center gap-1.5 border border-indigo-200/80 dark:border-indigo-800/80 transition-all cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Join Tree with Family ID</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                onOpenNewTreeModal();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>+ Create New Tree Structure</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
