import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import {
  Focus,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Search,
  User,
  ArrowUp,
  ArrowDown,
  GitBranch,
  Users,
  HeartHandshake,
  Check,
  Maximize2,
  GripVertical,
} from 'lucide-react';
import { SlidingTabs } from '../ui/MicroInteractions.jsx';

const FOCUS_SCOPES = [
  {
    id: 'immediate',
    label: 'Nuclear',
    shortDesc: (name) => `${name}'s parents, spouse(s) & children`,
    icon: <HeartHandshake className="w-3 h-3" />,
  },
  {
    id: 'siblings',
    label: 'Siblings',
    shortDesc: (name) => `Nuclear family + brothers, sisters & their spouses`,
    icon: <Users className="w-3 h-3" />,
  },
  {
    id: 'ancestors',
    label: 'Ancestors ↑',
    shortDesc: (name) => `Direct parents & ancestors up to roots`,
    icon: <ArrowUp className="w-3 h-3" />,
  },
  {
    id: 'descendants',
    label: 'Descendants ↓',
    shortDesc: (name) => `All children, grandchildren & spouses below ${name}`,
    icon: <ArrowDown className="w-3 h-3" />,
  },
  {
    id: 'bloodline',
    label: 'Lineage ↕',
    shortDesc: (name) => `Complete vertical family line above & below ${name}`,
    icon: <GitBranch className="w-3 h-3" />,
  },
];

/**
 * Interactive Movable Glassic Focus View Studio Bar:
 * Properly centered via Flexbox (never colliding with Framer Motion transforms),
 * freely draggable anywhere on screen via the grip handle, and collapsible.
 */
