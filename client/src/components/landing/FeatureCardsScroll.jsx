import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { KeyRound, ShieldAlert, GitCompare, Cake, Heart, Lock } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

const FEATURES = [
  {
    title: "Attached Couple Cards",
    desc: "Partners fuse into one unified Couple Card with an interactive union heart in the center, editable marriage details, and children aligned cleanly right beneath them.",
    highlight: "✦ Unified Couple Cards • Auto-Centered Tree",
    darkGradient: "linear-gradient(to bottom, rgba(29, 61, 99, 0.75), rgba(58, 45, 33, 0.65), rgba(31, 23, 17, 0.95))",
    topBlob: "bg-sky-400/30",
    bottomBlob: "bg-amber-500/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex flex-col items-center justify-center shadow-inner">
        {/* Unified Attached Couple Card */}
        <div className="inline-flex items-center rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 shadow-md overflow-hidden">
          <div className="px-3 py-2 flex items-center gap-1.5 border-r border-slate-100 dark:border-white/10">
            <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[10px]">👴</span>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight">Surya Raju</p>
              <p className="text-[8px] text-slate-500">b. 1945</p>
            </div>
          </div>
          <div className="w-6 h-6 -mx-3 z-10 rounded-full bg-amber-50 dark:bg-slate-800 border-2 border-amber-400 flex items-center justify-center shadow-sm">
            <Heart className="w-3 h-3 fill-amber-400 text-amber-500" />
          </div>
          <div className="px-3 py-2 pl-4 flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-pink-400 text-slate-950 flex items-center justify-center text-[10px]">👵</span>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-900 dark:text-white leading-tight">Ahalya Devi</p>
              <p className="text-[8px] text-slate-500">b. 1950</p>
            </div>
          </div>
        </div>
        {/* Centered Branch Connector */}
        <div className="w-0.5 h-4 sm:h-5 bg-gradient-to-b from-amber-400 to-yellow-500 my-0.5" />
        <div className="w-32 sm:w-40 h-0.5 bg-amber-400" />
        {/* Generation 2 Children */}
        <div className="flex items-center justify-between w-48 sm:w-56 pt-1.5">
          <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-white text-[10px] font-semibold flex items-center gap-1 shadow-sm">
            <span>👨 Father</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-white text-[10px] font-semibold flex items-center gap-1 shadow-sm">
            <span>👩 Aunt</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    title: "English & Telugu (Varasa) Finder",
    desc: "Pick any two relatives to uncover exact mutual relationships in English and Telugu (Mama, Atta, Bava, Maradalu, Peddananna, Pinni, Thodalludu) and highlight the path on your tree.",
    highlight: "✦ Deep Bilingual Lineage Calculator",
    darkGradient: "linear-gradient(to bottom, rgba(49, 34, 78, 0.78), rgba(62, 42, 24, 0.65), rgba(20, 18, 32, 0.95))",
    topBlob: "bg-indigo-400/30",
    bottomBlob: "bg-amber-400/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex flex-col items-center justify-center gap-2.5 shadow-inner">
        <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-700">
          <GitCompare className="w-3.5 h-3.5" />
          <span>Maya ↔ Vikram (3 steps • Highlighted)</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 w-full max-w-sm">
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800 text-center shadow-sm">
            <span className="text-[9px] font-bold uppercase text-indigo-500 block">English</span>
            <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">Maternal Uncle</p>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-700 text-center shadow-sm">
            <span className="text-[9px] font-bold uppercase text-amber-600 dark:text-amber-400 block">Telugu (Varasa)</span>
            <p className="text-xs sm:text-sm font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">Mama / Menamama</p>
          </div>
        </div>
        <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
          Conversely: Maya is Vikram&apos;s Niece (Menakodalu)
        </p>
      </div>
    ),
  },
  {
    title: "Family ID & 1-Tap Invite Links",
    desc: "Share a simple code like BHANU-8210 or a direct WhatsApp invite link (?join=CODE) with Owner, Editor, or View-Only role controls for relatives.",
    highlight: "✦ Instant Access • Role Permissions",
    darkGradient: "linear-gradient(to bottom, rgba(47, 31, 71, 0.75), rgba(58, 38, 28, 0.65), rgba(25, 18, 28, 0.95))",
    topBlob: "bg-purple-400/30",
    bottomBlob: "bg-yellow-500/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-4 sm:p-5 relative overflow-hidden flex flex-col items-center justify-center shadow-inner">
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 dark:bg-gradient-to-r dark:from-amber-500/20 dark:to-yellow-500/10 border border-amber-400/40 flex items-center gap-3 max-w-sm w-full shadow-md">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-500/20 dark:bg-amber-500/30 border border-amber-400 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
            <KeyRound className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600 dark:text-amber-300" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-300 tracking-wider">Family ID &amp; Link</span>
            <p className="font-mono text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-widest truncate">BHANU-8210</p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0">
            Owner / Editor
          </span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-3 font-medium flex items-center gap-1.5">
          <span>📲</span> Join via Family Code or 1-tap invite link
        </p>
      </div>
    ),
  },
  {
    title: "Birthdays & Family Milestones",
    desc: "Never forget a celebration or ancestral memorial. Automatically tracks upcoming birthdays, wedding anniversaries, and remembrance dates within the next 30 days.",
    highlight: "✦ Automated Family Calendar Drawer",
    darkGradient: "linear-gradient(to bottom, rgba(64, 42, 22, 0.78), rgba(45, 30, 52, 0.65), rgba(22, 18, 28, 0.95))",
    topBlob: "bg-amber-400/35",
    bottomBlob: "bg-rose-400/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex flex-col items-center justify-center gap-2 shadow-inner">
        <div className="w-full max-w-sm p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-700/60 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5 text-left">
            <span className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
              <Cake className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Aanya&apos;s Birthday</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">Turns 10 • Celebration</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">In 3 days</span>
        </div>
        <div className="w-full max-w-sm p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5 text-left">
            <span className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-500">
              <Heart className="w-4 h-4 fill-rose-400" />
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Vikram &amp; Meera</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">14th Wedding Anniversary</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold">In 9 days</span>
        </div>
      </div>
    ),
  },
  {
    title: "Photo Memories",
    desc: "Preserve vintage ancestor photos and family memories in clear high definition. Smart face-centering keeps every portrait framed beautifully.",
    highlight: "✦ High-Resolution Cloud Vault",
    darkGradient: "linear-gradient(to bottom, rgba(23, 66, 54, 0.75), rgba(54, 43, 27, 0.65), rgba(20, 29, 24, 0.95))",
    topBlob: "bg-emerald-400/30",
    bottomBlob: "bg-amber-400/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex items-center justify-center gap-3 sm:gap-4 shadow-inner">
        <div className="relative w-24 sm:w-28 h-32 sm:h-36 rounded-xl overflow-hidden border-2 border-amber-400/60 shadow-xl -rotate-6">
          <img src="/assets/surya-chariot.jpg" alt="Ancestor" className="w-full h-full object-cover" />
          <div className="absolute bottom-0 inset-x-0 bg-black/75 py-0.5 text-center text-[10px] text-amber-200 font-bold">
            Ancestor • 1948
          </div>
        </div>
        <div className="relative w-28 sm:w-32 h-36 sm:h-40 rounded-xl overflow-hidden border-2 border-white/80 shadow-2xl z-10 scale-105">
          <img src="/assets/surya-chariot.jpg" alt="Living Kin" className="w-full h-full object-cover" />
          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-emerald-500/90 text-white text-[9px] font-bold">
            Face Centered
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-black/75 py-0.5 text-center text-[10px] text-white font-bold">
            Living Kin • 2024
          </div>
        </div>
      </div>
    ),
  },
  {
    title: "Living Member Privacy & Archive",
    desc: "Protect living relatives' private dates and locations with one switch, enforce read-only View-Only access, and recover archived members safely anytime.",
    highlight: "✦ Instant Privacy Shield & Safe Trash",
    darkGradient: "linear-gradient(to bottom, rgba(24, 57, 74, 0.75), rgba(53, 37, 26, 0.65), rgba(16, 25, 32, 0.95))",
    topBlob: "bg-cyan-400/30",
    bottomBlob: "bg-orange-500/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex items-center justify-center gap-2 sm:gap-3 shadow-inner">
        {/* Ancestor Card - Open */}
        <div className="w-36 sm:w-44 p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-amber-500/30 text-left shadow-sm">
          <span className="text-[9px] font-bold text-amber-700 dark:text-amber-400 uppercase">Ancestor</span>
          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">Surya Raju</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">b. 1920 • Gotra: Kasyapa</p>
          <span className="inline-block mt-1 text-[9px] text-emerald-700 dark:text-emerald-400 font-semibold">✓ Public Heritage</span>
        </div>
        {/* Living Relative - Protected */}
        <div className="w-36 sm:w-44 p-2.5 sm:p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-400/50 text-left relative shadow-sm">
          <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">
            <ShieldAlert className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="truncate">Living Relative</span>
          </div>
          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">Ananya Raju</p>
          <p className="text-[10px] text-emerald-800 dark:text-emerald-300/80 font-mono">🔒 Details Hidden</p>
          <span className="inline-block mt-1 text-[9px] text-emerald-700 dark:text-emerald-300 font-semibold">🛡️ Protected</span>
        </div>
      </div>
    ),
  },
  {
    title: "Cloud-Synced Layout & Mobile UI",
    desc: "Drag cards to arrange your tree, click Fix Layout to lock positions in MongoDB across every laptop and phone, and browse effortlessly with mobile-first controls.",
    highlight: "✦ Fixed Layout Lock • Mobile & Desktop Sync",
    darkGradient: "linear-gradient(to bottom, rgba(62, 29, 44, 0.75), rgba(56, 38, 24, 0.65), rgba(24, 17, 24, 0.95))",
    topBlob: "bg-rose-400/30",
    bottomBlob: "bg-amber-400/30",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 sm:p-4 relative overflow-hidden flex flex-col items-center justify-center shadow-inner">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/20 text-center shadow-sm">
            <span className="text-base sm:text-lg">💻</span>
            <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">Desktop</p>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
              <Lock className="w-3 h-3" /> Fixed &amp; Synced
            </span>
            <div className="w-20 sm:w-24 h-0.5 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-500 my-1" />
            <span className="text-[9px] text-slate-500 dark:text-slate-400">Same Arrangement</span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/20 text-center shadow-sm">
            <span className="text-base sm:text-lg">📱</span>
            <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">Mobile Bar</p>
          </div>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-3 font-medium">
          ✨ Cloud-saved positions + Activity audit log
        </p>
      </div>
    ),
  },
  {
    title: "Printable Reunion Posters",
    desc: "Export your complete family tree into crystal-clear vector posters. Perfect for framing at home, displaying at family reunions, or giving as gifts.",
    highlight: "✦ Ultra-HD 3x Resolution Export",
    darkGradient: "linear-gradient(to bottom, rgba(58, 42, 20, 0.75), rgba(35, 41, 56, 0.65), rgba(14, 18, 26, 0.95))",
    topBlob: "bg-amber-400/35",
    bottomBlob: "bg-sky-500/25",
    illustration: (
      <div className="w-full h-44 sm:h-52 rounded-2xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 p-3 relative overflow-hidden flex items-center justify-center shadow-inner">
        <div className="w-44 sm:w-48 h-32 sm:h-36 rounded-xl bg-amber-100/95 p-2 sm:p-2.5 border-4 border-amber-600 shadow-2xl flex flex-col justify-between text-slate-900">
          <div className="text-center border-b border-amber-900/30 pb-0.5">
            <p className="font-serif font-black text-[10px] tracking-wider text-amber-950 uppercase">OUR FAMILY DYNASTY</p>
            <p className="text-[8px] text-amber-800">5 Generations • Complete Tree</p>
          </div>
          <div className="flex justify-center items-center gap-1.5 py-0.5">
            <span className="text-xs">🌳</span>
            <span className="text-[8px] font-mono text-slate-700">Detailed Family Chart</span>
          </div>
          <div className="bg-amber-600 text-white text-[8px] font-bold text-center py-0.5 rounded">
            3x Ultra-HD Print Ready
          </div>
        </div>
      </div>
    ),
  },
];

