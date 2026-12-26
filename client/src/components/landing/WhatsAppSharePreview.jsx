import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  Lock,
  Eye,
  Users,
  Crown,
  Pencil,
  ArrowRight,
  Cloud,
} from 'lucide-react';

const STAGES = [
  {
    id: 'share',
    num: '01',
    label: 'WhatsApp Invite',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'roles',
    num: '02',
    label: 'Role & Privacy',
    color: 'from-amber-500 to-orange-500',
  },
  {
    id: 'sync',
    num: '03',
    label: 'Instant Sync',
    color: 'from-sky-500 to-indigo-500',
  },
];

const ROLES = [
  {
    id: 'owner',
    label: 'Owner',
    desc: 'Full tree control & invites',
    icon: Crown,
    badgeClass:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white',
  },
  {
    id: 'editor',
    label: 'Editor',
    desc: 'Add relatives & upload photos',
    icon: Pencil,
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white',
  },
  {
    id: 'viewer',
    label: 'View-Only',
    desc: 'Read tree • Living dates hidden',
    icon: Eye,
    badgeClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    iconBg: 'bg-gradient-to-br from-sky-400 to-indigo-600 text-white',
  },
];

const CITIES = [
  { name: 'Uncle Ramesh', city: 'Hyderabad', initials: 'UR', tint: 'from-amber-400 to-orange-500' },
  { name: 'Aunt Anusha', city: 'California', initials: 'AA', tint: 'from-emerald-400 to-teal-500' },
  { name: 'Cousin Karthik', city: 'Bengaluru', initials: 'CK', tint: 'from-sky-400 to-indigo-500' },
];