export default function FocusControlBar({
  focusMember,
  branchFilter = 'immediate',
  onChangeBranchFilter,
  onSelectFocusMember,
  onOpenProfile,
  onFitView,
  onResetFocus,
  allMembers = [],
  unions = [],
  relationships = [],
  visibleMemberCount = 0,
  totalMemberCount = 0,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const wrapperRef = useRef(null);
  const boundsRef = useRef(null);
  const dragControls = useDragControls();

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Compute immediate parent & first child for 1-tap tree stepping ("↑ Parent" / "↓ Child")
  const { firstParent, firstChild } = useMemo(() => {
    if (!focusMember) return { firstParent: null, firstChild: null };
    const activeMap = new Map(
      allMembers.filter((m) => !m.isDeleted).map((m) => [m.id, m])
    );

    let parentObj = null;
    for (const r of relationships) {
      if (r.childId === focusMember.id) {
        if (r.singleParentId && activeMap.has(r.singleParentId)) {
          parentObj = activeMap.get(r.singleParentId);
          break;
        }
        if (r.unionId) {
          const u = unions.find((ux) => ux.id === r.unionId);
          if (u) {
            parentObj = activeMap.get(u.partner1Id) || activeMap.get(u.partner2Id) || null;
            if (parentObj) break;
          }
        }
      }
    }

    let childObj = null;
    const myUnionIds = new Set(
      unions
        .filter((u) => u.partner1Id === focusMember.id || u.partner2Id === focusMember.id)
        .map((u) => u.id)
    );
    for (const r of relationships) {
      if (
        (r.singleParentId === focusMember.id || (r.unionId && myUnionIds.has(r.unionId))) &&
        activeMap.has(r.childId)
      ) {
        childObj = activeMap.get(r.childId);
        break;
      }
    }

    return { firstParent: parentObj, firstChild: childObj };
  }, [focusMember, allMembers, unions, relationships]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMembers
      .filter((m) => !m.isDeleted)
      .filter((m) => {
        if (!q) return true;
        return `${m.firstName} ${m.lastName}`.toLowerCase().includes(q);
      })
      .slice(0, 40);
  }, [allMembers, searchQuery]);

  const currentScope =
    FOCUS_SCOPES.find((s) => s.id === branchFilter) || FOCUS_SCOPES[0];

  return (
    <AnimatePresence>
      {focusMember && (
        <>
          {/* Full-viewport invisible drag boundary */}
          <div
            ref={boundsRef}
            aria-hidden="true"
            className="fixed inset-2 sm:inset-4 pointer-events-none z-10"
          />

          {/* Outer flex centering wrapper (keeps horizontal center clean without conflicting with drag transform) */}
          <div className="fixed top-[calc(3.85rem+env(safe-area-inset-top))] sm:top-[4.65rem] inset-x-0 z-20 flex justify-center px-2.5 sm:px-4 pointer-events-none">
            <motion.div
              ref={wrapperRef}
              drag
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={boundsRef}
              dragElastic={0.08}
              dragMomentum={false}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="w-full max-w-2xl pointer-events-auto"
            >
              <div
                onPointerDown={(e) => {
                  if (!e.target.closest('button, input')) {
                    dragControls.start(e);
                  }
                }}
                className="glassic-floating-bar rounded-2xl p-2 sm:px-3 sm:py-2 space-y-2 text-slate-900 dark:text-slate-100"
              >
                {/* Top Row: Drag Grip + Anchor Person + Quick Actions + Exit */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {/* Dedicated Movable Drag Handle */}
                    <button
                      type="button"
                      onPointerDown={(e) => dragControls.start(e)}
                      title="Drag to move Focus bar anywhere on screen"
                      aria-label="Drag to move Focus bar"
                      className="p-1.5 rounded-xl bg-slate-200/70 dark:bg-white/10 hover:bg-indigo-100 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 cursor-grab active:cursor-grabbing touch-none shrink-0 transition-colors"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </button>

                    <span className="hidden sm:flex w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-indigo-600 text-white items-center justify-center shadow-sm shrink-0">
                      <Focus className="w-3 h-3" />
                    </span>

                    {/* Switch Focused Person Trigger */}
                    <div className="relative min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setPickerOpen((prev) => !prev);
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 transition-colors cursor-pointer max-w-[165px] sm:max-w-[230px]"
                      >
                        {focusMember.profileImage ? (
                          <img
                            src={focusMember.profileImage}
                            alt={focusMember.firstName}
                            className="w-4 h-4 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold flex items-center justify-center shrink-0">
                            {focusMember.firstName?.[0]}
                          </span>
                        )}
                        <span className="text-xs font-extrabold truncate">
                          {focusMember.firstName} {focusMember.lastName || ''}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>

                      {/* Searchable Relative Switcher Popover */}
                      {pickerOpen && (
                        <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-2 z-50 space-y-2">
                          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <input
                              type="text"
                              autoFocus
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Switch focus person..."
                              className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                            />
                          </div>
                          <div className="max-h-52 overflow-y-auto space-y-0.5">
                            {filteredMembers.map((m) => {
                              const isCurrent = m.id === focusMember.id;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectFocusMember?.(m.id);
                                    setPickerOpen(false);
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                    isCurrent
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="truncate">
                                    {m.firstName} {m.lastName}
                                  </span>
                                  <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                                    Gen {m.generation || 1}
                                    {isCurrent && <Check className="w-3 h-3 text-emerald-500" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Live Subtree Counter */}
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/25 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      {visibleMemberCount} / {totalMemberCount} shown
                    </span>
                  </div>

                  {/* Right Quick Actions: Step Up/Down, Profile, Fit, Collapse, Exit */}
                  <div className="flex items-center gap-1 shrink-0">
                    {firstParent && (
                      <button
                        type="button"
                        onClick={() => onSelectFocusMember?.(firstParent.id)}
                        title={`Step focus up to parent: ${firstParent.firstName}`}
                        className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 text-[10px] font-bold cursor-pointer active:scale-95 transition-all"
                      >
                        <ArrowUp className="w-3 h-3 text-indigo-500" />
                        <span className="max-w-[68px] truncate">{firstParent.firstName}</span>
                      </button>
                    )}

                    {firstChild && (
                      <button
                        type="button"
                        onClick={() => onSelectFocusMember?.(firstChild.id)}
                        title={`Step focus down to child: ${firstChild.firstName}`}
                        className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400 text-[10px] font-bold cursor-pointer active:scale-95 transition-all"
                      >
                        <ArrowDown className="w-3 h-3 text-emerald-500" />
                        <span className="max-w-[68px] truncate">{firstChild.firstName}</span>
                      </button>
                    )}

                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile(focusMember)}
                        title="Open profile details"
                        className="p-1.5 sm:px-2 sm:py-1 rounded-xl bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[11px] font-semibold flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                      >
                        <User className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="hidden lg:inline">Profile</span>
                      </button>
                    )}

                    {onFitView && (
                      <button
                        type="button"
                        onClick={onFitView}
                        title="Center focused branch"
                        className="p-1.5 rounded-xl bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsMinimized((prev) => !prev)}
                      title={isMinimized ? 'Expand Focus controls' : 'Minimize Focus bar'}
                      aria-label={isMinimized ? 'Expand Focus controls' : 'Minimize Focus bar'}
                      className="p-1.5 rounded-xl bg-white/85 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer active:scale-95 transition-all"
                    >
                      {isMinimized ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onResetFocus}
                      className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Exit</span>
                    </button>
                  </div>
                </div>

                {/* Bottom Row (Collapsible): Glassic Scope Tabs + Plain-English Explainer */}
                {!isMinimized && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-0.5">
                    <div className="overflow-x-auto no-scrollbar -mx-0.5 px-0.5">
                      <SlidingTabs
                        layoutId="focus-studio-scope-tabs"
                        variant="emerald"
                        size="sm"
                        activeTab={branchFilter}
                        onChange={onChangeBranchFilter}
                        tabs={FOCUS_SCOPES.map((s) => ({
                          id: s.id,
                          label: s.label,
                          icon: s.icon,
                        }))}
                      />
                    </div>

                    <p className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate px-0.5">
                      {currentScope.shortDesc(focusMember.firstName)}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