export default function FeatureCardsScroll() {
  const { isDark } = useTheme();
  const targetRef = useRef(null);
  const trackRef = useRef(null);
  const [maxScroll, setMaxScroll] = useState(() =>
    typeof window !== 'undefined' ? Math.max(1600, window.innerWidth * 2.2) : 2200
  );

  useEffect(() => {
    const updateScrollRange = () => {
      if (trackRef.current) {
        const trackW = trackRef.current.scrollWidth;
        const screenW = window.innerWidth;
        const rightPadding = screenW < 640 ? 32 : 120;
        const needed = Math.max(0, trackW - screenW + rightPadding);
        setMaxScroll(needed);
      }
    };

    updateScrollRange();
    const timer = setTimeout(updateScrollRange, 350);
    window.addEventListener('resize', updateScrollRange);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateScrollRange);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end end"],
  });

  // Pins in viewport and scrolls cards horizontally from right to left as you scroll down
  const x = useTransform(scrollYProgress, [0, 1], [0, -maxScroll]);

  // Dynamic Aurora color shifts matching the 8 card themes as you scroll
  const auroraColor1 = useTransform(
    scrollYProgress,
    [0, 0.14, 0.28, 0.43, 0.57, 0.71, 0.85, 1.0],
    isDark
      ? [
          'rgba(14, 165, 233, 0.35)', // Sapphire
          'rgba(99, 102, 241, 0.35)', // Indigo (Varasa)
          'rgba(168, 85, 247, 0.35)', // Amethyst
          'rgba(245, 158, 11, 0.35)', // Amber (Milestones)
          'rgba(16, 185, 129, 0.35)', // Emerald
          'rgba(6, 182, 212, 0.35)',  // Cyan
          'rgba(244, 63, 94, 0.35)',  // Rose
          'rgba(245, 158, 11, 0.40)', // Gold
        ]
      : [
          'rgba(56, 189, 248, 0.25)',
          'rgba(129, 140, 248, 0.25)',
          'rgba(192, 132, 252, 0.25)',
          'rgba(251, 191, 36, 0.25)',
          'rgba(52, 211, 153, 0.25)',
          'rgba(45, 212, 191, 0.25)',
          'rgba(251, 113, 133, 0.25)',
          'rgba(251, 191, 36, 0.28)',
        ]
  );

  const auroraColor2 = useTransform(
    scrollYProgress,
    [0, 0.14, 0.28, 0.43, 0.57, 0.71, 0.85, 1.0],
    isDark
      ? [
          'rgba(245, 158, 11, 0.25)',
          'rgba(251, 191, 36, 0.25)',
          'rgba(234, 179, 8, 0.25)',
          'rgba(244, 63, 94, 0.25)',
          'rgba(245, 158, 11, 0.25)',
          'rgba(249, 115, 22, 0.25)',
          'rgba(245, 158, 11, 0.25)',
          'rgba(251, 191, 36, 0.30)',
        ]
      : [
          'rgba(254, 240, 138, 0.35)',
          'rgba(253, 230, 138, 0.35)',
          'rgba(253, 230, 138, 0.35)',
          'rgba(254, 205, 211, 0.35)',
          'rgba(254, 243, 199, 0.35)',
          'rgba(254, 215, 170, 0.35)',
          'rgba(254, 240, 138, 0.35)',
          'rgba(253, 230, 138, 0.40)',
        ]
  );

  return (
    <section ref={targetRef} className="relative h-[480vh] bg-slate-50 dark:bg-[#07090e] transition-colors duration-300">
      {/* Sticky Viewport Stage: Locks in place when you reach here, then unpins after all features */}
      <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden">
        {/* Subtle Textured Micro-Pattern Grid in Background */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.035] dark:opacity-[0.05]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        {/* Dynamic Fluid Aurora Glowing Blobs (Smoothly shifts colors with horizontal card scroll) */}
        <motion.div
          style={{ background: auroraColor1 }}
          animate={{
            x: [-30, 30, -30],
            y: [-20, 20, -20],
            scale: [1, 1.1, 1],
          }}
          transition={{
            repeat: Infinity,
            duration: 14,
            ease: "easeInOut",
          }}
          className="absolute top-1/4 left-1/6 w-[550px] sm:w-[750px] h-[380px] sm:h-[480px] rounded-full blur-[140px] pointer-events-none"
        />

        <motion.div
          style={{ background: auroraColor2 }}
          animate={{
            x: [30, -30, 30],
            y: [20, -20, 20],
            scale: [1.05, 0.95, 1.05],
          }}
          transition={{
            repeat: Infinity,
            duration: 16,
            ease: "easeInOut",
          }}
          className="absolute bottom-1/4 right-1/6 w-[500px] sm:w-[700px] h-[350px] sm:h-[450px] rounded-full blur-[150px] pointer-events-none"
        />

        {/* Central Ambient Halo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[450px] bg-amber-500/10 dark:bg-amber-500/15 blur-[160px] pointer-events-none" />

        {/* Section Header with Golden Progress Indicator */}
        <div className="max-w-7xl mx-auto px-4 mb-5 sm:mb-8 text-center shrink-0 relative z-10">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Everything You Need,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              Built for Every Family
            </span>
          </h2>
          
          <div className="flex items-center justify-center gap-2.5 mt-2.5 sm:mt-3">
            <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Scroll down to explore features
            </span>
            <div className="w-24 sm:w-36 h-1 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden relative inline-block align-middle">
              <motion.div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 dark:from-amber-400 dark:to-yellow-300 rounded-full"
                style={{ scaleX: scrollYProgress, transformOrigin: "0%" }}
              />
            </div>
            <span className="text-xs text-amber-600 dark:text-amber-300/80 font-bold">→</span>
          </div>
        </div>

        {/* Horizontal Moving Stream */}
        <div className="relative w-full overflow-hidden py-2 shrink-0">
          <motion.div
            ref={trackRef}
            style={{ x }}
            className="flex gap-6 sm:gap-8 w-max px-6 sm:px-16 items-center"
          >
            {FEATURES.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: isDark
                    ? item.darkGradient
                    : 'linear-gradient(to bottom, rgba(255, 255, 255, 0.98), rgba(254, 250, 244, 0.95), rgba(255, 255, 255, 0.98))',
                }}
                className="w-[85vw] max-w-[540px] sm:max-w-[620px] md:max-w-[680px] p-5 sm:p-7 md:p-8 rounded-[28px] sm:rounded-[36px] bg-white dark:bg-[#121624] border border-slate-200/90 dark:border-white/10 hover:border-amber-400/50 dark:hover:border-white/20 shadow-[0_15px_45px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-2xl flex flex-col items-center justify-between text-center relative overflow-hidden shrink-0 group transition-all duration-300"
              >
                {/* Ambient Blurred Light Clouds */}
                <div className={`absolute -top-24 left-1/4 w-72 sm:w-80 h-72 sm:h-80 ${item.topBlob} rounded-full blur-[100px] pointer-events-none group-hover:scale-110 transition-transform duration-700`} />
                <div className={`absolute -bottom-24 right-1/4 w-72 sm:w-80 h-72 sm:h-80 ${item.bottomBlob} rounded-full blur-[100px] pointer-events-none group-hover:scale-110 transition-transform duration-700`} />

                {/* Feature Illustration Image / Mockup at Top */}
                <div className="w-full relative z-10 mb-4 sm:mb-5">
                  {item.illustration}
                </div>

                {/* Card Content & Simple Plain-English Explanation (NO BUTTONS) */}
                <div className="relative z-10 flex flex-col items-center justify-center max-w-lg mx-auto">
                  <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2 drop-shadow-sm font-['Plus_Jakarta_Sans',sans-serif]">
                    {item.title}
                  </h3>

                  <p className="text-xs sm:text-sm md:text-base text-slate-600 dark:text-slate-200/90 leading-relaxed font-normal mb-3 max-w-md">
                    {item.desc}
                  </p>

                  <span className="text-[11px] sm:text-xs font-semibold text-amber-800 dark:text-amber-300/90 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30">
                    {item.highlight}
                  </span>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
