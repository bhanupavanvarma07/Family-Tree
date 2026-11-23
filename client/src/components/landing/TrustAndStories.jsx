import React from 'react';
import { motion } from 'framer-motion';
import { Star, Heart, Trees, Sparkles, Quote, Printer, Globe2, ShieldCheck } from 'lucide-react';

const STATS = [
  {
    number: '100% Free',
    label: 'Open to All Families',
    desc: 'No hidden charges or limits on members',
  },
  {
    number: 'Unlimited',
    label: 'Generations & Branches',
    desc: 'Map centuries of ancestral roots',
  },
  {
    number: 'Real-Time',
    label: 'Live Cloud Sync',
    desc: 'Updates appear instantly on every device',
  },
  {
    number: 'Ultra-HD 3x',
    label: 'Print-Ready Posters',
    desc: 'Crystal-clear export for framing & reunions',
  },
];

const STORIES = [
  {
    quote:
      "For my grandfather's 85th birthday, 4 generations gathered from across India and the US. We printed a 6-foot family dynasty poster. Seeing tears in his eyes as he showed his great-grandchildren our roots was unforgettable.",
    author: 'Kalyan Varma & Family',
    location: 'Hyderabad, India',
    badge: 'Printed 6-Foot Reunion Poster',
    avatar: '👴',
  },
  {
    quote:
      "Growing up in California, my children barely knew their great-grandparents' names or our ancestral village. F@milyTree brought our lineage alive right on their iPads. The distance between generations completely vanished.",
    author: 'Pooja & Ravi Shankar',
    location: 'San Jose, California',
    badge: 'Connected 5 Generations Worldwide',
    avatar: '👨‍👩‍👧‍👦',
  },
];

// Floating Golden Memory Bokeh & Light Motes
const BOKEH_ORBS = [
  { id: 1, left: '6%', size: 52, duration: 19, delay: 0, drift: 24, blur: 3, opacity: 0.38 },
  { id: 2, left: '16%', size: 14, duration: 13, delay: 2, drift: -18, blur: 0, opacity: 0.55 },
  { id: 3, left: '25%', size: 76, duration: 23, delay: 5.5, drift: 32, blur: 5, opacity: 0.28 },
  { id: 4, left: '35%', size: 10, duration: 11, delay: 1, drift: -12, blur: 0, opacity: 0.65 },
  { id: 5, left: '44%', size: 60, duration: 21, delay: 7.2, drift: 22, blur: 4, opacity: 0.32 },
  { id: 6, left: '54%', size: 18, duration: 14, delay: 3.5, drift: -22, blur: 1, opacity: 0.52 },
  { id: 7, left: '65%', size: 88, duration: 25, delay: 4, drift: 36, blur: 6, opacity: 0.24 },
  { id: 8, left: '74%', size: 12, duration: 12, delay: 8.5, drift: -14, blur: 0, opacity: 0.6 },
  { id: 9, left: '84%', size: 48, duration: 18, delay: 1.8, drift: 26, blur: 2, opacity: 0.36 },
  { id: 10, left: '93%', size: 22, duration: 16, delay: 6.2, drift: -20, blur: 1, opacity: 0.48 },
  { id: 11, left: '11%', size: 16, duration: 15, delay: 9.5, drift: 16, blur: 0, opacity: 0.5 },
  { id: 12, left: '49%', size: 96, duration: 27, delay: 11, drift: -32, blur: 7, opacity: 0.2 },
  { id: 13, left: '80%', size: 28, duration: 17, delay: 10.2, drift: 18, blur: 1, opacity: 0.45 },
  { id: 14, left: '30%', size: 20, duration: 14, delay: 12, drift: -16, blur: 1, opacity: 0.5 },
];

export default function TrustAndStories() {
  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#090d16] border-t border-amber-500/10 overflow-hidden transition-colors duration-500">
      {/* 5 & 6. Floating Golden Memory Bokeh & Ambient Aura */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Subtle memory grid dots in light & dark */}
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.055]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '28px 28px',
          }}
        />

        {/* Ambient atmospheric memory glow pools */}
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-gradient-to-b from-amber-500/12 via-yellow-500/5 to-transparent blur-[140px]" />
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-[950px] h-[450px] bg-amber-500/10 dark:bg-amber-500/15 blur-[160px]" />
        <div className="absolute top-1/2 right-4 w-[400px] h-[400px] bg-yellow-500/8 blur-[120px]" />

        {/* Drifting Golden Bokeh Orbs */}
        {BOKEH_ORBS.map((orb) => (
          <motion.div
            key={orb.id}
            animate={{
              y: ['105vh', '-15vh'],
              x: [0, orb.drift, 0, -orb.drift * 0.7, 0],
              opacity: [0, orb.opacity, orb.opacity * 0.95, orb.opacity * 0.4, 0],
              scale: [0.85, 1.1, 0.95, 1.15, 0.9],
            }}
            transition={{
              duration: orb.duration,
              repeat: Infinity,
              delay: orb.delay,
              ease: 'linear',
            }}
            style={{
              position: 'absolute',
              left: orb.left,
              bottom: 0,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              filter: `blur(${orb.blur}px)`,
            }}
            className="rounded-full bg-gradient-to-t from-amber-500/60 via-yellow-400/75 to-amber-200/90 pointer-events-none"
          />
        ))}
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* 1. Milestone Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-20 sm:mb-28">
          {STATS.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1, duration: 0.5 }}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-amber-500/40 transition-colors shadow-md dark:shadow-lg text-center"
            >
              <h3 className="text-2xl sm:text-3xl font-serif font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-400 mb-1">
                {stat.number}
              </h3>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mb-1">
                {stat.label}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {stat.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* 2. Family Reunion Stories Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Loved by Families Across{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              Generations
            </span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            Real stories from families who united their roots and created lasting heirlooms for their grandchildren.
          </p>
        </div>

        {/* 3. Story Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {STORIES.map((story, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.15, duration: 0.6 }}
              className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-amber-500/30 shadow-[0_15px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl relative flex flex-col justify-between group transition-all"
            >
              {/* Quote Icon watermark */}
              <Quote className="absolute top-6 right-6 w-8 h-8 text-amber-500/15 dark:text-amber-500/20 group-hover:text-amber-500/30 transition-colors pointer-events-none" />

              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-bold mb-4">
                  ★ {story.badge}
                </span>

                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed italic mb-6">
                  "{story.quote}"
                </p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 text-xl flex items-center justify-center shrink-0">
                  {story.avatar}
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                    {story.author}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {story.location}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
