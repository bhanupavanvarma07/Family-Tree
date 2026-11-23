import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowDown, ChevronDown } from 'lucide-react';

export default function ScrollExpandMedia({
  mediaType = 'video',
  mediaSrc,
  posterSrc,
  bgImageSrc,
  title = 'FAMILY TREE',
  date = 'Interactive Genealogy Platform • Connect Every Generation',
  scrollToExpand = 'Scroll down to expand your family tree ▾',
  textBlend = false,
  onExpandedChange,
  children,
}) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showContent, setShowContent] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [touchStart, setTouchStart] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  // Notify parent of expansion state
  useEffect(() => {
    if (onExpandedChange) {
      onExpandedChange(isExpanded);
    }
  }, [isExpanded, onExpandedChange]);

  // Mobile detection
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  // Wheel and touch scroll handling
  useEffect(() => {
    const handleWheel = (e) => {
      // If fully expanded and user scrolls UP while at the very top of the page, collapse back
      if (isExpanded && e.deltaY < 0 && window.scrollY <= 5) {
        setIsExpanded(false);
        e.preventDefault();
      } else if (!isExpanded) {
        // Intercept scroll to smoothly drive progress 0 -> 1
        e.preventDefault();
        const delta = e.deltaY * 0.0014;
        const nextProgress = Math.min(Math.max(scrollProgress + delta, 0), 1);
        setScrollProgress(nextProgress);

        if (nextProgress >= 1) {
          setIsExpanded(true);
          setShowContent(true);
        } else if (nextProgress < 0.75) {
          setShowContent(false);
        }
      }
    };

    const handleTouchStart = (e) => {
      setTouchStart(e.touches[0].clientY);
    };

    const handleTouchMove = (e) => {
      if (!touchStart) return;
      const currentY = e.touches[0].clientY;
      const diff = touchStart - currentY;

      if (isExpanded && diff < -25 && window.scrollY <= 5) {
        setIsExpanded(false);
        e.preventDefault();
      } else if (!isExpanded) {
        e.preventDefault();
        const factor = diff < 0 ? 0.007 : 0.005;
        const delta = diff * factor;
        const nextProgress = Math.min(Math.max(scrollProgress + delta, 0), 1);
        setScrollProgress(nextProgress);

        if (nextProgress >= 1) {
          setIsExpanded(true);
          setShowContent(true);
        } else if (nextProgress < 0.75) {
          setShowContent(false);
        }
        setTouchStart(currentY);
      }
    };

    const handleTouchEnd = () => {
      setTouchStart(0);
    };

    const handleScroll = () => {
      if (!isExpanded) {
        window.scrollTo(0, 0);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [scrollProgress, isExpanded, touchStart]);

  // Instant expand helper
  const handleInstantExpand = () => {
    setScrollProgress(1);
    setIsExpanded(true);
    setShowContent(true);
  };

  const handleSkipToContent = (e) => {
    if (e) e.stopPropagation();
    setScrollProgress(1);
    setIsExpanded(true);
    setShowContent(true);
    setTimeout(() => {
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        heroEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
      }
    }, 200);
  };

  // Dimensions computation — expands smoothly from preview card to 100% COMPLETE SCREEN (100vw x 100dvh)
  const baseWidth = isMobile ? 320 : 540;
  const baseHeight = isMobile ? 420 : 640;

  // Exact complete screen values when fully expanded
  const currentWidth =
    scrollProgress >= 0.98
      ? '100vw'
      : `calc(${baseWidth}px + (100vw - ${baseWidth}px) * ${scrollProgress})`;

  const currentHeight =
    scrollProgress >= 0.98
      ? '100dvh'
      : `calc(${baseHeight}px + (100dvh - ${baseHeight}px) * ${scrollProgress})`;

  // Border radius: from 28px down to 0px at complete screen
  const borderRadius = scrollProgress >= 0.98 ? 0 : Math.round(28 * (1 - scrollProgress));

  // Border width: from 2px down to 0px
  const borderWidth = scrollProgress >= 0.98 ? 0 : Math.max(0, 2 * (1 - scrollProgress));

  const textTranslateX = scrollProgress * (isMobile ? 180 : 150);

  const firstTitleWord = title ? title.split(' ')[0] : '';
  const remainingTitleWords = title ? title.split(' ').slice(1).join(' ') : '';

  return (
    <div
      ref={containerRef}
      className="transition-colors duration-700 ease-in-out overflow-x-clip min-h-screen bg-slate-50 dark:bg-[#07090e] text-slate-900 dark:text-slate-100"
    >
      <section className="relative flex flex-col items-center justify-start min-h-[100dvh]">
        <div className="relative w-full flex flex-col items-center min-h-[100dvh]">
          {/* Ambient Cosmic Solar Backdrop */}
          <motion.div
            className="absolute inset-0 z-0 h-full pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 - scrollProgress }}
            transition={{ duration: 0.2 }}
          >
            {bgImageSrc ? (
              <img
                src={bgImageSrc}
                alt="Background"
                className="w-screen h-screen object-cover object-center filter blur-lg scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-b from-amber-100/40 via-slate-50 to-amber-50/50 dark:from-[#07090e] dark:via-[#0e1424] dark:to-[#07090e]" />
            )}
            <div className="absolute inset-0 bg-slate-50/70 dark:bg-[#07090e]/80 backdrop-blur-xl" />

            {/* Rotating Solar Flare Ring */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] rounded-full opacity-30 animate-[spin_40s_linear_infinite]"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(245, 158, 11, 0.4) 40deg, transparent 80deg, rgba(254, 240, 138, 0.4) 140deg, transparent 200deg, rgba(245, 158, 11, 0.4) 280deg, transparent 360deg)',
                filter: 'blur(50px)',
              }}
            />
          </motion.div>

          {/* Expansion Stage (zero outer padding so it can touch 100vw and 100dvh edge to edge) */}
          <div className="w-full flex flex-col items-center justify-start relative z-10 p-0 m-0">
            <div className="flex flex-col items-center justify-center w-full h-[100dvh] relative overflow-hidden">
              {/* Expanding Media Box — Scales all the way to 100% COMPLETE SCREEN */}
              <div
                className="absolute z-0 top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 transition-none overflow-hidden cursor-pointer"
                style={{
                  width: currentWidth,
                  height: currentHeight,
                  maxWidth: '100vw',
                  maxHeight: '100dvh',
                  borderRadius: `${borderRadius}px`,
                  border:
                    borderWidth > 0
                      ? `${borderWidth}px solid rgba(245, 158, 11, ${0.4 * (1 - scrollProgress)})`
                      : 'none',
                  boxShadow:
                    scrollProgress < 0.95
                      ? `0px 0px ${Math.round(80 * (1 - scrollProgress))}px rgba(245, 158, 11, ${
                          0.45 * (1 - scrollProgress)
                        })`
                      : 'none',
                }}
                onClick={() => {
                  if (!isExpanded) handleInstantExpand();
                }}
              >
                {mediaType === 'video' ? (
                  <div className="relative w-full h-full bg-black">
                    <video
                      ref={videoRef}
                      src={mediaSrc}
                      poster={posterSrc}
                      autoPlay
                      muted={isMuted}
                      loop
                      playsInline
                      preload="auto"
                      className="w-full h-full object-cover"
                      controls={false}
                    />

                    {/* Subtle ambient shading that clears as you reach complete screen */}
                    <motion.div
                      className="absolute inset-0 bg-black/30 pointer-events-none"
                      initial={{ opacity: 0.5 }}
                      animate={{ opacity: Math.max(0, 0.45 * (1 - scrollProgress)) }}
                      transition={{ duration: 0.2 }}
                    />
                  </div>
                ) : (
                  <div className="relative w-full h-full bg-black">
                    <img
                      src={mediaSrc}
                      alt={title || 'Media content'}
                      className="w-full h-full object-cover"
                    />
                    <motion.div
                      className="absolute inset-0 bg-black/40 pointer-events-none"
                      initial={{ opacity: 0.6 }}
                      animate={{ opacity: Math.max(0, 0.5 * (1 - scrollProgress)) }}
                      transition={{ duration: 0.2 }}
                    />
                  </div>
                )}

                {/* Subtitle / Scroll Prompt (slides left & right as it expands) */}
                <div className="absolute bottom-6 left-0 right-0 flex flex-col items-center text-center z-10 transition-none pointer-events-none px-4">
                  {date && (
                    <p
                      className="text-xs sm:text-sm font-semibold tracking-wider text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] uppercase"
                      style={{ transform: `translateX(-${textTranslateX * 0.8}vw)` }}
                    >
                      {date}
                    </p>
                  )}
                  {scrollToExpand && (
                    <p
                      className="text-[11px] sm:text-xs text-amber-100/90 font-medium tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] mt-1 flex items-center gap-1.5"
                      style={{ transform: `translateX(${textTranslateX * 0.8}vw)` }}
                    >
                      <ArrowDown className="w-3 h-3 text-amber-400 animate-bounce" />
                      <span>{scrollToExpand}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Parting / Splitting Title: Disperses horizontally as video expands */}
              <div
                className={`flex items-center justify-center text-center gap-2 sm:gap-4 w-full relative z-10 transition-none flex-col pointer-events-none select-none ${
                  textBlend ? 'mix-blend-difference' : 'mix-blend-normal'
                }`}
              >
                <motion.h2
                  className="text-4xl sm:text-6xl md:text-7xl lg:text-9xl font-serif font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-yellow-500 drop-shadow-[0_6px_35px_rgba(245,158,11,0.6)] transition-none"
                  style={{ transform: `translateX(-${textTranslateX}vw)` }}
                >
                  {firstTitleWord}
                </motion.h2>

                <motion.h2
                  className="text-4xl sm:text-6xl md:text-7xl lg:text-9xl font-serif font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-amber-600 drop-shadow-[0_6px_35px_rgba(245,158,11,0.6)] transition-none"
                  style={{ transform: `translateX(${textTranslateX}vw)` }}
                >
                  {remainingTitleWords}
                </motion.h2>
              </div>

              {/* Quick Skip Button if user wants to expand immediately */}
              {!isExpanded && (
                <button
                  onClick={handleSkipToContent}
                  className="absolute bottom-8 z-30 px-6 py-2.5 rounded-full bg-amber-500/20 dark:bg-amber-500/30 hover:bg-amber-500/30 dark:hover:bg-amber-500/50 text-amber-900 dark:text-amber-200 hover:text-amber-950 dark:hover:text-white text-xs font-bold border border-amber-400/50 backdrop-blur-md transition-all hover:scale-105 cursor-pointer shadow-lg"
                >
                  <span>Skip to Family Tree ➔</span>
                </button>
              )}
            </div>
          </div>

          {/* Unlocked Page Content (Visible when expansion completes, edge-to-edge full width) */}
          <motion.div
            className="flex flex-col w-full relative z-20"
            initial={{ opacity: 0 }}
            animate={{ opacity: showContent ? 1 : 0 }}
            transition={{ duration: 0.6 }}
          >
            {children}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