export default function WhatsAppSharePreview() {
  const [activeStage, setActiveStage] = useState(0);
  const [activeRole, setActiveRole] = useState(0);
  const [copied, setCopied] = useState(false);
  const [paused, setPaused] = useState(false);

  // Auto-cycle main stage cleanly
  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => {
      setActiveStage((s) => (s + 1) % STAGES.length);
    }, 4200);
    return () => clearInterval(id);
  }, [paused]);

  // Auto-cycle role cards smoothly
  useEffect(() => {
    const id = setInterval(() => {
      setActiveRole((r) => (r + 1) % ROLES.length);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  const handleCopyCode = () => {
    navigator.clipboard.writeText('BHANU-8210');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stage = STAGES[activeStage];

  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#07090e] border-t border-amber-500/10 overflow-hidden transition-colors duration-500">
      {/* Minimal Moving Ambient Orbs Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.055]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '30px 30px',
          }}
        />
        <motion.div
          animate={{ x: [-40, 40, -40], y: [-20, 20, -20] }}
          transition={{ repeat: Infinity, duration: 14, ease: 'easeInOut' }}
          className="absolute top-1/3 left-1/4 w-[420px] h-[420px] rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-[130px]"
        />
        <motion.div
          animate={{ x: [40, -40, 40], y: [20, -20, 20] }}
          transition={{ repeat: Infinity, duration: 16, ease: 'easeInOut' }}
          className="absolute bottom-1/4 right-1/4 w-[380px] h-[380px] rounded-full bg-amber-500/10 dark:bg-amber-500/15 blur-[130px]"
        />
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        {/* Clean Section Title */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
            Share with Relatives in{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-600 dark:from-emerald-300 dark:via-teal-400 dark:to-amber-300">
              One WhatsApp Click
            </span>
          </h2>
        </div>

        {/* Simple Unified Interactive Glass Hub */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative rounded-[32px] p-5 sm:p-8 md:p-10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-2xl border border-slate-200/90 dark:border-white/10 shadow-[0_25px_70px_-15px_rgba(15,23,42,0.1)] dark:shadow-[0_30px_80px_-15px_rgba(0,0,0,0.8)] overflow-hidden"
        >
          {/* 1. Moving Pill Stage Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-10">
            {STAGES.map((s, idx) => {
              const isCurrent = idx === activeStage;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={`relative px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100/80 dark:bg-white/5'
                  }`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="whatsapp-hub-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className={`absolute inset-0 rounded-full bg-gradient-to-r ${s.color} shadow-lg`}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <span className="opacity-80 font-mono text-[11px]">{s.num}</span>
                    <span>{s.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2. Center Morphing Visual Stage */}
          <div className="min-h-[270px] sm:min-h-[290px] flex items-center justify-center">
            <AnimatePresence mode="wait">
              {/* STAGE 1: Moving Link Beam ➔ Relative Cities */}
              {stage.id === 'share' && (
                <motion.div
                  key="stage-share"
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -18, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                >
                  {/* Animated Floating Invite Card */}
                  <div className="md:col-span-5">
                    <motion.div
                      animate={{ y: [0, -7, 0] }}
                      transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
                      className="relative p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_20px_45px_-10px_rgba(16,185,129,0.45)] overflow-hidden"
                    >
                      <motion.div
                        animate={{ x: ['-120%', '220%'] }}
                        transition={{ repeat: Infinity, repeatDelay: 2.2, duration: 1.3 }}
                        className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12"
                      />
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                          WhatsApp Invite
                        </span>
                        <Send className="w-4 h-4 text-white" />
                      </div>
                      <p className="font-['Outfit','Space_Grotesk',sans-serif] text-xl font-extrabold mb-1">
                        Raju Heritage Tree
                      </p>
                      <p className="text-xs text-emerald-100 mb-4">
                        Tap link to join instantly — zero passwords
                      </p>
                      <div className="px-3.5 py-2 rounded-xl bg-black/20 border border-white/20 flex items-center justify-between text-xs font-mono">
                        <span>?join=BHANU-8210</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </motion.div>
                  </div>

                  {/* Animated Traveling Signal Dots */}
                  <div className="hidden md:flex md:col-span-2 items-center justify-center">
                    <div className="relative w-full h-1 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        animate={{ x: ['-100%', '200%'] }}
                        transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}
                        className="w-1/2 h-full rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-amber-400"
                      />
                    </div>
                  </div>

                  {/* Floating Relative Cards Popping In Across Cities */}
                  <div className="md:col-span-5 space-y-3">
                    {CITIES.map((person, i) => (
                      <motion.div
                        key={person.name}
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.14, duration: 0.35 }}
                        whileHover={{ x: 4 }}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl bg-gradient-to-br ${person.tint} text-white font-bold text-xs flex items-center justify-center shadow-sm`}
                          >
                            {person.initials}
                          </div>
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              {person.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {person.city}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Joined
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STAGE 2: Auto-Morphing Role & Privacy Switcher */}
              {stage.id === 'roles' && (
                <motion.div
                  key="stage-roles"
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -18, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="w-full max-w-3xl space-y-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {ROLES.map((role, idx) => {
                      const Icon = role.icon;
                      const isCurrent = idx === activeRole;
                      return (
                        <motion.button
                          key={role.id}
                          type="button"
                          onClick={() => setActiveRole(idx)}
                          animate={{
                            y: isCurrent ? -6 : 0,
                            scale: isCurrent ? 1.03 : 0.98,
                          }}
                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                          className={`relative p-5 rounded-3xl border text-left transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-white dark:bg-slate-800/90 border-amber-400/60 shadow-xl'
                              : 'bg-slate-100/70 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-2xl ${role.iconBg} flex items-center justify-center mb-3 shadow-md`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <p className="font-['Outfit','Space_Grotesk',sans-serif] font-extrabold text-base text-slate-900 dark:text-white">
                            {role.label}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {role.desc}
                          </p>
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Live Animated Privacy Shield Strip */}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="w-4 h-4" />
                      Living Members Protected Automatically
                    </span>
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/25 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Lock className="w-4 h-4" />
                      Zero Ads • Private Data Never Sold
                    </span>
                  </div>
                </motion.div>
              )}

              {/* STAGE 3: Floating Animated Live Tree Sync */}
              {stage.id === 'sync' && (
                <motion.div
                  key="stage-sync"
                  initial={{ opacity: 0, y: 18, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -18, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="w-full max-w-2xl flex flex-col items-center text-center space-y-6"
                >
                  <div className="relative flex items-center justify-center gap-4 sm:gap-8">
                    {/* Floating Left Node */}
                    <motion.div
                      animate={{ y: [0, -8, 0] }}
                      transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                      className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 shadow-md"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Phone</p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        Added Photo
                      </p>
                    </motion.div>

                    {/* Pulsing Center Cloud Orb */}
                    <div className="relative">
                      <motion.div
                        animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{ repeat: Infinity, duration: 2.2 }}
                        className="absolute inset-0 rounded-full bg-sky-400/30 blur-md"
                      />
                      <div className="relative w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-xl">
                        <Cloud className="w-7 h-7" />
                      </div>
                    </div>

                    {/* Floating Right Node */}
                    <motion.div
                      animate={{ y: [0, 8, 0] }}
                      transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                      className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 shadow-md"
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white">Laptop</p>
                      <p className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                        Synced Live
                      </p>
                    </motion.div>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 max-w-md">
                    Every layout arrangement, couple link, and photo updates across every relative&apos;s screen in real time.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Simple Bottom Bar: Copy Family Code + Clean Trust Chips */}
          <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-white/5">
                <Users className="w-3.5 h-3.5 text-emerald-500" />
                42 Relatives Live
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-white/5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Zero Ads • Safe Archive
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs font-mono font-bold text-slate-800 dark:text-amber-300">
                BHANU-8210
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleCopyCode}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Invite Code'}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
