import React, { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CARD_ROTATIONS = [-8, 5, -6, 7, -4, 6];

export function AnimatedTestimonials({
  testimonials = [],
  autoplay = false,
  className = '',
}) {
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = testimonials.length;

  const handleNext = useCallback(() => {
    if (!count) return;
    setActive((prev) => (prev + 1) % count);
  }, [count]);

  const handlePrev = useCallback(() => {
    if (!count) return;
    setActive((prev) => (prev - 1 + count) % count);
  }, [count]);

  const isActive = (index) => index === active;

  useEffect(() => {
    if (!autoplay || count < 2 || isPaused) return undefined;
    const interval = setInterval(handleNext, 5500);
    return () => clearInterval(interval);
  }, [autoplay, count, isPaused, handleNext]);

  if (!count) return null;

  const activeItem = testimonials[active];

  return (
    <div
      className={`mx-auto max-w-sm px-4 py-8 font-sans antialiased md:max-w-4xl md:px-8 lg:px-12 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16 items-center">
        {/* Stacked 3D Perspective Portrait Cards */}
        <div>
          <div className="relative h-80 sm:h-96 w-full">
            <AnimatePresence>
              {testimonials.map((testimonial, index) => {
                const restRotate = CARD_ROTATIONS[index % CARD_ROTATIONS.length];
                const activeCard = isActive(index);
                return (
                  <motion.div
                    key={testimonial.name}
                    initial={{
                      opacity: 0,
                      scale: 0.9,
                      z: -100,
                      rotate: restRotate,
                    }}
                    animate={{
                      opacity: activeCard ? 1 : 0.72,
                      scale: activeCard ? 1 : 0.95,
                      z: activeCard ? 0 : -100,
                      rotate: activeCard ? 0 : restRotate,
                      zIndex: activeCard ? 40 : count + 2 - index,
                      y: activeCard ? [0, -70, 0] : 0,
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.9,
                      z: 100,
                      rotate: restRotate,
                    }}
                    transition={{
                      duration: 0.42,
                      ease: 'easeInOut',
                    }}
                    className="absolute inset-0 origin-bottom cursor-pointer"
                    onClick={handleNext}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/15 bg-slate-100 dark:bg-slate-900 shadow-[0_24px_55px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_55px_-12px_rgba(0,0,0,0.75)]">
                      <img
                        src={testimonial.src}
                        alt={testimonial.name}
                        width={500}
                        height={500}
                        draggable={false}
                        loading="lazy"
                        onError={(e) => {
                          if (testimonial.fallbackSrc && e.currentTarget.src !== testimonial.fallbackSrc) {
                            e.currentTarget.src = testimonial.fallbackSrc;
                          }
                        }}
                        className="h-full w-full object-cover object-center"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent pointer-events-none" />
                      {testimonial.badge && (
                        <span className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-amber-500/90 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-slate-950 shadow-md">
                          ★ {testimonial.badge}
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Animated Word-by-Word Quote & Navigation */}
        <div className="flex flex-col justify-between py-2 sm:py-4">
          <motion.div
            key={active}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
          >
            <h3 className="text-2xl sm:text-3xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold text-slate-900 dark:text-white tracking-tight">
              {activeItem.name}
            </h3>
            <p className="mt-1 text-sm font-semibold text-amber-700 dark:text-amber-300/90">
              {activeItem.designation}
            </p>
            <motion.p className="mt-6 sm:mt-7 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              “
              {activeItem.quote.split(' ').map((word, index) => (
                <motion.span
                  key={`${active}-${index}`}
                  initial={{ filter: 'blur(10px)', opacity: 0, y: 5 }}
                  animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    ease: 'easeInOut',
                    delay: 0.018 * index,
                  }}
                  className="inline-block"
                >
                  {word}&nbsp;
                </motion.span>
              ))}
              ”
            </motion.p>
          </motion.div>

          {/* Controls + Indicator Dots */}
          <div className="flex items-center justify-between gap-4 pt-8 sm:pt-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous family story"
                className="group/button flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-white/15 shadow-sm hover:border-amber-500/50 hover:bg-amber-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5 text-slate-700 dark:text-slate-200 transition-transform duration-300 group-hover/button:-translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next family story"
                className="group/button flex h-10 w-10 items-center justify-center rounded-full bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-white/15 shadow-sm hover:border-amber-500/50 hover:bg-amber-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <ArrowRight className="h-5 w-5 text-slate-700 dark:text-slate-200 transition-transform duration-300 group-hover/button:translate-x-0.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Family testimonials">
              {testimonials.map((t, idx) => (
                <button
                  key={t.name}
                  type="button"
                  role="tab"
                  aria-selected={idx === active}
                  aria-label={`View story from ${t.name}`}
                  onClick={() => setActive(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === active
                      ? 'w-6 bg-gradient-to-r from-amber-500 to-yellow-400'
                      : 'w-2 bg-slate-300 dark:bg-white/20 hover:bg-amber-400/70'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnimatedTestimonials;
