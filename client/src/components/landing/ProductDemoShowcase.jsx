import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  ArrowRight,
  Trees,
  GitCompare,
  MessageCircle,
  Smartphone,
  ShieldCheck,
  Heart,
  Lock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

const SCREENS = [
  {
    id: 'canvas',
    label: 'Tree Canvas',
    caption: 'Interactive Couple Cards & Cloud Layout Sync',
    badge: 'Attached Couple Cards',
    icon: Trees,
  },
  {
    id: 'varasa',
    label: 'Varasa Finder',
    caption: 'Instant Bilingual English + Telugu Relationship Path',
    badge: 'English & Telugu',
    icon: GitCompare,
  },
  {
    id: 'chat',
    label: 'Family Chat',
    caption: 'Real-Time Group Messaging, Polls, Voice Notes & Milestones',
    badge: 'Live Socket.io',
    icon: MessageCircle,
  },
  {
    id: 'video',
    label: 'Video Tour',
    caption: 'Heritage Showcase Reel & Full Workspace Preview',
    badge: 'HD Demo Reel',
    icon: Play,
  },
];

const OVERVIEW_STEPS = [
  {
    num: '01',
    title: 'Start in 10 Seconds',
    desc: 'Create a free account or start with Google. Your personal family tree is ready immediately — add yourself in 1 click.',
  },
  {
    num: '02',
    title: 'Fuse Couples & Kinship',
    desc: 'Attach spouses into unified Couple Cards, arrange branches and lock layouts in the cloud, and resolve Telugu + English Varasa.',
  },
  {
    num: '03',
    title: 'Share with Privacy Shield',
    desc: 'Invite relatives with a 1-tap WhatsApp Family ID. Living members’ dates, locations, and personal notes stay hidden from View-Only guests.',
  },
];

