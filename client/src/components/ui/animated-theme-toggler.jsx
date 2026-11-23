import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { cn } from '../../utils/utils.js';

/**
 * AnimatedThemeToggler (Magic UI style)
 * Smooth light/dark theme toggler utilizing the browser's View Transitions API
 * with customizable clip-path reveal animations and micro-animated Sun/Moon icons.
 *
 * @param {string} variant - 'circle' | 'square' | 'diamond'
 * @param {number} duration - transition duration in ms (default 450)
 * @param {boolean} fromCenter - expand from viewport center instead of button
 * @param {string} className - extra tailwind classes
 */
export function AnimatedThemeToggler({
  variant = 'circle',
  duration = 450,
  fromCenter = false,
  className,
  ...props
}) {
  const { isDark, toggleTheme } = useTheme();

  const handleClick = (e) => {
    toggleTheme(e, { variant, duration, fromCenter });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={cn(
        'group relative inline-flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300 cursor-pointer select-none',
        'border backdrop-blur-md shadow-sm',
        isDark
          ? 'bg-white/10 hover:bg-white/20 border-white/15 text-amber-300 hover:text-amber-200 shadow-amber-500/10'
          : 'bg-slate-100 hover:bg-slate-200 border-slate-300/80 text-slate-700 hover:text-indigo-600 shadow-slate-900/5',
        className
      )}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.div
            key="sun"
            initial={{ rotate: -90, scale: 0, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="flex items-center justify-center"
          >
            <Sun className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
          </motion.div>
        ) : (
          <motion.div
            key="moon"
            initial={{ rotate: 90, scale: 0, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="flex items-center justify-center"
          >
            <Moon className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}

export default AnimatedThemeToggler;
