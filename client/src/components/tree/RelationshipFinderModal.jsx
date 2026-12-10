import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  GitCompare,
  ArrowLeftRight,
  Sparkles,
  Highlighter,
  Eraser,
  Search,
  GitFork,
} from 'lucide-react';
import { findRelationshipBetween } from '../../utils/relationshipFinder.js';

const CATEGORY_BADGES = {
  blood: {
    label: 'Blood Relative',
    cls: 'bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  in_law: {
    label: 'By Marriage / In-Law',
    cls: 'bg-rose-100/90 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  },
  former_in_law: {
    label: 'Former Union / In-Law',
    cls: 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
  },
  co_parent: {
    label: 'Co-Parent',
    cls: 'bg-violet-100/90 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  },
  extended: {
    label: 'Extended Family',
    cls: 'bg-amber-100/90 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  self: {
    label: 'Same Member',
    cls: 'bg-indigo-100/90 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
  },
};

function formatGenDiffText(genDiff) {
  if (!genDiff) return 'Same Generation';
  const abs = Math.abs(genDiff);
  return genDiff > 0
    ? `${abs} Generation${abs > 1 ? 's' : ''} Senior`
    : `${abs} Generation${abs > 1 ? 's' : ''} Junior`;
}

export default function RelationshipFinderModal({
  isOpen,
  onClose,
  members,
  unions,
  relationships,
  currentUserMemberId = null,
  initialMemberBId = null,
  onHighlightPath,
  onClearHighlight,
  hasActiveHighlight = false,
}) {
  const activeMembers = useMemo(
    () => (members || []).filter(m => !m.isDeleted),
    [members]
  );

  const [memberAId, setMemberAId] = useState('');
  const [memberBId, setMemberBId] = useState('');
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    if (isOpen && activeMembers.length > 0) {
      setFilterText('');
      const defaultA = currentUserMemberId || activeMembers[0]?.id || '';
      if (!memberAId || !activeMembers.some(m => m.id === memberAId)) {
        setMemberAId(defaultA);
      }
      if (initialMemberBId && activeMembers.some(m => m.id === initialMemberBId)) {
        setMemberBId(initialMemberBId);
      } else if (!memberBId || !activeMembers.some(m => m.id === memberBId)) {
        const second = activeMembers.find(m => m.id !== defaultA);
        setMemberBId(second?.id || activeMembers[0]?.id || '');
      }
    }
  }, [isOpen, activeMembers, currentUserMemberId, initialMemberBId]);

  const filteredMembers = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return activeMembers;
    return activeMembers.filter(
      m =>
        `${m.firstName || ''} ${m.lastName || ''}`.toLowerCase().includes(q) ||
        m.id === memberAId ||
        m.id === memberBId
    );
  }, [activeMembers, filterText, memberAId, memberBId]);

  const result = useMemo(() => {
    if (!memberAId || !memberBId) return null;
    return findRelationshipBetween(memberAId, memberBId, {
      members: activeMembers,
      unions,
      relationships,
    });
  }, [memberAId, memberBId, activeMembers, unions, relationships]);

  const reverseResult = useMemo(() => {
    if (!memberAId || !memberBId || memberAId === memberBId) return null;
    return findRelationshipBetween(memberBId, memberAId, {
      members: activeMembers,
      unions,
      relationships,
    });
  }, [memberAId, memberBId, activeMembers, unions, relationships]);

  if (!isOpen) return null;

  const memberA = activeMembers.find(m => m.id === memberAId);
  const memberB = activeMembers.find(m => m.id === memberBId);
  const categoryBadge = result?.found ? CATEGORY_BADGES[result.category] || CATEGORY_BADGES.extended : null;

  const handleSwap = () => {
    setMemberAId(memberBId);
    setMemberBId(memberAId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-900 via-violet-950 to-slate-900 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <GitCompare className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                Deep Lineage &amp; Varasa Engine
              </span>
              <h3 className="text-base font-bold text-white">How Are We Related?</h3>
            </div>
          </div>
          <p className="text-xs text-slate-300 mt-2">
            Discover blood, marriage, step, half, cousin, and mutual Telugu (Varasa) relationships across every generation.
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Quick filter for larger trees */}
          {activeMembers.length > 8 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter members by name..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {/* Member Selectors */}
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">From Member</label>
                {currentUserMemberId && memberAId !== currentUserMemberId && (
                  <button
                    type="button"
                    onClick={() => setMemberAId(currentUserMemberId)}
                    className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Use My Profile
                  </button>
                )}
              </div>
              <select
                value={memberAId}
                onChange={(e) => setMemberAId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium outline-none focus:border-indigo-500"
              >
                {filteredMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} (Gen {m.generation || 1})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              title="Swap members"
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="flex-1 min-w-0">
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                To Relative
              </label>
              <select
                value={memberBId}
                onChange={(e) => setMemberBId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium outline-none focus:border-indigo-500"
              >
                {filteredMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} (Gen {m.generation || 1})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Result Card */}
          {result && (
            <div className="space-y-3.5">
              <div
                className={`p-4 rounded-2xl border text-center space-y-2.5 ${
                  result.found
                    ? 'bg-gradient-to-br from-indigo-50 via-violet-50/60 to-amber-50/50 dark:from-indigo-950/40 dark:via-violet-950/30 dark:to-amber-950/20 border-indigo-200 dark:border-indigo-800/70'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                }`}
              >
                {categoryBadge && (
                  <div className="flex items-center justify-center flex-wrap gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${categoryBadge.cls}`}>
                      {categoryBadge.label}
                    </span>
                    {result.degreeCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                        {formatGenDiffText(result.generationDiff)} • {result.degreeCount} step{result.degreeCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {memberB?.firstName} {memberB?.lastName}
                  </span>{' '}
                  is{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {memberA?.firstName}&apos;s
                  </span>
                </p>

                {/* English & Telugu Side-by-Side Result */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  <div className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900/50">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400 block">
                      English
                    </span>
                    <div className="flex items-center justify-center gap-1 text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 leading-snug">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{result.englishLabel || result.label}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-amber-200/80 dark:border-amber-800/50">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                      Telugu (Varasa)
                    </span>
                    <div className="flex items-center justify-center gap-1 text-sm font-extrabold text-amber-700 dark:text-amber-300 mt-0.5 leading-snug">
                      <span>{result.teluguLabel || result.englishLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Mutual / Reverse Relationship */}
                {reverseResult?.found && (
                  <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] px-1 text-left sm:text-left">
                    <span className="text-slate-500 dark:text-slate-400">
                      Conversely, <strong className="text-slate-700 dark:text-slate-200">{memberA?.firstName}</strong> is{' '}
                      <strong className="text-slate-700 dark:text-slate-200">{memberB?.firstName}&apos;s</strong>:
                    </span>
                    <span className="font-bold text-indigo-700 dark:text-indigo-300 sm:text-right">
                      {reverseResult.englishLabel} ({reverseResult.teluguLabel})
                    </span>
                  </div>
                )}

                {/* Alternate pure-blood connection for intermarried / Menarikam links */}
                {result.alternateRelation && (
                  <div className="p-2 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center gap-1.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                    <GitFork className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Also related by blood: <strong>{result.alternateRelation.label}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Step-by-step Chain */}
              {result.found && result.steps.length > 1 && (
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Lineage Path
                  </h4>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {result.steps.map((step, idx) => (
                      <div
                        key={`${step.member.id}_${idx}`}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {step.member.firstName} {step.member.lastName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                            {step.via}
                          </span>
                          {step.viaTelugu && idx > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300">
                              {step.viaTelugu}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between gap-2 shrink-0">
          {hasActiveHighlight ? (
            <button
              type="button"
              onClick={() => {
                onClearHighlight?.();
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 transition-colors"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear Highlight</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            >
              Close
            </button>
            {result?.found && result.pathMemberIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onHighlightPath?.(result);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span>Highlight on Tree</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
