import React, { useState, useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * React Bits-inspired Squish Switch:
 * Thumb stretches smoothly on press/flick and settles with crisp spring physics.
 */
export function SquishSwitch({
  checked = false,
  onChange,
  disabled = false,
  label = '',
  size = 'md',
  activeColor = 'bg-emerald-500',
}) {
  const [pressing, setPressing] = useState(false);

  const dims =
    size === 'sm'
      ? { track: 'w-9 h-5', thumb: 14, travel: 16 }
      : { track: 'w-11 h-6', thumb: 18, travel: 20 };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label || undefined}
      disabled={disabled}
      onPointerDown={() => !disabled && setPressing(true)}
      onPointerUp={() => setPressing(false)}
      onPointerLeave={() => setPressing(false)}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 ${dims.track} ${
        checked ? activeColor : 'bg-slate-300 dark:bg-slate-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 28, mass: 0.7 }}
        animate={{
          x: checked ? dims.travel : 0,
          width: pressing ? dims.thumb + 5 : dims.thumb,
        }}
        style={{ height: dims.thumb }}
        className="rounded-full bg-white shadow-sm block"
      />
    </button>
  );
}

/**
 * 21st.dev / macOS-inspired Sliding Segmented Control (`layoutId` spring pill)
 * with unified Glassic Gradient surfaces.
 */
export function SlidingTabs({
  tabs = [], // [{ id, label, icon? }]
  activeTab,
  onChange,
  layoutId = 'sliding-tab-pill',
  variant = 'light', // 'light' | 'dark' | 'emerald' | 'glassicDark'
  fullWidth = false,
  size = 'md', // 'sm' | 'md'
  className = '',
}) {
  const isDarkSurface = variant === 'dark' || variant === 'glassicDark';
  const trackCls = isDarkSurface
    ? 'glassic-tab-track-dark p-1 rounded-xl'
    : 'glassic-tab-track p-1 rounded-xl';

  const pillCls =
    variant === 'glassicDark'
      ? 'glassic-tab-pill-light'
      : variant === 'dark'
        ? 'glassic-tab-pill'
        : variant === 'emerald'
          ? 'glassic-tab-pill-emerald'
          : 'glassic-tab-pill';

  return (
    <div
      className={`${fullWidth ? 'flex w-full' : 'inline-flex'} items-center gap-1 ${trackCls} ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const textCls =
          variant === 'glassicDark'
            ? isActive
              ? 'text-slate-900'
              : 'text-white/80 hover:text-white'
            : isActive
              ? 'text-white'
              : isDarkSurface
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white';

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange?.(tab.id)}
            className={`relative ${fullWidth ? 'flex-1 justify-center' : ''} ${
              size === 'sm' ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
            } rounded-lg font-bold transition-colors cursor-pointer select-none flex items-center gap-1.5 whitespace-nowrap shrink-0 ${textCls}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className={`absolute inset-0 rounded-lg ${pillCls}`}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * React Bits-inspired Spring Checkmark animation.
 */
export function SpringCheck({ size = 40, className = 'text-emerald-500' }) {
  return (
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <motion.circle
          cx="12"
          cy="12"
          r="10"
          initial={{ pathLength: 0, opacity: 0.3 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
        <motion.path
          d="M7.5 12.5l3 3 6-6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.15, duration: 0.28, ease: 'easeOut' }}
        />
      </svg>
    </motion.div>
  );
}

/**
 * WhatsApp / iMessage-style staggered 3-dot typing indicator bubble.
 */
export function TypingDotsPill({ namesText = 'Typing' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl rounded-tl-sm bg-white dark:bg-[#202c33] shadow-sm text-[11px] text-slate-600 dark:text-slate-300"
    >
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ y: [0, -3.5, 0], opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
            className="w-1.5 h-1.5 rounded-full bg-emerald-500"
          />
        ))}
      </span>
      <span className="font-medium truncate max-w-[180px]">{namesText}</span>
    </motion.div>
  );
}

/**
 * 21st.dev-inspired Kinetic Split-Arc Ring Spinner:
 * Dual precision arcs with breathing dash sweep and crisp rounded stroke caps.
 */
export function KineticRingSpinner({
  size = 18,
  colorClass = 'text-emerald-500',
  trackClass = 'opacity-20',
}) {
  const prefersReduced = useReducedMotion();

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-flex items-center justify-center shrink-0 ${colorClass}`}
      style={{ width: size, height: size }}
    >
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2.4"
          className={trackClass}
        />
        <motion.circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="36 56"
          animate={
            prefersReduced
              ? undefined
              : {
                  strokeDasharray: ['16 56', '40 56', '16 56'],
                  strokeDashoffset: [0, -14, -56],
                }
          }
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.svg>
    </span>
  );
}

/**
 * 21st.dev App-inspired 4-bar rhythmic Wave / Sync Loader.
 */
export function WaveBarSpinner({
  size = 'md', // 'sm' | 'md'
  colorClass = 'bg-emerald-500',
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const dims =
    size === 'sm'
      ? { bar: 'w-[2.5px]', heights: [5, 13, 6] }
      : { bar: 'w-[3px]', heights: [7, 18, 8] };

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-flex items-center gap-[3px] shrink-0 ${className}`}
      style={{ height: size === 'sm' ? 14 : 20 }}
    >
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className={`${dims.bar} rounded-full ${colorClass}`}
          animate={
            prefersReduced
              ? { height: dims.heights[1] * 0.65 }
              : { height: dims.heights, opacity: [0.55, 1, 0.55] }
          }
          transition={{
            duration: 0.72,
            repeat: Infinity,
            delay: i * 0.11,
            ease: 'easeInOut',
          }}
        />
      ))}
    </span>
  );
}

