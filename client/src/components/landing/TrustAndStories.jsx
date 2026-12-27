import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { MessageSquareHeart } from 'lucide-react';
import { AnimatedTestimonials } from '../ui/animated-testimonials.jsx';
import FeedbackModal from './FeedbackModal.jsx';
import { feedbackAPI } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const makeFallbackPortrait = (initials, accentHex, bgHex) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="500" height="500" fill="url(#bg)"/><circle cx="250" cy="215" r="95" fill="${accentHex}" opacity="0.24"/><circle cx="250" cy="215" r="76" fill="${accentHex}"/><text x="250" y="238" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="48" font-weight="800">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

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
    name: 'Kalyan Varma & Family',
    designation: 'Hyderabad, India • 4 Generations United',
    badge: 'Printed 6-Foot Reunion Poster',
    src: '/assets/testimonials/family-reunion-poster.jpg',
    fallbackSrc: makeFallbackPortrait('KV', '#d97706', '#451a03'),
  },
  {
    quote:
      "Growing up in California, my children barely knew their great-grandparents' names or our ancestral village. F@milyTree brought our lineage alive right on their iPads. The distance between generations completely vanished.",
    name: 'Pooja & Ravi Shankar',
    designation: 'San Jose, California • Worldwide Diaspora',
    badge: 'Connected 5 Generations Worldwide',
    src: '/assets/testimonials/diaspora-ipad-family.jpg',
    fallbackSrc: makeFallbackPortrait('PR', '#4f46e5', '#1e1b4b'),
  },
  {
    quote:
      'The English and Telugu Varasa finder settled years of family confusion in seconds. Even our youngest cousins abroad now know exactly how everyone is related — from Menamama to Thodalludu.',
    name: 'Dr. Meenakshi & Subba Rao',
    designation: 'Vijayawada, India • Heritage Keepers',
    badge: 'Mapped 180+ Kinship Relations',
    src: '/assets/testimonials/grandparents-heritage.jpg',
    fallbackSrc: makeFallbackPortrait('MS', '#059669', '#064e3b'),
  },
  {
    quote:
      'We dropped a single Family ID invite link into our wedding WhatsApp group and watched 40+ relatives join, claim their profiles, and share childhood memories within a single evening.',
    name: 'Arjun & Sneha Reddy',
    designation: 'Bengaluru, India • Extended Family Network',
    badge: '1-Tap WhatsApp Family Invites',
    src: '/assets/testimonials/young-couple-memories.jpg',
    fallbackSrc: makeFallbackPortrait('AS', '#e11d48', '#4c0519'),
  },
  {
    quote:
      'Scanning faded black-and-white portraits from the 1940s into clean Couple Cards gave our grandchildren a living heirloom they can explore, zoom, and pass down safely.',
    name: 'Lakshmi Narayana & Ananya',
    designation: 'Visakhapatnam, India • Preserving 1940s Albums',
    badge: 'Preserved 1940s Ancestral Photos',
    src: '/assets/testimonials/elder-album-story.jpg',
    fallbackSrc: makeFallbackPortrait('LN', '#0284c7', '#0c4a6e'),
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
  const { user } = useAuth();
  const [liveStories, setLiveStories] = useState([]);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  useEffect(() => {
    let active = true;
    feedbackAPI
      .getPublicTestimonials()
      .then((res) => {
        if (!active || !res?.success || !Array.isArray(res.testimonials)) return;
        const formatted = res.testimonials.map((item) => {
          const initials = (item.name || 'FM')
            .split(' ')
            .map((p) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          const avatar = makeFallbackPortrait(initials || 'FM', '#d97706', '#1e293b');
          return {
            quote: item.message,
            name: item.name,
            designation: item.location ? `${item.location} • Verified Family` : 'F@milyTree Builder',
            badge: item.badge || `${item.rating || 5}★ Family Review`,
            src: avatar,
            fallbackSrc: avatar,
          };
        });
        setLiveStories(formatted);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const combinedStories = useMemo(() => [...liveStories, ...STORIES], [liveStories]);

  const handleFeedbackSubmitted = (fb) => {
    if (fb?.isApproved && fb?.allowPublicDisplay) {
      const initials = (fb.name || 'FM')
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      const avatar = makeFallbackPortrait(initials || 'FM', '#10b981', '#064e3b');
      setLiveStories((prev) => [
        {
          quote: fb.message,
          name: fb.name,
          designation: fb.location ? `${fb.location} • Verified Family` : 'F@milyTree Builder',
          badge: fb.badge || `${fb.rating || 5}★ Family Review`,
          src: avatar,
          fallbackSrc: avatar,
        },
        ...prev,
      ]);
    }
  };

  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#090d16] border-t border-amber-500/10 overflow-hidden transition-colors duration-500">
      {/* 5 & 6. Floating Golden Memory Bokeh & Ambient Aura */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.055]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '28px 28px',
          }}
        />

        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-gradient-to-b from-amber-500/12 via-yellow-500/5 to-transparent blur-[140px]" />
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-[950px] h-[450px] bg-amber-500/10 dark:bg-amber-500/15 blur-[160px]" />
        <div className="absolute top-1/2 right-4 w-[400px] h-[400px] bg-yellow-500/8 blur-[120px]" />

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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-16 sm:mb-24">
          {STATS.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1, duration: 0.5 }}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-amber-500/40 transition-colors shadow-md dark:shadow-lg text-center"
            >
              <h3 className="text-2xl sm:text-3xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-400 mb-1">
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
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
            Loved by Families Across{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              Generations
            </span>
          </h2>
        </div>

        {/* 3. Animated 3D Stacked Family Testimonials (@manuarora700) */}
        <AnimatedTestimonials testimonials={combinedStories} autoplay />

        {/* 4. Collect Real Feedback & Family Stories */}
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setIsFeedbackOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-slate-900/90 hover:bg-amber-50 dark:hover:bg-slate-800 border border-amber-500/35 text-xs font-bold text-amber-800 dark:text-amber-300 shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <MessageSquareHeart className="w-4 h-4 text-amber-500" />
            <span>Share Your Family Story or Feedback</span>
          </button>
        </div>
      </div>

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        defaultName={user?.name || ''}
        defaultCategory="testimonial"
        onSubmitted={handleFeedbackSubmitted}
      />
    </section>
  );
}
