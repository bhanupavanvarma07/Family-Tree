import React, { useState, useMemo } from 'react';
import {
  Compass,
  Search,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Layers,
  HelpCircle,
  RotateCcw,
  UserCheck,
  Shield,
  Eye,
  EyeOff,
  BarChart3,
  Archive,
  UserPlus,
  Users,
  History,
  Download,
  FolderPlus,
  Database,
  LogOut,
  User,
  KeyRound,
  Copy,
  Share2,
  Lock,
  Unlock,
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
}) {
  const { isDark } = useTheme();
  const [showLegend, setShowLegend] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Configure items for the React Bits macOS-Style Magnification Dock
  const dockItems = useMemo(() => [
    {
      icon: <Search className="w-5 h-5 text-indigo-600" />,
      label: "Search (⌘K)",
      onClick: onOpenSearch,
    },
    {
      icon: <UserPlus className="w-5 h-5 text-emerald-600" />,
      label: "Add Member",
      onClick: onQuickAdd,
    },
    {
      icon: <Download className="w-5 h-5 text-blue-600" />,
      label: "Export Tree (PNG / JSON)",
      onClick: onOpenExport,
    },
    {
      icon: <Share2 className="w-5 h-5 text-violet-600" />,
      label: "Invite Family",
      onClick: onOpenInvite,
    },
    {
      icon: <Users className="w-5 h-5 text-sky-600" />,
      label: "Collaborators & Roles",
      onClick: onOpenCollaborators,
    },
    {
      icon: <History className="w-5 h-5 text-amber-600" />,
      label: "Activity History",
      onClick: onOpenActivity,
    },
    { separator: true },
    {
      icon: isLayoutFixed ? <Lock className="w-5 h-5 text-emerald-600" /> : <Unlock className="w-5 h-5 text-amber-500" />,
      label: isLayoutFixed ? "Tree Layout: Fixed (Locked)" : "Tree Layout: Arrange (Drag Cards)",
      onClick: onToggleFixLayout,
      active: isLayoutFixed,
    },
    {
      icon: <Layers className="w-5 h-5 text-indigo-500" />,
      label: direction === 'vertical' ? 'Layout: Vertical (TB)' : 'Layout: Horizontal (LR)',
      onClick: onToggleDirection,
      active: true,
    },
    {
      icon: privacyMode === 'viewer' ? <EyeOff className="w-5 h-5 text-amber-600" /> : <Eye className="w-5 h-5 text-slate-600" />,
      label: privacyMode === 'viewer' ? 'Privacy: Protected View' : 'Privacy: Full View',
      onClick: onTogglePrivacy,
      active: privacyMode === 'viewer',
    },
    {
      icon: <Archive className="w-5 h-5 text-slate-600" />,
      label: `Archive / Trash (${archivedCount})`,
      onClick: onOpenArchive,
      badge: archivedCount > 0 ? archivedCount : null,
    },
    {
      icon: <UserCheck className="w-5 h-5 text-indigo-600" />,
      label: "Center on My Profile",
      onClick: onCenterOnMe,
    },
    {
      icon: <HelpCircle className="w-5 h-5 text-slate-500" />,
      label: "Tree Legend",
      onClick: () => setShowLegend(prev => !prev),
    },
  ], [
    onOpenSearch,
    onQuickAdd,
    onOpenExport,
    onOpenInvite,
    onOpenCollaborators,
    onOpenActivity,
    direction,
    onToggleDirection,
    privacyMode,
    onTogglePrivacy,
    archivedCount,
    onOpenArchive,
    onCenterOnMe,
  ]);

  return (
    <>
      {/* Top Floating App Bar (Clean Header) */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.4)] pointer-events-auto transition-colors">
        {/* Left: Branding matching Image 2, Family Switcher & Code */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2 group cursor-pointer select-none shrink-0"
            title="Return to Home"
          >
            <span className="text-xl sm:text-2xl select-none group-hover:scale-105 transition-transform">🌳</span>
            <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight hidden sm:inline">
              F@milyTree
            </span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            
            {/* Family Tree Switcher Dropdown */}
            <FamilySwitcher
              currentFamily={currentFamily}
              availableFamilies={availableFamilies}
              onSelectFamily={onSelectFamily}
              onOpenNewTreeModal={onOpenNewTreeModal}
              onOpenJoinModal={onOpenJoinModal}
              onDeleteFamily={onDeleteFamily}
              isLiveDb={isLiveDb}
            />

            {/* Family Code Badge with 1-click copy */}
            {currentFamily?.familyCode && (
              <button
                onClick={() => {
                  navigator.clipboard.writeText(currentFamily.familyCode);
                  alert(`Family ID "${currentFamily.familyCode}" copied to clipboard! Share it with your relatives to let them join.`);
                }}
                title="Click to copy unique Family ID"
                className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded-lg border border-indigo-200 transition-colors cursor-pointer shrink-0"
              >
                <span>ID: {currentFamily.familyCode}</span>
                <Copy className="w-2.5 h-2.5 text-indigo-500" />
              </button>
            )}

            {/* Clickable Stats Pill */}
            <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-slate-200 shrink-0">
              <button
                onClick={onOpenStats}
                title="Click to view detailed statistics"
                className="text-[11px] text-slate-500 hover:text-indigo-600 font-medium flex items-center gap-1.5 transition-colors group shrink-0 cursor-pointer"
              >
                <span>{stats.memberCount} members</span>
                <span>•</span>
                <span>{stats.unionCount} unions</span>
                <span>•</span>
                <span className="group-hover:underline flex items-center gap-1 font-semibold text-indigo-600">
                  <BarChart3 className="w-3 h-3" /> Stats
                </span>
              </button>

              {isLiveDb && (
                <span className="text-[10px] text-emerald-600 font-bold inline-flex items-center gap-1 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live DB
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Focus Banner if active */}
        {focusMember && (
          <div className="bg-indigo-900 text-white px-3 py-1.5 rounded-xl shadow border border-indigo-700/50 flex items-center gap-2 pointer-events-auto shrink-0 animate-in zoom-in-95">
            <span className="text-xs font-semibold">
              Focused on: <span className="underline decoration-indigo-400 font-bold">{focusMember.firstName} {focusMember.lastName}</span>
            </span>
            <button
              onClick={onResetFocus}
              className="text-xs px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset View
            </button>
          </div>
        )}

        {/* Right: Quick Action Buttons & Account */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Fix Layout (Lock/Unlock) Toggle */}
          {isLayoutFixed ? (
            <button
              onClick={onToggleFixLayout}
              title="Tree layout is Fixed (Locked). Click to unlock and arrange cards."
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/80 shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Fixed</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onToggleFixLayout}
                title="Click to Fix & Lock this tree arrangement"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md shadow-amber-500/25 transition-all cursor-pointer animate-pulse"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Fix Layout</span>
              </button>
              <button
                onClick={onResetToAutoLayout}
                title="Reset cards to automatic layout"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Auto-Align</span>
              </button>
            </div>
          )}

          {/* Magic UI Animated Theme Toggler */}
          <AnimatedThemeToggler />

          {/* Join Tree Button */}
          <button
            onClick={onOpenJoinModal}
            title="Join an existing family tree using Family ID / Code"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 transition-all cursor-pointer shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="hidden sm:inline">Join with ID</span>
            <span className="sm:hidden">Join</span>
          </button>

          {/* Create New Tree Button */}
          <button
            onClick={onOpenNewTreeModal}
            title="Create a new family tree in database"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 transition-all cursor-pointer shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">+ New Tree Structure</span>
            <span className="sm:hidden">+ New</span>
          </button>

          {/* User Profile / Auth Button */}
          {isDemoMode ? (
            <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200 shrink-0">
              <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded-lg border border-purple-200 hidden sm:inline">
                ⚡ Demo Mode
              </span>
              <Link
                to="/signup"
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                Save My Tree
              </Link>
            </div>
          ) : currentUser ? (
            <div className="relative pl-1 border-l border-slate-200 shrink-0">
              <button
                onClick={() => setShowUserMenu(prev => !prev)}
                title={currentUser.name}
                className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white font-bold text-xs flex items-center justify-center shadow-sm overflow-hidden border border-white hover:ring-2 hover:ring-indigo-400 transition-all cursor-pointer"
              >
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : (
                  currentUser.name?.[0] || 'U'
                )}
              </button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 text-xs text-slate-900 dark:text-white">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                  </div>

                  <div className="p-1">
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

      {/* Floating Legend Popover */}
      {showLegend && (
        <div className="absolute top-20 right-4 z-30 w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-4 text-xs space-y-3 animate-in fade-in zoom-in-95 pointer-events-auto text-slate-900 dark:text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">Family Tree Legend</span>
            <button onClick={() => setShowLegend(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">✕</button>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Relationship Lines</span>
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
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Node Indicators</span>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-[10px]">💍</div>
              <span className="text-slate-700 dark:text-slate-300">Family Union (Click to view)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</div>
              <span className="text-slate-700 dark:text-slate-300">Verified / Claimed User</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">+2</div>
              <span className="text-slate-700 dark:text-slate-300">Collapsed Children Branch</span>
            </div>
          </div>
        </div>
      )}

      {/* React Bits macOS-Style Interactive Dock */}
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

      {/* Bottom Right Floating Zoom Controls */}
      <div className="absolute bottom-6 right-6 z-20 flex flex-col gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-lg pointer-events-auto">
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