/**
 * Unique F@milyTree Orbital Heritage Loader (21st.dev spinner-loaders style):
 * Counter-rotating heritage orbit rings, satellite family-node dots, and pulsing tree emblem.
 */
export function HeritageOrbitalLoader({
  label = 'Loading F@milyTree...',
  sublabel = '',
  compact = false,
}) {
  const prefersReduced = useReducedMotion();
  const gradId = useId();

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center select-none font-['Plus_Jakarta_Sans',sans-serif] ${
        compact ? 'py-6' : 'w-screen h-screen bg-slate-50 dark:bg-slate-950'
      }`}
    >
      <div className="relative flex items-center justify-center w-24 h-24">
        {/* Soft ambient radial halo */}
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { scale: [0.92, 1.08, 0.92], opacity: [0.35, 0.65, 0.35] }
          }
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-1 rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-400/15 to-indigo-500/20 blur-md"
        />

        {/* Outer Orbital Ring with two satellite family nodes */}
        <motion.div
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border border-emerald-500/25 dark:border-emerald-400/20"
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-md shadow-emerald-500/40" />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/40" />
        </motion.div>

        {/* Inner Counter-Rotating Kinetic Arc */}
        <motion.svg
          width="70"
          height="70"
          viewBox="0 0 70 70"
          fill="none"
          className="absolute"
          animate={prefersReduced ? undefined : { rotate: -360 }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'linear' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="55%" stopColor="#14b8a6" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
          <circle
            cx="35"
            cy="35"
            r="30"
            stroke={`url(#${gradId})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="62 128"
          />
        </motion.svg>

        {/* Center Pulsing F@milyTree Core */}
        <motion.div
          animate={prefersReduced ? undefined : { scale: [0.96, 1.05, 0.96] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 shadow-lg flex items-center justify-center text-xl"
        >
          🌳
        </motion.div>
      </div>

      <div className="mt-4 text-center space-y-1">
        <div className="flex items-center justify-center gap-2">
          <span className="font-bold text-sm text-slate-800 dark:text-slate-100 tracking-tight">
            {label}
          </span>
        </div>
        {sublabel && (
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}
