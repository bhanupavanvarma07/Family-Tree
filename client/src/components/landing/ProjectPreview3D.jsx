import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowUpRight,
  Check,
  Copy,
  Plus,
  Heart,
  Sparkles,
  MousePointer2,
  Users,
  ShieldCheck,
} from 'lucide-react';

const STEPS = [
  {
    step: 1,
    title: 'Add Ancestor',
    desc: 'Click + to add your family root elder',
  },
  {
    step: 2,
    title: 'Enter Details',
    desc: 'Add name, birth year, and photo',
  },
  {
    step: 3,
    title: 'Couple Card',
    desc: 'Partners fuse into one attached card (or link an existing member)',
  },
  {
    step: 4,
    title: 'Center Children',
    desc: 'Auto-layout aligns children right below the couple',
  },
  {
    step: 5,
    title: 'Invite & Relate',
    desc: 'Share ?join links with roles & view Telugu/English relations',
  },
];

export default function ProjectPreview3D() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  // Spotlight mouse tracking state for blueprint canvas effect
  const [mousePos, setMousePos] = useState({ x: 600, y: 350, active: false });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
  };

  // Auto-advance steps when playing
  useEffect(() => {
    if (!isPlaying) return;

    timerRef.current = setInterval(() => {
      setCurrentStep((prev) => (prev + 1) % STEPS.length);
    }, 4200);

    return () => clearInterval(timerRef.current);
  }, [isPlaying]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = (e) => {
    e.stopPropagation();
    setCurrentStep(0);
    setIsPlaying(true);
  };

  const handleCopyCode = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText('BHANU-8210');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative py-20 sm:py-28 px-3 sm:px-6 bg-slate-50 dark:bg-[#07090e] transition-colors duration-300 overflow-hidden"
    >
      {/* Base Blueprint Dot Grid */}
      <div
        className="absolute inset-0 opacity-[0.05] dark:opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
          backgroundSize: '28px 28px',
        }}
      />

      {/* Interactive Cursor Spotlight Dot Grid (illuminates blueprint dots under cursor) */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          opacity: mousePos.active ? 1 : 0.45,
          backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1.25px, transparent 0)`,
          backgroundSize: '28px 28px',
          maskImage: `radial-gradient(480px circle at ${mousePos.x}px ${mousePos.y}px, black 30%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(480px circle at ${mousePos.x}px ${mousePos.y}px, black 30%, transparent 100%)`,
        }}
      />

      {/* Ambient Spotlight Radial Glow Following Pointer */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(650px circle at ${mousePos.x}px ${mousePos.y}px, rgba(245, 158, 11, ${mousePos.active ? '0.07' : '0.03'}), transparent 75%)`,
        }}
      />

      {/* Soft Center Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[450px] bg-amber-500/10 blur-[150px] pointer-events-none" />

      {/* Clean Section Heading */}
      <div className="max-w-6xl mx-auto text-center mb-8 sm:mb-12">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
          How to Create Your Family Tree in{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 dark:from-amber-300 dark:via-yellow-400 dark:to-amber-500">
            5 Simple Steps
          </span>
        </h2>
      </div>

      {/* Demo Video Container / Interactive Walkthrough Player */}
      <div className="max-w-5xl mx-auto rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-white/10 hover:border-amber-500/40 dark:hover:border-amber-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.08)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden backdrop-blur-2xl relative transition-all duration-300">
        {/* Browser Top Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-100 dark:bg-[#0d1220] border-b border-slate-200/90 dark:border-white/10 flex items-center justify-between gap-4 text-xs relative z-20">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500/80 inline-block" />
            </div>
            <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px] sm:text-xs ml-1 sm:ml-2 flex items-center gap-1.5">
              <span>🌳</span> F@milyTree • Interactive Demo Walkthrough
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              title="Click to copy Family ID"
              className="hidden sm:flex px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-bold items-center gap-1 cursor-pointer hover:bg-amber-500/20 transition-colors"
            >
              <span>ID: BHANU-8210</span>
              {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
            </button>

            <Link
              to="/tree"
              className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-all hover:scale-105 flex items-center gap-1 shadow-sm"
            >
              <span>Try Live Canvas</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Live Canvas Stage */}
        <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-slate-100/90 dark:bg-[#090d16] flex flex-col items-center justify-center overflow-hidden select-none p-4 sm:p-8">
          {/* Subtle Grid dots */}
          <div
            className="absolute inset-0 opacity-[0.05] pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1px, transparent 0)`,
              backgroundSize: '24px 24px',
            }}
          />

          {/* Floating Action Banner showing current step explanation */}
          <div className="absolute top-3 sm:top-5 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-30">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="px-4 py-2 rounded-2xl bg-white/95 dark:bg-black/70 border border-slate-200 dark:border-amber-500/40 backdrop-blur-md shadow-md dark:shadow-lg flex items-center gap-2.5 max-w-md mx-auto text-center"
            >
              <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center shrink-0">
                {currentStep + 1}
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                <span className="text-amber-700 dark:text-amber-300 font-bold">{STEPS[currentStep].title}:</span>{' '}
                <span className="text-slate-700 dark:text-slate-200">{STEPS[currentStep].desc}</span>
              </p>
            </motion.div>
          </div>

          {/* STEP 1: Empty Canvas with "+ Add First Ancestor" button */}
          {currentStep === 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center text-center z-10"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-amber-500/10 border-2 border-dashed border-amber-400/50 flex items-center justify-center text-3xl mb-4 animate-pulse">
                🌳
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2">
                Your Canvas is Ready
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xs mb-5">
                Every family tree starts with a root elder or forefather.
              </p>

              {/* Add Ancestor Button */}
              <div className="relative">
                <div className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-[0_0_30px_rgba(245,158,11,0.5)]">
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Add First Ancestor</span>
                </div>

                {/* Simulated Cursor clicking the button */}
                <motion.div
                  initial={{ x: 80, y: 80, opacity: 0 }}
                  animate={{ x: 20, y: 15, opacity: 1 }}
                  transition={{ duration: 1.2, ease: "easeOut", delay: 0.6 }}
                  className="absolute pointer-events-none z-30"
                >
                  <MousePointer2 className="w-7 h-7 text-white fill-amber-400 drop-shadow-lg" />
                  <motion.div
                    initial={{ scale: 0, opacity: 1 }}
                    animate={{ scale: 2.5, opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.2, delay: 1.8 }}
                    className="absolute -top-1 -left-1 w-6 h-6 rounded-full border-2 border-amber-300"
                  />
                </motion.div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Ancestor Modal Form / Root Node Created */}
          {currentStep === 1 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="z-10 flex flex-col items-center"
            >
              {/* Form Dialog Box Animation */}
              <div className="w-[300px] sm:w-[360px] p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-amber-500/40 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10 mb-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" /> Add Root Ancestor
                  </span>
                  <span className="text-[10px] text-amber-700 dark:text-amber-300 font-mono font-bold bg-amber-500/10 px-2 py-0.5 rounded">
                    Gen 1
                  </span>
                </div>

                <div className="space-y-2.5 text-left text-xs">
                  <div>
                    <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Full Name</label>
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white font-medium flex items-center justify-between">
                      <span>Surya Raju</span>
                      <span className="text-amber-500 dark:text-amber-400 text-[10px] animate-pulse">|</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Birth Year</label>
                      <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white font-medium">
                        1945
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Gotra / Village</label>
                      <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300">
                        Kasyapa
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold text-xs text-center shadow-md">
                      ✓ Save to Family Tree
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Attached Couple Card (Surya Raju ♥ Ahalya Devi) */}
          {currentStep === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="z-10 flex flex-col items-center"
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="inline-flex items-center rounded-2xl bg-white/95 border border-indigo-200 text-slate-900 shadow-2xl overflow-hidden max-w-full"
              >
                {/* Husband Half */}
                <div className="w-40 sm:w-48 p-3 sm:p-3.5 text-left border-r border-slate-100">
                  <div className="h-1.5 w-full rounded-t-xl bg-gradient-to-r from-blue-400 to-indigo-500 mb-2 -mt-3.5 -mx-3.5" />
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                      👴
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-950 truncate">Surya Raju</h4>
                      <p className="text-[10px] text-slate-500">b. 1945 • Husband</p>
                    </div>
                  </div>
                </div>

                {/* Union Heart Badge */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, delay: 0.25 }}
                  className="w-8 h-8 -mx-4 z-20 rounded-full bg-amber-50 border-2 border-amber-400 text-amber-600 flex items-center justify-center shadow-lg shrink-0"
                >
                  <Heart className="w-4 h-4 fill-amber-300 text-amber-500 animate-pulse" />
                </motion.div>

                {/* Wife Half */}
                <div className="w-40 sm:w-48 p-3 sm:p-3.5 pl-5 text-left">
                  <div className="h-1.5 w-full rounded-t-xl bg-gradient-to-r from-rose-400 to-pink-500 mb-2 -mt-3.5 -mx-3.5" />
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-pink-100 text-pink-700 font-bold text-xs flex items-center justify-center shrink-0">
                      👵
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-950 truncate">Ahalya Devi</h4>
                      <p className="text-[10px] text-slate-500">b. 1950 • Wife</p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Tooltip badge */}
              <div className="mt-6 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Combined Attached Couple Card • Editable Union &amp; Dates</span>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Full Multi-Generation Tree with Auto-Centered Children */}
          {currentStep === 3 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="z-10 flex flex-col items-center"
            >
              {/* Generation 1: Unified Couple Card */}
              <div className="inline-flex items-center rounded-2xl bg-white/95 border border-indigo-200 text-slate-900 shadow-lg scale-90 sm:scale-100">
                <div className="w-36 sm:w-44 p-2.5 sm:p-3 text-left border-r border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-base">👴</span>
                    <div>
                      <h4 className="font-bold text-xs text-slate-950">Surya Raju</h4>
                      <p className="text-[9px] text-slate-500">b. 1945</p>
                    </div>
                  </div>
                </div>

                <div className="w-6 h-6 -mx-3 z-10 rounded-full bg-amber-50 border border-amber-400 flex items-center justify-center shrink-0">
                  <Heart className="w-3 h-3 fill-amber-300 text-amber-500" />
                </div>

                <div className="w-36 sm:w-44 p-2.5 sm:p-3 pl-4 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-base">👵</span>
                    <div>
                      <h4 className="font-bold text-xs text-slate-950">Ahalya Devi</h4>
                      <p className="text-[9px] text-slate-500">b. 1950</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Golden Branch Connectors */}
              <div className="my-1 sm:my-2 flex flex-col items-center">
                <div className="w-0.5 h-4 sm:h-6 bg-amber-400" />
                <div className="w-56 sm:w-64 h-0.5 bg-amber-400" />
                <div className="flex justify-between w-56 sm:w-64">
                  <div className="w-0.5 h-3 sm:h-4 bg-amber-400" />
                  <div className="w-0.5 h-3 sm:h-4 bg-amber-400" />
                </div>
              </div>

              {/* Generation 2: Children */}
              <div className="flex items-center justify-center gap-4 sm:gap-8 scale-90 sm:scale-100">
                <motion.div
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="w-40 sm:w-48 p-2.5 sm:p-3 rounded-2xl bg-white/95 border border-slate-200 text-slate-900 shadow-lg text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">👨</span>
                    <div>
                      <h4 className="font-bold text-xs text-slate-950">Father (Ramesh)</h4>
                      <p className="text-[9px] text-slate-500">b. 1970 • Son</p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="w-40 sm:w-48 p-2.5 sm:p-3 rounded-2xl bg-white/95 border border-slate-200 text-slate-900 shadow-lg text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">👩</span>
                    <div>
                      <h4 className="font-bold text-xs text-slate-950">Aunt (Anusha)</h4>
                      <p className="text-[9px] text-slate-500">b. 1974 • Daughter</p>
                    </div>
                  </div>
                </motion.div>
              </div>

              <div className="mt-3 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold flex items-center gap-1">
                <span>✦ Centered Below Parents • Lock &amp; Cloud-Sync Positions</span>
              </div>
            </motion.div>
          )}

          {/* STEP 5: Share Family Code & Real-Time Collaboration */}
          {currentStep === 4 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="z-10 flex flex-col items-center max-w-md w-full px-4 text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-500 dark:text-amber-300 text-2xl mb-3 shadow-[0_0_30px_rgba(245,158,11,0.4)]">
                🔑
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Share with Relatives</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mb-4">
                Send your unique Family ID code so aunts, uncles, and cousins can join your tree in 1-click.
              </p>

              {/* Family ID Box */}
              <div className="w-full p-3.5 rounded-2xl bg-white/95 dark:bg-black/60 border border-amber-400/50 flex items-center justify-between gap-3 shadow-md mb-4">
                <div className="text-left">
                  <span className="text-[9px] uppercase font-bold text-amber-700 dark:text-amber-400 tracking-wider">Your Family Code</span>
                  <p className="font-mono text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-widest">BHANU-8210</p>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md hover:scale-105 transition-transform cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                </button>
              </div>

              {/* Notification of relative joining */}
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Ramesh joined via WhatsApp • Real-time database synced</span>
              </motion.div>
            </motion.div>
          )}

          {/* Bottom Player Controls (Step selector & Play/Pause bar) */}
          <div className="absolute bottom-2 sm:bottom-3 inset-x-3 sm:inset-x-6 z-30 flex flex-col gap-2">
            {/* Step Selector Pills */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {STEPS.map((s, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentStep(idx);
                  }}
                  className={`py-1.5 px-1 sm:px-2 rounded-xl text-left transition-all border cursor-pointer ${
                    currentStep === idx
                      ? 'bg-amber-500/20 border-amber-500 dark:border-amber-400 text-amber-950 dark:text-white shadow-md'
                      : 'bg-white/80 dark:bg-black/40 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] sm:text-[10px] font-bold truncate">
                      {s.step}. {s.title}
                    </span>
                    {currentStep === idx && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    )}
                  </div>
                  {/* Active Step Progress Fill */}
                  <div className="w-full h-0.5 rounded-full bg-slate-200 dark:bg-white/10 mt-1 overflow-hidden">
                    {currentStep === idx && isPlaying && (
                      <motion.div
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 4.2, ease: 'linear' }}
                        className="h-full bg-amber-500 dark:bg-amber-400"
                      />
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* Bottom Playback Bar */}
            <div className="flex items-center justify-between px-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <button
                  onClick={togglePlay}
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-center gap-1 text-[11px]"
                  title={isPlaying ? "Pause walkthrough" : "Play walkthrough"}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleRestart}
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-1 text-[11px]"
                  title="Restart walkthrough from Step 1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restart</span>
                </button>
              </div>

              <span className="text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-300/80 font-mono">
                Step {currentStep + 1} of 5
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