export default function ProductDemoShowcase() {
  const [activeTab, setActiveTab] = useState('canvas');
  const [isPlayingVideo, setIsPlayingVideo] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!autoAdvance || activeTab === 'video') return undefined;
    const timer = setInterval(() => {
      setActiveTab((prev) => {
        if (prev === 'canvas') return 'varasa';
        if (prev === 'varasa') return 'chat';
        return 'canvas';
      });
    }, 5200);
    return () => clearInterval(timer);
  }, [autoAdvance, activeTab]);

  const toggleVideoPlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlayingVideo(true);
    } else {
      videoRef.current.pause();
      setIsPlayingVideo(false);
    }
  };

  return (
    <section
      id="product-tour"
      className="relative py-20 sm:py-28 px-4 bg-white dark:bg-[#080b12] border-t border-slate-200/80 dark:border-white/10 overflow-hidden transition-colors duration-300"
    >
      <div className="absolute top-24 left-1/2 -translate-x-1/2 w-[820px] h-[360px] bg-indigo-500/8 dark:bg-indigo-500/12 blur-[140px] pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Product Walkthrough &amp; Screenshots
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
            See F@milyTree in{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-amber-500 dark:from-indigo-300 dark:via-violet-300 dark:to-amber-300">
              Live Action
            </span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            Built for elders and tech-savvy cousins alike — preview every workspace screen below or launch the live demo with zero signup.
          </p>
        </div>

        {/* Clear 3-Step Product Explanation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-10 sm:mb-12">
          {OVERVIEW_STEPS.map((step) => (
            <div
              key={step.num}
              className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200/90 dark:border-white/10 shadow-sm"
            >
              <span className="inline-block text-[11px] font-mono font-extrabold text-amber-600 dark:text-amber-400 mb-2">
                STEP {step.num}
              </span>
              <h3 className="font-['Outfit','Space_Grotesk',sans-serif] font-bold text-base sm:text-lg text-slate-900 dark:text-white mb-1.5">
                {step.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Browser Screenshot & Video Frame */}
        <div
          onMouseEnter={() => setAutoAdvance(false)}
          onMouseLeave={() => setAutoAdvance(true)}
          className="rounded-3xl bg-slate-950 border border-slate-200/80 dark:border-white/15 shadow-[0_28px_80px_-15px_rgba(15,23,42,0.3)] overflow-hidden"
        >
          {/* Browser Chrome + Screen Selector Tabs */}
          <div className="px-4 sm:px-6 py-3.5 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
              </div>
              <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                family-tree-mauve-beta.vercel.app/demo
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Workspace previews">
              {SCREENS.map((scr) => {
                const Icon = scr.icon;
                const active = activeTab === scr.id;
                return (
                  <button
                    key={scr.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setAutoAdvance(false);
                      setActiveTab(scr.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-sm'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{scr.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage Area */}
          <div className="relative min-h-[360px] sm:min-h-[430px] bg-gradient-to-br from-[#090d16] via-[#0d1424] to-[#090d16] p-4 sm:p-8 flex items-center justify-center">
            <AnimatePresence mode="wait">
              {activeTab === 'canvas' && (
                <motion.div
                  key="scr-canvas"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="w-full max-w-4xl space-y-6"
                >
                  {/* Mock App Top Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-white/10 text-[11px] text-slate-300">
                    <div className="flex items-center gap-2 font-bold text-white">
                      <span>🌳</span>
                      <span>Varma Dynasty Tree</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
                        ● Live DB
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 font-semibold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Living Privacy Active
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 font-mono">
                        ID: VARMA-2026
                      </span>
                    </div>
                  </div>

                  {/* Attached Couple Card + Centered Children Diagram */}
                  <div className="flex flex-col items-center">
                    <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-indigo-400/40 shadow-2xl overflow-hidden">
                      <div className="h-1.5 flex">
                        <div className="w-1/2 bg-gradient-to-r from-blue-400 to-indigo-500" />
                        <div className="w-1/2 bg-gradient-to-r from-rose-400 to-pink-500" />
                      </div>
                      <div className="grid grid-cols-2 relative divide-x divide-white/10">
                        <div className="p-4 flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold flex items-center justify-center shrink-0">
                            SR
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-xs sm:text-sm text-white truncate">Surya Raju</p>
                            <p className="text-[11px] text-slate-400">b. 1945 • Gen 1</p>
                          </div>
                        </div>
                        <div className="p-4 flex items-center gap-3 pl-6">
                          <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold flex items-center justify-center shrink-0">
                            AD
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-xs sm:text-sm text-white truncate">Ahalya Devi</p>
                            <p className="text-[11px] text-slate-400">b. 1950 • Gen 1</p>
                          </div>
                        </div>
                        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg border-2 border-slate-900">
                          <Heart className="w-4 h-4 fill-slate-950" />
                        </div>
                      </div>
                    </div>

                    {/* Branch Lines */}
                    <div className="w-0.5 h-6 bg-amber-400/70" />
                    <div className="w-64 sm:w-80 h-0.5 bg-amber-400/70" />
                    <div className="w-64 sm:w-80 flex justify-between">
                      <div className="w-0.5 h-5 bg-amber-400/70" />
                      <div className="w-0.5 h-5 bg-amber-400/70" />
                    </div>

                    {/* Child Cards */}
                    <div className="grid grid-cols-2 gap-4 sm:gap-10 w-full max-w-md">
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-white/15 text-left">
                        <p className="font-bold text-xs text-white">Venkateswara Raju</p>
                        <p className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Living • 1st Son
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-900 border border-amber-400/35 text-left">
                        <p className="font-bold text-xs text-white">Ananya Devi</p>
                        <p className="text-[10px] text-amber-300 mt-0.5 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> PII Protected for Viewers
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'varasa' && (
                <motion.div
                  key="scr-varasa"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="w-full max-w-2xl rounded-3xl bg-slate-900/95 border border-white/15 p-6 sm:p-8 space-y-5 shadow-2xl"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                      Bilingual Relationship Finder
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-200 text-[11px] font-bold">
                      Path Highlighted (3 Steps)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-indigo-950/60 border border-indigo-400/30">
                      <span className="text-[10px] font-bold text-indigo-300 uppercase">English Relation</span>
                      <p className="text-xl font-extrabold text-white mt-1">Maternal Uncle</p>
                      <p className="text-xs text-slate-400 mt-1">Mother&apos;s brother across 3 hops</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-400/40">
                      <span className="text-[10px] font-bold text-amber-300 uppercase">Telugu (Varasa)</span>
                      <p className="text-xl font-extrabold text-amber-300 mt-1">Mama / Menamama</p>
                      <p className="text-xs text-amber-100/70 mt-1">Converse: Menakodalu (Niece)</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 font-medium text-center">
                    Supports 30+ extended relations including Peddananna, Pinni, Babai, Atta, Bava &amp; Thodalludu.
                  </div>
                </motion.div>
              )}

              {activeTab === 'chat' && (
                <motion.div
                  key="scr-chat"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="w-full max-w-2xl rounded-3xl bg-slate-900/95 border border-white/15 p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-base">
                        💬
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">Raju Family Group Chat</p>
                        <p className="text-[11px] text-emerald-400">Real-Time Socket.io • 14 Online</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      🎂 2 Birthdays This Week
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-2xl rounded-tl-none bg-slate-800 text-slate-200 max-w-sm">
                      <p className="text-[10px] font-bold text-amber-300 mb-0.5">Uncle Ramesh</p>
                      Added Grandma&apos;s 1952 wedding photo to the Vault!
                    </div>
                    <div className="p-3 rounded-2xl rounded-tr-none bg-emerald-700/80 text-white max-w-sm ml-auto">
                      <p className="text-[10px] font-bold text-emerald-200 mb-0.5">You • Voice Note (0:18)</p>
                      Shared ?join=VARMA-2026 in the family group — everyone can view on mobile!
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'video' && (
                <motion.div
                  key="scr-video"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="w-full max-w-3xl"
                >
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black aspect-video shadow-2xl">
                    <video
                      ref={videoRef}
                      src="/assets/surya-intro.mp4"
                      poster="/assets/surya-chariot.jpg"
                      autoPlay
                      loop
                      muted={isMuted}
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/65 backdrop-blur-md text-white text-xs">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleVideoPlay}
                          className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                          aria-label={isPlayingVideo ? 'Pause demo video' : 'Play demo video'}
                        >
                          {isPlayingVideo ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsMuted((m) => !m)}
                          className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                          aria-label={isMuted ? 'Unmute demo video' : 'Mute demo video'}
                        >
                          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </button>
                        <span className="font-semibold text-[11px]">F@milyTree Heritage Preview</span>
                      </div>
                      <Link
                        to="/demo"
                        className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400 transition-colors"
                      >
                        Try Live Workspace →
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Bar CTA */}
          <div className="px-5 py-4 bg-slate-900 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Installable PWA • Works cleanly on Desktop &amp; Mobile</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to="/demo"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold transition-colors"
              >
                Open Interactive Demo
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold shadow-md transition-all"
              >
                <span>Create Free Tree</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
