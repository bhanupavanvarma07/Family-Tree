import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

/**
 * React Bits BlurText:
 * Animates headings word-by-word from subtle blur into crisp focus.
 */
export function BlurText({
  text = '',
  className = '',
  delayStep = 0.045,
  as: Component = 'span',
}) {
  const prefersReduced = useReducedMotion();
  const words = String(text).split(' ').filter(Boolean);

  if (prefersReduced) {
    return <Component className={className}>{text}</Component>;
  }

  return (
    <Component className={`inline-flex flex-wrap gap-x-[0.28em] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ filter: 'blur(8px)', opacity: 0, y: 6 }}
          animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
          transition={{
            duration: 0.36,
            delay: idx * delayStep,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </Component>
  );
}

/**
 * React Bits SpotlightCard:
 * Mouse-tracking radial light glow across card surfaces.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(16, 185, 129, 0.14)',
  onClick,
  ...rest
}) {
  const divRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      onClick={onClick}
      className={`relative overflow-hidden ${className}`}
      {...rest}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * React Bits StarBorder:
 * Subtle animated shimmer border accent for pinned announcements or featured banners.
 */
export function StarBorder({
  children,
  className = '',
  innerClassName = '',
  glowColor = 'from-amber-400 via-emerald-400 to-indigo-400',
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div className={`relative p-[1px] overflow-hidden ${className}`}>
      <motion.div
        aria-hidden="true"
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className={`pointer-events-none absolute -inset-[120%] bg-gradient-to-r ${glowColor} opacity-45`}
      />
      <div className={`relative z-10 ${innerClassName}`}>{children}</div>
    </div>
  );
}

/**
 * React Bits Magnet:
 * Subtle cursor-following magnetic pull on interactive buttons/actions.
 */
export function Magnet({ children, strength = 0.28, className = '' }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 20 });
  const springY = useSpring(y, { stiffness: 320, damping: 20 });

  const handleMouseMove = (e) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(dx);
    y.set(dy);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={prefersReduced ? undefined : { x: springX, y: springY }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * React Bits ClickSpark:
 * Emits crisp emerald/gold micro-sparks on click (reactions, poll votes, quick actions).
 */
export function ClickSpark({
  children,
  className = '',
  sparkColor = '#10b981',
  sparkCount = 8,
}) {
  const prefersReduced = useReducedMotion();
  const [sparks, setSparks] = useState([]);
  const idRef = useRef(0);

  const triggerSpark = useCallback(
    (e) => {
      if (prefersReduced) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const cy = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const batchId = ++idRef.current;

      setSparks((prev) => [...prev.slice(-16), { id: batchId, cx, cy }]);
      setTimeout(() => {
        setSparks((prev) => prev.filter((s) => s.id !== batchId));
      }, 520);
    },
    [prefersReduced]
  );

  return (
    <div onClick={triggerSpark} className={`relative inline-flex ${className}`}>
      {children}
      <AnimatePresence>
        {sparks.map((batch) =>
          Array.from({ length: sparkCount }).map((_, idx) => {
            const angle = (idx / sparkCount) * Math.PI * 2;
            const dist = 16 + (idx % 2) * 8;
            return (
              <motion.span
                key={`${batch.id}-${idx}`}
                aria-hidden="true"
                initial={{
                  x: batch.cx,
                  y: batch.cy,
                  scale: 1,
                  opacity: 1,
                }}
                animate={{
                  x: batch.cx + Math.cos(angle) * dist,
                  y: batch.cy + Math.sin(angle) * dist,
                  scale: 0,
                  opacity: 0,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="pointer-events-none absolute left-0 top-0 w-1.5 h-1.5 rounded-full z-50"
                style={{
                  backgroundColor: idx % 2 === 0 ? sparkColor : '#f59e0b',
                }}
              />
            );
          })
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * React Bits AnimatedList item wrapper:
 * Smooth staggered entrance for conversation rows & quick items.
 */
export function AnimatedListRow({ index = 0, children, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 420,
        damping: 30,
        delay: Math.min(index * 0.035, 0.28),
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 21st.dev App UI Floating Emoji Reaction Dock:
 * Hover-elevating emoji strip with bouncy micro-physics.
 */
export function FloatingEmojiDock({ emojis = [], onPick }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.88, y: 4 }}
      transition={{ type: 'spring', stiffness: 480, damping: 28 }}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-lg"
    >
      {emojis.map((em) => (
        <motion.button
          key={em}
          type="button"
          whileHover={{ scale: 1.38, y: -4 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 520, damping: 20 }}
          onClick={(e) => {
            e.stopPropagation();
            onPick?.(em);
          }}
          className="w-7 h-7 rounded-full flex items-center justify-center text-base cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-800"
        >
          {em}
        </motion.button>
      ))}
    </motion.div>
  );
}

/**
 * 21st.dev-style Live Online Status Pill with pulsing signal rings.
 */
export function OnlinePresencePill({ count = 0 }) {
  if (count <= 0) return null;
  return (
    <motion.span
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0"
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
      </span>
      <span>{count} online</span>
    </motion.span>
  );
}
