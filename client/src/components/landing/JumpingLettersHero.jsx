import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, KeyRound, ArrowRight, Play, Trees, RotateCcw } from 'lucide-react';
import Prism from '../prism/Prism.jsx';
import { WebShotButton } from '../ui/web-shot-button';

const TITLE_LETTERS = [
  { char: 'F', startX: -260, startY: -180, rot: -45 },
  { char: 'A', startX: -180, startY: 220, rot: 30 },
  { char: 'M', startX: -100, startY: -240, rot: -60 },
  { char: 'I', startX: -40, startY: 190, rot: 45 },
  { char: 'L', startX: 40, startY: -210, rot: -30 },
  { char: 'Y', startX: 120, startY: 240, rot: 50 },
  { char: ' ', isSpace: true },
  { char: 'T', startX: 180, startY: -190, rot: -40 },
  { char: 'R', startX: 240, startY: 210, rot: 35 },
  { char: 'E', startX: 310, startY: -230, rot: -55 },
  { char: 'E', startX: 380, startY: 200, rot: 40 },
];

export default function JumpingLettersHero({ onOpenJoinModal, onReplayIntro, startAnimation = true }) {
  const navigate = useNavigate();
  const [animKey, setAnimKey] = useState(0);

  // If startAnimation triggers or toggles, reset animation key to trigger fresh spring physics
  useEffect(() => {
    if (startAnimation) {
      setAnimKey((prev) => prev + 1);
    }
  }, [startAnimation]);

  const handleReplayAssembly = () => {
    setAnimKey((prev) => prev + 1);
  };

  return (
    <section className="relative min-h-[92vh] flex flex-col items-center justify-center pt-24 pb-16 px-4 text-center overflow-hidden">
      {/* 3D Prism Revolving Solar Crystal Background */}
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0 opacity-45">
        <Prism
          colors={['#fbbf24', '#f59e0b', '#d97706', '#b45309']}
          animationType="rotate"
          timeScale={0.35}
          glow={0.85}
          scale={3.6}
          height={3.2}
          baseWidth={5.2}
          interactive={true}
          hoverStrength={1.6}
          noise={0.04}
          saturation={1.3}
          className="w-full h-full"
        />
      </div>

      {/* Radiant Solar Background Aura */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[750px] bg-gradient-to-b from-amber-500/20 via-yellow-600/10 to-transparent rounded-full blur-[120px] pointer-events-none z-[1]" />

      {/* Floating Heritage Chariot Emblem */}
      <motion.div
        key={`emblem-${animKey}`}
        initial={{ opacity: 0, scale: 0.7, y: -30 }}
        animate={
          startAnimation
            ? { opacity: 1, scale: 1, y: 0 }
            : { opacity: 0, scale: 0.7, y: -30 }
        }
        transition={{ duration: 0.9, ease: 'easeOut', delay: startAnimation ? 0.1 : 0 }}
        className="relative z-10 mb-6 group cursor-pointer"
        onClick={onReplayIntro}
        title="Click to re-watch the opening intro video"
      >
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 mx-auto rounded-full p-1 bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-600 shadow-[0_0_50px_rgba(245,158,11,0.4)] group-hover:shadow-[0_0_70px_rgba(245,158,11,0.7)] transition-shadow">
          <div className="w-full h-full rounded-full overflow-hidden border-2 border-amber-300/80 bg-[#0b0f19]">
            <img
              src="/assets/surya-chariot.jpg"
              alt="Ancestral Roots Emblem"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          </div>

          {/* Replay Video Hover Overlay Pill */}
          <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-amber-300 transition-opacity">
            <Play className="w-6 h-6 fill-amber-300" />
            <span className="text-[9px] font-bold mt-1">Replay Video</span>
          </div>

          <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 bg-white dark:bg-[#0b0f19] border border-amber-400/80 px-2.5 py-0.5 rounded-full flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shadow-md">
            <Sparkles className="w-2.5 h-2.5 text-amber-500 dark:text-amber-400" />
            <span>Ancestral Heritage</span>
          </div>
        </div>
      </motion.div>

      {/* Jumping & Skating Letter Assembly ("FAMILY TREE") */}
      <h1
        aria-label="F@milyTree — Interactive Collaborative Family Tree Platform"
        key={`letters-container-${animKey}`}
        className="relative z-10 flex items-center justify-center flex-wrap gap-1 sm:gap-2 my-2 select-none"
      >
        {TITLE_LETTERS.map((item, idx) => {
          if (item.isSpace) {
            return <div key={`space-${idx}`} className="w-3 sm:w-6" />;
          }

          return (
            <motion.span
              key={`letter-${animKey}-${idx}`}
              initial={{
                x: item.startX,
                y: item.startY,
                rotate: item.rot,
                scale: 0.1,
                opacity: 0,
              }}
              animate={
                startAnimation
                  ? {
                      x: 0,
                      y: 0,
                      rotate: 0,
                      scale: 1,
                      opacity: 1,
                    }
                  : {
                      x: item.startX,
                      y: item.startY,
                      rotate: item.rot,
                      scale: 0.1,
                      opacity: 0,
                    }
              }
              transition={{
                type: 'spring',
                stiffness: 140,
                damping: 9,
                mass: 0.8,
                delay: startAnimation ? 0.15 + idx * 0.08 : 0,
              }}
              whileHover={{
                y: -14,
                scale: 1.18,
                color: '#fef08a',
                transition: { duration: 0.2 },
              }}
              className="inline-block font-extrabold text-5xl sm:text-7xl md:text-8xl tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-600 via-amber-500 to-yellow-600 dark:from-amber-100 dark:via-amber-300 dark:to-yellow-500 drop-shadow-[0_4px_24px_rgba(245,158,11,0.25)] dark:drop-shadow-[0_4px_24px_rgba(245,158,11,0.4)] cursor-pointer"
            >
              {item.char}
            </motion.span>
          );
        })}
      </h1>

      {/* Clear Product Value Summary Pills */}
      <motion.div
        key={`subtitle-${animKey}`}
        initial={{ opacity: 0, y: 20 }}
        animate={
          startAnimation
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 20 }
        }
        transition={{ delay: startAnimation ? 1.1 : 0, duration: 0.8 }}
        className="relative z-10 max-w-2xl mt-5 space-y-4"
      >
        <p className="text-base sm:text-lg md:text-xl text-slate-700 dark:text-amber-100/90 font-medium font-serif tracking-wide leading-relaxed">
          Build interactive multi-generational family trees in minutes — fuse spouses into Couple Cards, trace <span className="text-amber-700 dark:text-amber-300 font-bold underline decoration-amber-500/50">English &amp; Telugu relationships</span>, and invite relatives safely with one WhatsApp code.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
          <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200">
            100% Free Forever
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
            Living Privacy Shield
          </span>
          <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300">
            WhatsApp 1-Tap Join
          </span>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        key={`actions-${animKey}`}
        initial={{ opacity: 0, y: 20 }}
        animate={
          startAnimation
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 20 }
        }
        transition={{ delay: startAnimation ? 1.3 : 0, duration: 0.8 }}
        className="relative z-10 mt-8 flex flex-col sm:flex-row items-center gap-4 justify-center"
      >
        <WebShotButton
          onClick={() => navigate('/tree')}
          color="#d97706"
          size="lg"
          reach={160}
          threads={6}
          className="shadow-[0_0_35px_rgba(245,158,11,0.4)]"
        >
          <Trees className="w-4 h-4 text-white" />
          <span className="font-bold text-white">Explore Your Tree</span>
          <ArrowRight className="w-4 h-4 text-white" />
        </WebShotButton>

        {onOpenJoinModal && (
          <button
            onClick={onOpenJoinModal}
            className="px-6 py-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800/90 text-amber-800 dark:text-amber-300 font-semibold text-sm border border-amber-500/40 hover:border-amber-500 backdrop-blur-md shadow-md transition-all hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Join with Family ID</span>
          </button>
        )}

        <button
          onClick={handleReplayAssembly}
          title="Re-play jumping letter animation"
          className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-200/60 dark:bg-white/5 hover:bg-slate-300/60 dark:hover:bg-white/10 text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border border-slate-300/80 dark:border-white/10 backdrop-blur-md text-xs font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span>Replay Letters</span>
        </button>
      </motion.div>
    </section>
  );
}
