import React, { useState } from 'react';
import { motion } from 'framer-motion';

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
 * 21st.dev / macOS-inspired Sliding Segmented Control (`layoutId` spring pill).
 */
export function SlidingTabs({
  tabs = [], // [{ id, label, icon? }]
  activeTab,
  onChange,
  layoutId = 'sliding-tab-pill',
  variant = 'light', // 'light' | 'dark' | 'emerald'
  className = '',
}) {
  const trackCls =
    variant === 'dark'
      ? 'bg-white/10 p-1 rounded-xl'
      : 'bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70';

  const pillCls =
    variant === 'dark'
      ? 'bg-indigo-600 shadow-sm'
      : variant === 'emerald'
        ? 'bg-emerald-600 shadow-sm'
        : 'bg-white dark:bg-slate-900 shadow-sm border border-slate-200/60 dark:border-slate-700/60';

  return (
    <div className={`inline-flex items-center gap-1 ${trackCls} ${className}`}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const textCls =
          variant === 'dark'
            ? isActive
              ? 'text-white'
              : 'text-slate-300 hover:text-white'
            : variant === 'emerald'
              ? isActive
                ? 'text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              : isActive
                ? 'text-indigo-700 dark:text-indigo-300'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200';

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange?.(tab.id)}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer select-none flex items-center gap-1.5 ${textCls}`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className={`absolute inset-0 rounded-lg ${pillCls}`}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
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
