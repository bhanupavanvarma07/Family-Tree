import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, Heart, RefreshCw, CheckCircle2, User, Users } from 'lucide-react';

export default function MiniTreeSandbox() {
  const navigate = useNavigate();
  const [father, setFather] = useState('Narasa Raju');
  const [mother, setMother] = useState('Ahalya Devi');
  const [child, setChild] = useState('Bhanu');
  const [relation, setRelation] = useState('Son');

  const handleOpenCanvas = () => {
    navigate('/tree');
  };

  const handleResetSample = () => {
    setFather('Narasa Raju');
    setMother('Ahalya Devi');
    setChild('Bhanu');
    setRelation('Son');
  };

  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#090d16] border-t border-amber-500/10 transition-colors duration-300 overflow-hidden">
      {/* Background ambient flares */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-amber-500/10 blur-[140px] pointer-events-none" />

      {/* Generational Tree Growth Rings SVG (Wood Grain Growth Rings) */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
        <motion.svg
          animate={{
            scale: [1, 1.03, 1],
            rotate: [0, 3, 0],
          }}
          transition={{
            repeat: Infinity,
            duration: 22,
            ease: "easeInOut",
          }}
          viewBox="0 0 1000 1000"
          className="w-[1200px] h-[1200px] sm:w-[1500px] sm:h-[1500px] opacity-[0.09] dark:opacity-[0.14] text-amber-600 dark:text-amber-400 select-none"
        >
          <circle cx="500" cy="500" r="90" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="500" cy="500" r="170" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="500" cy="500" r="260" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="10 8" />
          <circle cx="500" cy="500" r="360" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="500" cy="500" r="470" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="14 10" />
          <circle cx="500" cy="500" r="590" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="500" cy="500" r="720" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="18 12" />
        </motion.svg>
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Build Your First Branch in{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              5 Seconds
            </span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            Type your name and your parents' names below. Watch your family tree connect and arrange itself in real time.
          </p>
        </div>

        {/* Sandbox Playground Box */}
        <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.07)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.7)] backdrop-blur-2xl overflow-hidden p-6 sm:p-10 transition-colors duration-300">
          {/* Top Interactive Form Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-8">
            {/* Father Input */}
            <div className="bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 focus-within:border-amber-500 dark:focus-within:border-amber-400/80 rounded-2xl p-3.5 transition-colors">
              <label className="text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                <span>👴</span> Father's Name
              </label>
              <input
                type="text"
                value={father}
                onChange={(e) => setFather(e.target.value)}
                placeholder="e.g. Narasa Raju"
                className="w-full bg-transparent text-slate-900 dark:text-white font-semibold text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
              />
            </div>

            {/* Mother Input */}
            <div className="bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 focus-within:border-pink-500 dark:focus-within:border-pink-400/80 rounded-2xl p-3.5 transition-colors">
              <label className="text-[11px] font-bold text-pink-800 dark:text-pink-300 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                <span>👵</span> Mother's Name
              </label>
              <input
                type="text"
                value={mother}
                onChange={(e) => setMother(e.target.value)}
                placeholder="e.g. Ahalya Devi"
                className="w-full bg-transparent text-slate-900 dark:text-white font-semibold text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
              />
            </div>

            {/* Child Input */}
            <div className="bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 focus-within:border-emerald-500 dark:focus-within:border-emerald-400/80 rounded-2xl p-3.5 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>🧑</span> Your Name
                </label>
                <div className="flex items-center gap-1 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRelation('Son')}
                    className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                      relation === 'Son'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Son
                  </button>
                  <button
                    type="button"
                    onClick={() => setRelation('Daughter')}
                    className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                      relation === 'Daughter'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Daughter
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={child}
                onChange={(e) => setChild(e.target.value)}
                placeholder="e.g. Bhanu"
                className="w-full bg-transparent text-slate-900 dark:text-white font-semibold text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-600"
              />
            </div>
          </div>

          {/* Live Tree Preview Canvas */}
          <div className="relative w-full rounded-2xl bg-slate-100/90 dark:bg-[#07090e] border border-slate-200 dark:border-white/10 p-6 sm:p-12 flex flex-col items-center justify-center overflow-hidden min-h-[300px]">
            {/* Dot grid */}
            <div
              className="absolute inset-0 opacity-[0.04] pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle at 1px 1px, #f59e0b 1px, transparent 0)`,
                backgroundSize: '20px 20px',
              }}
            />

            {/* Concentric Tree Origin Ripple Waves emanating from family union */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
              {[0, 1, 2].map((k) => (
                <motion.div
                  key={k}
                  animate={{
                    scale: [0.65, 2.1],
                    opacity: [0.45, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 4.8,
                    delay: k * 1.6,
                    ease: "easeOut",
                  }}
                  className="absolute w-44 h-44 rounded-full border border-amber-500/30 dark:border-amber-400/40 pointer-events-none"
                />
              ))}
            </div>

            {/* Parents Unified Attached Couple Card */}
            <motion.div
              layout
              className="inline-flex flex-col sm:flex-row items-center rounded-2xl bg-white/95 border border-indigo-200 text-slate-900 shadow-xl relative z-10 overflow-hidden max-w-full"
            >
              {/* Father Side */}
              <div className="w-48 sm:w-52 p-3 sm:p-3.5 text-left sm:border-r border-b sm:border-b-0 border-slate-100">
                <div className="h-1.5 w-full rounded-t-xl bg-gradient-to-r from-blue-400 to-indigo-500 mb-2 -mt-3.5 -mx-3.5" />
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 font-bold text-sm flex items-center justify-center border border-blue-200 shrink-0">
                    👴
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {father || 'Father'}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium">Father • Nanna</p>
                  </div>
                </div>
              </div>

              {/* Marriage Heart Connector */}
              <div className="w-8 h-8 -my-4 sm:my-0 sm:-mx-4 z-20 rounded-full bg-amber-50 border-2 border-amber-400 text-amber-600 flex items-center justify-center shadow-md shrink-0">
                <Heart className="w-4 h-4 fill-amber-300 text-amber-500 animate-pulse" />
              </div>

              {/* Mother Side */}
              <div className="w-48 sm:w-52 p-3 sm:p-3.5 sm:pl-5 text-left">
                <div className="h-1.5 w-full rounded-t-xl bg-gradient-to-r from-rose-400 to-pink-500 mb-2 -mt-3.5 -mx-3.5" />
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-700 font-bold text-sm flex items-center justify-center border border-pink-200 shrink-0">
                    👵
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {mother || 'Mother'}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium">Mother • Amma</p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Golden Tree Branch Line */}
            <div className="my-2 sm:my-3 flex flex-col items-center relative z-10">
              <div className="w-0.5 h-6 bg-gradient-to-b from-amber-400 to-yellow-500" />
            </div>

            {/* Child Node */}
            <motion.div
              layout
              className="w-52 sm:w-60 p-3 sm:p-3.5 rounded-2xl bg-white/95 border-2 border-amber-400 text-slate-900 shadow-2xl text-left relative z-10"
            >
              <div className="h-1.5 w-full rounded-t-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 mb-2 -mt-3.5 -mx-3.5" />
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 font-bold text-base flex items-center justify-center border border-amber-300 shrink-0">
                  {relation === 'Daughter' ? '👩' : '🧑'}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                    {child || 'You'}
                  </h4>
                  <p className="text-[10px] text-amber-700 font-bold">
                    {relation === 'Daughter' ? 'Daughter • Koothuru' : 'Son • Koduku'}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Live English + Telugu Varasa Pill */}
            <div className="mt-4 relative z-10 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-800/95 border border-indigo-200 dark:border-indigo-700/70 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-sm text-center">
              <span className="text-indigo-600 dark:text-indigo-300 font-bold">Varasa:</span>{' '}
              {father || 'Father'} (<strong>Nanna</strong>) &amp; {mother || 'Mother'} (<strong>Amma</strong>) →{' '}
              {child || 'You'} ({relation} • <strong>{relation === 'Daughter' ? 'Koothuru' : 'Koduku'}</strong>)
            </div>
          </div>

          {/* Action Footer */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              onClick={handleResetSample}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Sample Names</span>
            </button>

            <button
              onClick={handleOpenCanvas}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:scale-105 transition-all cursor-pointer"
            >
              <span>Open Full Tree Canvas ➔</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
