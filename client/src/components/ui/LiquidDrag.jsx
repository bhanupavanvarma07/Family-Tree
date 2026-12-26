import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useVelocity,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, Hand } from 'lucide-react';
import './LiquidDrag.css';

/**
 * React Bits LiquidDrag-JS-CSS adaptation tailored for interactive feature showcases:
 * Combines mouse/touch drag, momentum spring physics, velocity-driven liquid skew/stretch,
 * cursor-following glass sheen, keyboard arrows, and optional scroll-progress sync.
 */
export default function LiquidDrag({
  items = [],
  renderItem,
  scrollProgress,
  showArrows = true,
  keyboard = true,
  dragSensitivity = 1.15,
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef(null);
  const trackRef = useRef(null);

  const [maxTravel, setMaxTravel] = useState(2000);
  const [stepSize, setStepSize] = useState(640);
  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Combined horizontal offset (vertical scroll progress + interactive drag/arrow nudges)
  const rawScrollX = useMotionValue(0);
  const manualOffset = useMotionValue(0);

  const combinedTarget = useMotionValue(0);
  const smoothX = useSpring(combinedTarget, {
    stiffness: 260,
    damping: 30,
    mass: 0.75,
  });

  // Liquid distortion driven by real-time horizontal velocity
  const xVelocity = useVelocity(smoothX);
  const liquidSkew = useTransform(xVelocity, [-2200, 0, 2200], [5.5, 0, -5.5]);
  const liquidScaleX = useTransform(xVelocity, [-2200, 0, 2200], [1.035, 1, 1.035]);
  const liquidScaleY = useTransform(xVelocity, [-2200, 0, 2200], [0.975, 1, 0.975]);

  const pointerRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startManual: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });

  const clampOffset = useCallback(
    (val) => Math.max(-maxTravel, Math.min(0, val)),
    [maxTravel]
  );

  const syncCombined = useCallback(
    (sVal, mVal) => {
      const clamped = clampOffset(sVal + mVal);
      combinedTarget.set(clamped);
      if (stepSize > 0 && items.length > 0) {
        const idx = Math.round(Math.abs(clamped) / stepSize);
        setActiveIndex(Math.min(items.length - 1, Math.max(0, idx)));
      }
    },
    [clampOffset, combinedTarget, stepSize, items.length]
  );

  // Measure horizontal track overflow & card step cleanly
  useEffect(() => {
    const measure = () => {
      if (!trackRef.current) return;
      const trackW = trackRef.current.scrollWidth;
      const screenW = window.innerWidth;
      const pad = screenW < 640 ? 32 : 120;
      const nextMax = Math.max(0, trackW - screenW + pad);
      setMaxTravel(nextMax);

      const firstCard = trackRef.current.firstElementChild;
      if (firstCard) {
        const gap = screenW < 640 ? 24 : 32;
        setStepSize(firstCard.getBoundingClientRect().width + gap);
      }
    };

    measure();
    const timer = setTimeout(measure, 300);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
    };
  }, [items.length]);

  // Listen to vertical scrollYProgress when provided
  useEffect(() => {
    if (!scrollProgress) return undefined;
    const unsubscribe = scrollProgress.on('change', (v) => {
      const s = -v * maxTravel;
      rawScrollX.set(s);
      syncCombined(s, manualOffset.get());
    });
    return () => unsubscribe();
  }, [scrollProgress, maxTravel, rawScrollX, manualOffset, syncCombined]);

  const jumpByStep = useCallback(
    (dir) => {
      const currentTotal = combinedTarget.get();
      const targetTotal = clampOffset(currentTotal - dir * stepSize);
      const nextManual = targetTotal - rawScrollX.get();
      manualOffset.set(nextManual);
      syncCombined(rawScrollX.get(), nextManual);
    },
    [clampOffset, combinedTarget, stepSize, rawScrollX, manualOffset, syncCombined]
  );

  const jumpToIndex = useCallback(
    (idx) => {
      const targetTotal = clampOffset(-idx * stepSize);
      const nextManual = targetTotal - rawScrollX.get();
      manualOffset.set(nextManual);
      syncCombined(rawScrollX.get(), nextManual);
    },
    [clampOffset, stepSize, rawScrollX, manualOffset, syncCombined]
  );

  // Keyboard navigation (Left / Right arrows when visible)
  useEffect(() => {
    if (!keyboard) return undefined;
    const onKeyDown = (e) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.8 && rect.bottom > window.innerHeight * 0.2;
      if (!inView) return;
      if (e.key === 'ArrowRight') {
        jumpByStep(1);
      } else if (e.key === 'ArrowLeft') {
        jumpByStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboard, jumpByStep]);

  const handlePointerDown = (e) => {
    // Ignore arrow buttons or interactive pills
    if (e.target.closest('button, a')) return;
    pointerRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startManual: manualOffset.get(),
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
  };

  const handlePointerMove = (e) => {
    // Update cursor-tracking liquid sheen coordinates on cards
    const cards = trackRef.current?.querySelectorAll('.liquid-drag-card');
    if (cards) {
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (
          e.clientX >= rect.left - 80 &&
          e.clientX <= rect.right + 80 &&
          e.clientY >= rect.top - 80 &&
          e.clientY <= rect.bottom + 80
        ) {
          card.style.setProperty('--liquid-x', `${e.clientX - rect.left}px`);
          card.style.setProperty('--liquid-y', `${e.clientY - rect.top}px`);
        }
      });
    }

    if (!pointerRef.current.active) return;

    const dxFromStart = e.clientX - pointerRef.current.startX;
    const dyFromStart = e.clientY - pointerRef.current.startY;
    if (!pointerRef.current.moved) {
      // Allow vertical page scroll on touchscreens without locking horizontal drag prematurely
      if (Math.abs(dyFromStart) > 8 && Math.abs(dyFromStart) > Math.abs(dxFromStart)) {
        pointerRef.current.active = false;
        return;
      }
      if (Math.abs(dxFromStart) < 6) return;
      pointerRef.current.moved = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    const now = performance.now();
    const dt = Math.max(8, now - pointerRef.current.lastTime);
    const dxStep = e.clientX - pointerRef.current.lastX;
    pointerRef.current.velocity = dxStep / dt;
    pointerRef.current.lastX = e.clientX;
    pointerRef.current.lastTime = now;

    const totalDx = dxFromStart * dragSensitivity;
    const rawTargetTotal = rawScrollX.get() + pointerRef.current.startManual + totalDx;
    const clampedTotal = clampOffset(rawTargetTotal);
    const nextManual = clampedTotal - rawScrollX.get();
    manualOffset.set(nextManual);
    syncCombined(rawScrollX.get(), nextManual);
  };

  const handlePointerUp = () => {
    if (!pointerRef.current.active) return;
    const didMove = pointerRef.current.moved;
    pointerRef.current.active = false;
    pointerRef.current.moved = false;
    setIsDragging(false);
    if (!didMove) return;

    // Subtle momentum throw on release
    const momentum = pointerRef.current.velocity * 220;
    if (Math.abs(momentum) > 20) {
      const thrownTotal = clampOffset(combinedTarget.get() + momentum);
      const nextManual = thrownTotal - rawScrollX.get();
      manualOffset.set(nextManual);
      syncCombined(rawScrollX.get(), nextManual);
    }
  };

  return (
    <div
      ref={stageRef}
      data-dragging={isDragging ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`liquid-drag-stage cursor-grab active:cursor-grabbing ${className}`}
    >
      {/* Draggable + Scroll-Linked Liquid Stream */}
      <div className="relative w-full overflow-hidden py-2">
        <motion.div
          ref={trackRef}
          style={{ x: smoothX }}
          className="liquid-drag-track flex gap-6 sm:gap-8 w-max px-6 sm:px-16 items-center"
        >
          {items.map((item, idx) => (
            <motion.div
              key={idx}
              style={
                prefersReduced
                  ? undefined
                  : {
                      skewX: liquidSkew,
                      scaleX: liquidScaleX,
                      scaleY: liquidScaleY,
                    }
              }
              className="liquid-drag-card shrink-0 rounded-[28px] sm:rounded-[36px]"
            >
              {renderItem(item, idx)}
              <div className="liquid-drag-sheen" aria-hidden="true" />
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Liquid Drag Controls: Prev/Next Glassic Arrows + Active Pill Indicators */}
      {showArrows && items.length > 1 && (
        <div className="max-w-7xl mx-auto px-4 mt-4 sm:mt-5 flex items-center justify-center gap-3 relative z-10">
          <button
            type="button"
            onClick={() => jumpByStep(-1)}
            disabled={activeIndex === 0}
            aria-label="Previous feature card"
            className="w-9 h-9 rounded-full glassic-tab-track flex items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-90 transition-all disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="glassic-tab-track px-2.5 py-1.5 rounded-full flex items-center gap-1.5">
            {items.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={item.title || idx}
                  type="button"
                  onClick={() => jumpToIndex(idx)}
                  aria-label={`Jump to ${item.title || `card ${idx + 1}`}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? 'w-6 bg-gradient-to-r from-amber-500 to-yellow-400 shadow-sm'
                      : 'w-2 bg-slate-300 dark:bg-slate-600 hover:bg-amber-400/70'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => jumpByStep(1)}
            disabled={activeIndex >= items.length - 1}
            aria-label="Next feature card"
            className="w-9 h-9 rounded-full glassic-tab-track flex items-center justify-center text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-90 transition-all disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
            <Hand className="w-3.5 h-3.5 text-amber-500" />
            <span>Drag cards or scroll</span>
          </span>
        </div>
      )}
    </div>
  );
}
