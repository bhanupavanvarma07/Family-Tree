import React, { useState, useEffect, useRef } from 'react';
import { Search, User, MapPin, Briefcase, X, Sparkles, Focus } from 'lucide-react';
import { formatLifespan } from '../../utils/utils.js';

export default function CommandPalette({
  isOpen,
  onClose,
  members,
  onSelectMember,
  onFocusMember,
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Global keybinding listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // open handled by parent
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredMembers = members.filter(m => {
    const fullName = `${m.firstName} ${m.lastName}`.toLowerCase();
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      fullName.includes(q) ||
      m.occupation?.toLowerCase().includes(q) ||
      m.location?.toLowerCase().includes(q) ||
      m.intiperu?.toLowerCase().includes(q) ||
      m.nativeVillage?.toLowerCase().includes(q) ||
      m.teluguName?.toLowerCase().includes(q) ||
      m.gotra?.toLowerCase().includes(q) ||
      `gen ${m.generation}`.includes(q)
    );
  });
  const visibleResults = filteredMembers.slice(0, 50);

  const handleSelect = (member) => {
    onSelectMember(member);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, visibleResults.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + visibleResults.length) % Math.max(1, visibleResults.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibleResults[selectedIndex]) {
        handleSelect(visibleResults[selectedIndex]);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search family members"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col text-slate-900 dark:text-slate-100 transition-colors"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Search className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Search relatives by name, generation, heritage, or occupation"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search relatives by name, generation, village, or occupation..."
            className="w-full py-4 px-3 text-sm text-slate-900 dark:text-slate-100 bg-transparent outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-50 dark:divide-slate-800/50">
          {visibleResults.length > 0 ? (
            visibleResults.map((member, idx) => {
              const isSelected = idx === selectedIndex;
              const isClaimed = Boolean(member.userId);
              return (
                <div
                  key={member.id}
                  onClick={() => handleSelect(member)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-200' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {/* Avatar */}
                  {member.profileImage ? (
                    <img
                      src={member.profileImage}
                      alt=""
                      className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center shrink-0 border border-slate-200/50 dark:border-slate-700">
                      {member.firstName?.[0]}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm truncate">
                        {member.firstName} {member.lastName}
                      </span>
                      {isClaimed && (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> You
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium truncate">
                      {formatLifespan(member.dateOfBirth, member.dateOfDeath, member.isAlive)} • Gen {member.generation || 1}
                    </p>
                  </div>

                  {member.location && (
                    <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                      <MapPin className="w-3 h-3" />
                      {member.location.split(',')[0]}
                    </span>
                  )}

                  {onFocusMember && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusMember(member.id);
                        onClose();
                      }}
                      title={`Open Focus View centered on ${member.firstName}`}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[10px] font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                    >
                      <Focus className="w-3 h-3" />
                      <span>Focus</span>
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-slate-400 dark:text-slate-500 text-xs">
              No family members matching &quot;{query}&quot;
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="p-2.5 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 px-4">
          <span>Navigate with <kbd className="px-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">↑</kbd> <kbd className="px-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">↓</kbd></span>
          <span>Select with <kbd className="px-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono">Enter</kbd></span>
        </div>
      </div>
    </div>
  );
}
