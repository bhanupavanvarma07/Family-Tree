import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Layers,
  HelpCircle,
  RotateCcw,
  UserCheck,
  Eye,
  EyeOff,
  BarChart3,
  Archive,
  UserPlus,
  Users,
  History,
  Download,
  FolderPlus,
  LogOut,
  KeyRound,
  Copy,
  Share2,
  Lock,
  Unlock,
  GitCompare,
  Cake,
  MoreHorizontal,
  LayoutGrid,
  Sun,
  Moon,
  X,
  Inbox,
  Smartphone,
  MessageCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import FamilySwitcher from './FamilySwitcher.jsx';
import Dock from '../dock/Dock.jsx';
import AnimatedThemeToggler from '../ui/animated-theme-toggler.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function TreeControls({
  direction,
  onToggleDirection,
  onFitView,
  onZoomIn,
  onZoomOut,
  onOpenSearch,
  onCenterOnMe,
  focusMember,
  onResetFocus,
  stats,
  privacyMode,
  onTogglePrivacy,
  onOpenStats,
  onOpenArchive,
  archivedCount,
  onOpenInvite,
  onOpenCollaborators,
  onOpenActivity,
  onOpenExport,
  onOpenNewTreeModal,
  onOpenJoinModal,
  onRenameFamily,
  onDeleteFamily,
  currentFamily,
  availableFamilies = [],
  onSelectFamily,
  isLiveDb = true,
  currentUser = null,
  onLogout,
  isDemoMode = false,
  onQuickAdd,
  isLayoutFixed = true,
  onToggleFixLayout,
  onResetToAutoLayout,
  canEdit = true,
  userRole = 'owner',
  isActualViewerRole = false,
  onOpenRelationFinder,
  onOpenMilestones,
  upcomingMilestonesCount = 0,
  branchFilter = 'immediate',
  onChangeBranchFilter,
  onOpenSuggestions,
  pendingSuggestionsCount = 0,
  canInstallApp = false,
  onInstallApp,
  onOpenChat,
  unreadChatCount = 0,
  onlineContacts = [],
  onNotify,
}) {
  const { isDark, toggleTheme } = useTheme();
  const [showLegend, setShowLegend] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileHeaderMenu, setShowMobileHeaderMenu] = useState(false);
  const [showMobileMoreSheet, setShowMobileMoreSheet] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setShowUserMenu(false);
        setShowMobileHeaderMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Configure items for the desktop React Bits macOS-Style Magnification Dock
  const dockItems = useMemo(() => {
    const items = [
      {
        icon: <Search className="w-5 h-5 text-indigo-600" />,
        label: 'Search (⌘K)',
        onClick: onOpenSearch,
      },
      {
        icon: <GitCompare className="w-5 h-5 text-violet-600" />,
        label: 'How Are We Related?',
        onClick: onOpenRelationFinder,
      },
      {
        icon: <MessageCircle className="w-5 h-5 text-emerald-600" />,
        label: 'Family Chat',
        onClick: onOpenChat,
        badge: unreadChatCount > 0 ? unreadChatCount : null,
      },
      {
        icon: <Cake className="w-5 h-5 text-amber-500" />,
        label: 'Birthdays & Anniversaries',
        onClick: onOpenMilestones,
        badge: upcomingMilestonesCount > 0 ? upcomingMilestonesCount : null,
      },
    ];

    if (canEdit) {
      items.push({
        icon: <UserPlus className="w-5 h-5 text-emerald-600" />,
        label: 'Add Member',
        onClick: onQuickAdd,
      });
    }

    items.push(
      {
        icon: <Download className="w-5 h-5 text-blue-600" />,
        label: 'Export Tree (PNG / SVG)',
        onClick: onOpenExport,
      },
      ...(canEdit
        ? [
            {
              icon: <Share2 className="w-5 h-5 text-violet-600" />,
              label: 'Invite Family',
              onClick: onOpenInvite,
            },
          ]
        : []),
      {
        icon: <Users className="w-5 h-5 text-sky-600" />,
        label: 'Collaborators & Roles',
        onClick: onOpenCollaborators,
      },
      {
        icon: <History className="w-5 h-5 text-amber-600" />,
        label: 'Activity History',
        onClick: onOpenActivity,
      },
      {
        icon: <Inbox className="w-5 h-5 text-orange-500" />,
        label: 'Edit Requests',
        onClick: onOpenSuggestions,
        badge: pendingSuggestionsCount > 0 ? pendingSuggestionsCount : null,
      },
      { separator: true },
      ...(canEdit
        ? [
            {
              icon: isLayoutFixed ? (
                <Lock className="w-5 h-5 text-emerald-600" />
              ) : (
                <Unlock className="w-5 h-5 text-amber-500" />
              ),
              label: isLayoutFixed
                ? 'Tree Layout: Fixed (Locked)'
                : 'Tree Layout: Arrange (Drag Cards)',
              onClick: onToggleFixLayout,
              active: isLayoutFixed,
            },
          ]
        : []),
      {
        icon: <Layers className="w-5 h-5 text-indigo-500" />,
        label: direction === 'vertical' ? 'Layout: Vertical (TB)' : 'Layout: Horizontal (LR)',
        onClick: onToggleDirection,
        active: true,
      },
      ...(!isActualViewerRole
        ? [
            {
              icon:
                privacyMode === 'viewer' ? (
                  <EyeOff className="w-5 h-5 text-amber-600" />
                ) : (
                  <Eye className="w-5 h-5 text-slate-600" />
                ),
              label:
                privacyMode === 'viewer' ? 'Privacy: Protected View' : 'Privacy: Full View',
              onClick: onTogglePrivacy,
              active: privacyMode === 'viewer',
            },
          ]
        : []),
      ...(canEdit
        ? [
            {
              icon: <Archive className="w-5 h-5 text-slate-600" />,
              label: `Archive / Trash (${archivedCount})`,
              onClick: onOpenArchive,
              badge: archivedCount > 0 ? archivedCount : null,
            },
          ]
        : []),
      {
        icon: <UserCheck className="w-5 h-5 text-indigo-600" />,
        label: 'Center on My Profile',
        onClick: onCenterOnMe,
      },
      {
        icon: <HelpCircle className="w-5 h-5 text-slate-500" />,
        label: 'Tree Legend',
        onClick: () => setShowLegend(prev => !prev),
      }
    );

    return items;
  }, [
    canEdit,
    isActualViewerRole,
    onOpenSearch,
    onOpenRelationFinder,
    onOpenMilestones,
    upcomingMilestonesCount,
    onOpenChat,
    unreadChatCount,
    onQuickAdd,
    onOpenExport,
    onOpenInvite,
    onOpenCollaborators,
    onOpenActivity,
    onOpenSuggestions,
    pendingSuggestionsCount,
    isLayoutFixed,
    onToggleFixLayout,
    direction,
    onToggleDirection,
    privacyMode,
    onTogglePrivacy,
    archivedCount,
    onOpenArchive,
    onCenterOnMe,
  ]);

  const mobileMoreActions = useMemo(() => {
    const actions = [
      {
        icon: <Cake className="w-5 h-5 text-amber-500" />,
        label: 'Milestones',
        onClick: onOpenMilestones,
        badge: upcomingMilestonesCount > 0 ? upcomingMilestonesCount : null,
      },
      {
        icon: <Layers className="w-5 h-5 text-indigo-500" />,
        label: direction === 'vertical' ? 'Side View' : 'Top-Down',
        onClick: onToggleDirection,
      },
      {
        icon: <Download className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
        label: 'Export',
        onClick: onOpenExport,
      },
      ...(canEdit
        ? [
            {
              icon: <Share2 className="w-5 h-5 text-violet-600 dark:text-violet-400" />,
              label: 'Invite',
              onClick: onOpenInvite,
            },
          ]
        : []),
      {
        icon: <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />,
        label: 'Members',
        onClick: onOpenCollaborators,
      },
      {
        icon: <History className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
        label: 'Activity',
        onClick: onOpenActivity,
      },
      {
        icon: <Inbox className="w-5 h-5 text-orange-500 dark:text-orange-400" />,
        label: 'Requests',
        onClick: onOpenSuggestions,
        badge: pendingSuggestionsCount > 0 ? pendingSuggestionsCount : null,
      },
      {
        icon: <UserCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
        label: 'Center Me',
        onClick: onCenterOnMe,
      },
      ...(!isActualViewerRole
        ? [
            {
              icon:
                privacyMode === 'viewer' ? (
                  <EyeOff className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Eye className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                ),
              label: privacyMode === 'viewer' ? 'Protected' : 'Full View',
              onClick: onTogglePrivacy,
              active: privacyMode === 'viewer',
            },
          ]
        : []),
      ...(canEdit
        ? [
            {
              icon: <Archive className="w-5 h-5 text-slate-600 dark:text-slate-300" />,
              label: 'Archive',
              onClick: onOpenArchive,
              badge: archivedCount > 0 ? archivedCount : null,
            },
          ]
        : []),
      {
        icon: <HelpCircle className="w-5 h-5 text-slate-500 dark:text-slate-300" />,
        label: 'Legend',
        onClick: () => setShowLegend(prev => !prev),
      },
    ];
    return actions;
  }, [
    canEdit,
    isActualViewerRole,
    onOpenMilestones,
    upcomingMilestonesCount,
    direction,
    onToggleDirection,
    onOpenExport,
    onOpenInvite,
    onOpenCollaborators,
    onOpenActivity,
    onOpenSuggestions,
    pendingSuggestionsCount,
    onCenterOnMe,
    privacyMode,
    onTogglePrivacy,
    onOpenArchive,
    archivedCount,
  ]);

  const handleCopyFamilyCode = async () => {
    if (!currentFamily?.familyCode) return;
    try {
      await navigator.clipboard.writeText(currentFamily.familyCode);
      onNotify?.(
        `Family ID "${currentFamily.familyCode}" copied! Share it with your relatives to join.`
      );
    } catch {
      onNotify?.(`Family ID: ${currentFamily.familyCode}`);
    }
  };

  const hasMobileBadge =
    upcomingMilestonesCount > 0 ||
    pendingSuggestionsCount > 0 ||
    (canEdit && archivedCount > 0);

  return (
    <>
      {/* Top Floating App Bar — responsive for both desktop and small mobile screens */}
      <div
        ref={headerRef}
        className="fixed top-[max(0.625rem,env(safe-area-inset-top))] sm:top-4 left-2.5 right-2.5 sm:left-4 sm:right-4 z-20 flex items-center justify-between gap-2 sm:gap-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.4)] pointer-events-auto transition-colors"
      >
        {/* Left: Branding, Family Switcher & Desktop Code/Stats */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2 group cursor-pointer select-none shrink-0"
            title="Return to Home"
          >
            <span className="text-xl sm:text-2xl select-none group-hover:scale-105 transition-transform">
              🌳
            </span>
            <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight hidden sm:inline">
              F@milyTree
            </span>
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            <FamilySwitcher
              currentFamily={currentFamily}
              availableFamilies={availableFamilies}
              onSelectFamily={onSelectFamily}
              onOpenNewTreeModal={onOpenNewTreeModal}
              onOpenJoinModal={onOpenJoinModal}
              onRenameFamily={onRenameFamily}
              onDeleteFamily={onDeleteFamily}
              isLiveDb={isLiveDb}
              currentUserRole={userRole}
            />

            {/* Family Code Badge (Desktop; accessible inside mobile menu on < md) */}
            {currentFamily?.familyCode && (
              <button
                onClick={handleCopyFamilyCode}
                title="Click to copy unique Family ID"
                className="hidden md:inline-flex items-center gap-1 text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 px-2 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer shrink-0"
              >
                <span>ID: {currentFamily.familyCode}</span>
                <Copy className="w-2.5 h-2.5 text-indigo-500" />
              </button>
            )}

            {/* Clickable Stats Pill (Desktop lg+) */}
            <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700 shrink-0">
              <button
                onClick={onOpenStats}
                title="Click to view detailed statistics"
                className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium flex items-center gap-1.5 transition-colors group shrink-0 cursor-pointer"
              >
                <span>{stats.memberCount} members</span>
                <span>•</span>
                <span>{stats.unionCount} unions</span>
                <span>•</span>
                <span className="group-hover:underline flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                  <BarChart3 className="w-3 h-3" /> Stats
                </span>
              </button>

              {isLiveDb && (
                <span className="text-[10px] text-emerald-600 font-bold inline-flex items-center gap-1 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live DB
                </span>
              )}

              {onlineContacts.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  title={`Online now: ${onlineContacts.map((c) => c.name).join(', ')}`}
                  className="hidden xl:inline-flex items-center -space-x-1.5 pl-1 cursor-pointer group"
                >
                  {onlineContacts.slice(0, 3).map((c) => (
                    <span
                      key={c.userId}
                      className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-sm overflow-hidden"
                    >
                      {c.avatarUrl ? (
                        <img src={c.avatarUrl} alt={c.name} className="w-full h-full object-cover" />
                      ) : (
                        c.name?.[0] || 'U'
                      )}
                    </span>
                  ))}
                  {onlineContacts.length > 3 && (
                    <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                      +{onlineContacts.length - 3}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center: Focus Banner on Desktop lg+ */}
        {focusMember && (
          <div className="hidden lg:flex bg-indigo-900 text-white px-3 py-1 rounded-xl shadow border border-indigo-700/50 items-center gap-2 pointer-events-auto shrink-0 animate-in zoom-in-95">
            <span className="text-xs font-semibold">
              Focus:{' '}
              <span className="underline decoration-indigo-400 font-bold">
                {focusMember.firstName}
              </span>
            </span>
            {onChangeBranchFilter && (
              <div className="flex items-center gap-0.5 bg-indigo-950/70 p-0.5 rounded-lg border border-indigo-700/50">
                {[
                  { id: 'immediate', label: 'Near' },
                  { id: 'ancestors', label: 'Ancestors' },
                  { id: 'descendants', label: 'Descendants' },
                  { id: 'bloodline', label: 'Bloodline' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeBranchFilter(opt.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                      branchFilter === opt.id
                        ? 'bg-white text-indigo-900 shadow-sm'
                        : 'text-indigo-200 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={onResetFocus}
              className="text-xs px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        )}

        {/* Right: Quick Action Buttons & Account */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Fix Layout (Lock/Unlock) Toggle — hidden in read-only viewer mode */}
          {canEdit ? (
            isLayoutFixed ? (
              <button
                onClick={onToggleFixLayout}
                title="Tree layout is Fixed (Locked). Click to unlock and arrange cards."
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/80 shadow-sm transition-all active:scale-[0.97] cursor-pointer shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Fixed</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={onToggleFixLayout}
                  title="Click to Fix & Lock this tree arrangement"
                  className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/25 transition-all active:scale-[0.97] cursor-pointer animate-pulse"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Fix Layout</span>
                  <span className="sm:hidden">Fix</span>
                </button>
                <button
                  onClick={onResetToAutoLayout}
                  title="Reset cards to automatic layout"
                  className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-all active:scale-[0.97] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Auto-Align</span>
                </button>
              </div>
            )
          ) : (
            <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View-Only</span>
              <span className="sm:hidden">View</span>
            </span>
          )}

          {/* Desktop Action Pills (hidden on mobile; placed inside mobile menu button below) */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <AnimatedThemeToggler />

            <button
              onClick={onOpenJoinModal}
              title="Join an existing family tree using Family ID / Code"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 transition-all active:scale-[0.97] cursor-pointer shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Join with ID</span>
            </button>

            <button
              onClick={onOpenNewTreeModal}
              title="Create a new family tree in database"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all active:scale-[0.97] cursor-pointer shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>+ New Tree Structure</span>
            </button>
          </div>

          {/* Mobile Compact Actions Dropdown Trigger (< md) */}
          <div className="relative md:hidden shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowUserMenu(false);
                setShowMobileHeaderMenu(prev => !prev);
              }}
              aria-label="Tree options menu"
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMobileHeaderMenu && (
              <div className="absolute top-full right-0 mt-2 w-64 max-w-[calc(100vw-1.25rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 animate-in fade-in zoom-in-95 text-xs text-slate-900 dark:text-slate-100 space-y-1">
                {currentFamily?.familyCode && (
                  <button
                    onClick={() => {
                      handleCopyFamilyCode();
                      setShowMobileHeaderMenu(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-between gap-2 font-mono font-bold"
                  >
                    <span>ID: {currentFamily.familyCode}</span>
                    <span className="flex items-center gap-1 text-[10px] font-sans">
                      <Copy className="w-3 h-3" /> Copy
                    </span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowMobileHeaderMenu(false);
                    onOpenStats?.();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-200 font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                    Tree Statistics
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {stats.memberCount}m • {stats.unionCount}u
                  </span>
                </button>

                {canEdit && !isLayoutFixed && (
                  <button
                    onClick={() => {
                      setShowMobileHeaderMenu(false);
                      onResetToAutoLayout?.();
                    }}
                    className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-200 font-semibold"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-500" />
                    <span>Auto-Align Tree</span>
                  </button>
                )}

                <button
                  onClick={(e) => {
                    toggleTheme(e);
                    setShowMobileHeaderMenu(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-200 font-semibold"
                >
                  <span className="flex items-center gap-2">
                    {isDark ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-indigo-500" />
                    )}
                    <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
                  </span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                {canInstallApp && onInstallApp && (
                  <button
                    onClick={() => {
                      setShowMobileHeaderMenu(false);
                      onInstallApp();
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 flex items-center gap-2 font-bold"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Install App on Phone</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowMobileHeaderMenu(false);
                    onOpenJoinModal?.();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Join with Family ID</span>
                </button>

                <button
                  onClick={() => {
                    setShowMobileHeaderMenu(false);
                    onOpenNewTreeModal?.();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center gap-2 font-bold"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>+ New Tree Structure</span>
                </button>
              </div>
            )}
          </div>

          {/* User Profile / Auth Button */}
          {isDemoMode ? (
            <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200 dark:border-slate-700 shrink-0">
              <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded-lg border border-purple-200 hidden lg:inline">
                ⚡ Demo Mode
              </span>
              <Link
                to="/signup"
                className="px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <span className="hidden sm:inline">Save My Tree</span>
                <span className="sm:hidden">Save</span>
              </Link>
            </div>
          ) : currentUser ? (
            <div className="relative pl-1 border-l border-slate-200 dark:border-slate-700 shrink-0">
              <button
                onClick={() => {
                  setShowMobileHeaderMenu(false);
                  setShowUserMenu(prev => !prev);
                }}
                title={currentUser.name}
                className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white font-bold text-xs flex items-center justify-center shadow-sm overflow-hidden border border-white hover:ring-2 hover:ring-indigo-400 transition-all cursor-pointer"
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentUser.name?.[0] || 'U'
                )}
              </button>

              {showUserMenu && (
                <div className="absolute top-full right-0 mt-2 w-56 max-w-[calc(100vw-1.25rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 text-xs text-slate-900 dark:text-white">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                  </div>

                  <div className="p-1">
                    {canInstallApp && onInstallApp && (
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onInstallApp();
                        }}
                        className="w-full px-3 py-2 text-left text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center gap-2 font-semibold transition-colors cursor-pointer rounded-xl"
                      >
                        <Smartphone className="w-4 h-4 text-amber-500" />
                        <span>Install App</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        if (onLogout) onLogout();
                      }}
                      className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 font-semibold transition-colors cursor-pointer rounded-xl"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Compact Focus Banner on < lg viewports so top bar never overflows */}
      {focusMember && (
        <div className="lg:hidden fixed top-[calc(3.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-1rem)] bg-indigo-900 text-white px-2.5 py-1.5 rounded-xl shadow-lg border border-indigo-700/60 flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto animate-in zoom-in-95">
          <span className="text-[11px] font-semibold truncate max-w-[110px]">
            Focus: <span className="font-bold">{focusMember.firstName}</span>
          </span>
          {onChangeBranchFilter && (
            <div className="flex items-center gap-0.5 bg-indigo-950/70 p-0.5 rounded-lg">
              {[
                { id: 'immediate', label: 'Near' },
                { id: 'ancestors', label: 'Ancestors' },
                { id: 'descendants', label: 'Kids' },
                { id: 'bloodline', label: 'Line' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeBranchFilter(opt.id)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    branchFilter === opt.id
                      ? 'bg-white text-indigo-900'
                      : 'text-indigo-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={onResetFocus}
            className="text-[11px] px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>
      )}

      {/* Floating Legend Popover */}
      {showLegend && (
        <div className="fixed top-[calc(4.5rem+env(safe-area-inset-top))] sm:top-20 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-40 w-[calc(100vw-2rem)] sm:w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-4 text-xs space-y-3 animate-in fade-in zoom-in-95 pointer-events-auto text-slate-900 dark:text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">Family Tree Legend</span>
            <button
              onClick={() => setShowLegend(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Relationship Lines
            </span>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-0.5 bg-slate-500" />
              <span className="text-slate-700 dark:text-slate-300">Biological Parent-Child</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-0.5 border-t-2 border-dashed border-purple-500" />
              <span className="text-slate-700 dark:text-slate-300">Adoptive Parent-Child</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-0.5 border-t-2 border-dotted border-amber-500" />
              <span className="text-slate-700 dark:text-slate-300">Guardian / Foster</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-0.5 border-t-2 border-dashed border-rose-500" />
              <span className="text-slate-700 dark:text-slate-300">Divorced / Separated Union</span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Node Indicators
            </span>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-[10px]">
                💍
              </div>
              <span className="text-slate-700 dark:text-slate-300">
                Family Union (Click to view)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                ✓
              </div>
              <span className="text-slate-700 dark:text-slate-300">Verified / Claimed User</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                +2
              </div>
              <span className="text-slate-700 dark:text-slate-300">Collapsed Children Branch</span>
            </div>
          </div>
        </div>
      )}

      {/* Desktop macOS-Style Interactive Dock (md+) */}
      <div className="hidden md:block">
        <Dock
          items={dockItems}
          position="bottom"
          theme={isDark ? 'dark' : 'light'}
          baseItemSize={44}
          magnification={62}
          distance={150}
          panelHeight={60}
          gap={8}
          roundness={0.6}
          className="!z-30 shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
        />
      </div>

      {/* Mobile Bottom Action Bar (< md) — 5 crisp touch targets, never overflows or collides */}
      <div className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-1.25rem)] max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_10px_35px_rgba(0,0,0,0.15)] px-1.5 py-1.5 flex items-center justify-around gap-1 pointer-events-auto">
        {canEdit ? (
          <button
            type="button"
            onClick={onQuickAdd}
            className="flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-emerald-600 dark:text-emerald-400 active:bg-emerald-50 dark:active:bg-emerald-950/50 active:scale-95 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span className="text-[10px] font-bold">Add</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenMilestones}
            className="relative flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-amber-500 active:bg-amber-50 dark:active:bg-amber-950/40 active:scale-95 transition-all cursor-pointer"
          >
            <Cake className="w-4 h-4" />
            <span className="text-[10px] font-bold">Events</span>
            {upcomingMilestonesCount > 0 && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-indigo-600 dark:text-indigo-400 active:bg-indigo-50 dark:active:bg-indigo-950/50 active:scale-95 transition-all cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span className="text-[10px] font-bold">Search</span>
        </button>

        <button
          type="button"
          onClick={onOpenRelationFinder}
          className="flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-violet-600 dark:text-violet-400 active:bg-violet-50 dark:active:bg-violet-950/50 active:scale-95 transition-all cursor-pointer"
        >
          <GitCompare className="w-4 h-4" />
          <span className="text-[10px] font-bold">Related</span>
        </button>

        <button
          type="button"
          onClick={onOpenChat}
          className="relative flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-emerald-600 dark:text-emerald-400 active:bg-emerald-50 dark:active:bg-emerald-950/40 active:scale-95 transition-all cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="text-[10px] font-bold">Chat</span>
          {unreadChatCount > 0 && (
            <span className="absolute top-0.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
              {unreadChatCount > 99 ? '99+' : unreadChatCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowMobileMoreSheet(true)}
          className="relative flex-1 py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 active:scale-95 transition-all cursor-pointer"
        >
          <LayoutGrid className="w-4 h-4" />
          <span className="text-[10px] font-bold">More</span>
          {hasMobileBadge && (
            <span className="absolute top-1 right-3 w-2 h-2 rounded-full bg-rose-500" />
          )}
        </button>
      </div>

      {/* Mobile "More Tools" Bottom Sheet (< md) */}
      {showMobileMoreSheet && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-end justify-center animate-in fade-in duration-150"
          onClick={() => setShowMobileMoreSheet(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl space-y-3 animate-in slide-in-from-bottom-4 duration-200 text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Tree Tools
              </span>
              <button
                type="button"
                onClick={() => setShowMobileMoreSheet(false)}
                className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {mobileMoreActions.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => {
                    setShowMobileMoreSheet(false);
                    act.onClick?.();
                  }}
                  className={`relative p-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer ${
                    act.active
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800'
                  }`}
                >
                  {act.icon}
                  <span className="text-[11px] font-semibold leading-tight">{act.label}</span>
                  {act.badge && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {act.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Zoom Controls — raised above the bottom bar on mobile so there is zero overlap */}
      <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 right-3 md:right-6 z-20 flex flex-col gap-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-lg pointer-events-auto">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onZoomIn();
          }}
          title="Zoom In (+)"
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-95"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onZoomOut();
          }}
          title="Zoom Out (-)"
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-95"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-full h-px bg-slate-200 dark:bg-slate-800" />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFitView();
          }}
          title="Fit View to Screen"
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-95"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}
