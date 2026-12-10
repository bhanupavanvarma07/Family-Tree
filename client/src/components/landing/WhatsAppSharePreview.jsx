import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Share2,
  Copy,
  Check,
  ShieldCheck,
  Lock,
  HeartHandshake,
  CheckCircle2,
  Phone,
  Video,
  MoreVertical,
  KeyRound,
} from 'lucide-react';

export default function WhatsAppSharePreview() {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText('BHANU-8210');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#07090e] border-t border-amber-500/10 overflow-hidden transition-colors duration-500">
      {/* 4. Transmission Waves Background & Grid Atmosphere */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Subtle geometric dot grid for tactile depth in light & dark */}
        <div
          className="absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '32px 32px',
          }}
        />

        {/* Global Transmission Vector Wave Arcs */}
        <svg
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1400px] h-[900px] opacity-[0.08] dark:opacity-[0.18]"
          viewBox="0 0 1400 900"
          fill="none"
        >
          {/* Concentric broadcast signal orbits */}
          <circle cx="700" cy="450" r="180" stroke="#10b981" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="700" cy="450" r="300" stroke="#10b981" strokeWidth="1" strokeDasharray="6 8" />
          <circle cx="700" cy="450" r="440" stroke="#10b981" strokeWidth="1.2" strokeDasharray="8 10" />
          <circle cx="700" cy="450" r="600" stroke="#14b8a6" strokeWidth="1.5" strokeDasharray="10 14" />
          <circle cx="700" cy="450" r="780" stroke="#059669" strokeWidth="1.5" strokeDasharray="12 18" />

          {/* Cross-axial signal beams */}
          <line x1="100" y1="450" x2="1300" y2="450" stroke="#10b981" strokeWidth="0.75" strokeDasharray="4 8" opacity="0.6" />
          <line x1="700" y1="50" x2="700" y2="850" stroke="#10b981" strokeWidth="0.75" strokeDasharray="4 8" opacity="0.6" />
          <line x1="280" y1="180" x2="1120" y2="720" stroke="#10b981" strokeWidth="0.5" strokeDasharray="3 6" opacity="0.4" />
          <line x1="280" y1="720" x2="1120" y2="180" stroke="#10b981" strokeWidth="0.5" strokeDasharray="3 6" opacity="0.4" />
        </svg>

        {/* Background ambient lighting */}
        <div className="absolute top-1/4 right-0 w-[600px] h-[500px] bg-emerald-500/10 dark:bg-emerald-500/15 blur-[150px]" />
        <div className="absolute bottom-10 left-10 w-[500px] h-[400px] bg-amber-500/10 dark:bg-amber-500/15 blur-[140px]" />
        <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[450px] h-[450px] bg-teal-500/10 blur-[130px]" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
            Share with Relatives in{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-600 dark:from-emerald-300 dark:via-teal-400 dark:to-amber-300">
              One WhatsApp Click
            </span>
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            No complicated passwords or confusing software for elders. Relatives anywhere in the world join your active family tree using a simple Family ID.
          </p>
        </div>

        {/* Dual Grid: WhatsApp Mockup on Left + Privacy Shield on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Realistic WhatsApp Chat Mockup with Radial Wave Pulse (7 Cols) */}
          <div className="lg:col-span-7 relative">
            {/* Transmission Radial Wave Pulse Emitter behind Phone Mockup */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center pointer-events-none">
              {[0, 1, 2, 3].map((ringIdx) => (
                <motion.div
                  key={ringIdx}
                  animate={{
                    scale: [0.75, 2.25],
                    opacity: [0.45, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 4.8,
                    delay: ringIdx * 1.2,
                    ease: 'easeOut',
                  }}
                  className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-emerald-500/35 dark:border-emerald-400/40 pointer-events-none"
                  style={{
                    boxShadow: '0 0 30px rgba(16, 185, 129, 0.12)',
                  }}
                />
              ))}

              {/* Secondary fast pulse ring */}
              <motion.div
                animate={{
                  scale: [0.9, 1.6],
                  opacity: [0.3, 0],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 2.4,
                  ease: 'easeOut',
                }}
                className="absolute w-60 h-60 sm:w-80 sm:h-80 rounded-full border-2 border-teal-400/30 dark:border-teal-300/35 pointer-events-none"
              />
            </div>

            <div className="relative z-10 w-full max-w-lg mx-auto rounded-3xl bg-[#0b141a] border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.8)] overflow-hidden">
              {/* WhatsApp Chat Header */}
              <div className="px-4 py-3 bg-[#202c33] border-b border-white/5 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 font-black text-lg flex items-center justify-center shrink-0">
                    🌳
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-white truncate">
                      The Raju Family Dynasty
                    </h4>
                    <p className="text-[10px] text-slate-400 truncate">
                      Uncle Ramesh, Aunt Anusha, You + 39 others
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-300">
                  <Video className="w-4 h-4 cursor-pointer hover:text-white" />
                  <Phone className="w-4 h-4 cursor-pointer hover:text-white" />
                  <MoreVertical className="w-4 h-4 cursor-pointer hover:text-white" />
                </div>
              </div>

              {/* Chat Message Thread */}
              <div className="p-4 sm:p-5 space-y-4 bg-[#0b141a] bg-opacity-95 text-xs">
                {/* 1. Uncle Message */}
                <div className="flex flex-col items-start max-w-[85%]">
                  <div className="bg-[#202c33] rounded-2xl rounded-tl-none p-3 shadow text-slate-200">
                    <p className="text-[11px] font-bold text-amber-400 mb-1">Uncle Ramesh (Hyderabad)</p>
                    <p className="text-xs leading-relaxed">
                      Beta Bhanu, I found Grandfather's 1948 village registry and vintage photo! Where can I add it?
                    </p>
                    <span className="text-[9px] text-slate-400 text-right block mt-1">10:14 AM</span>
                  </div>
                </div>

                {/* 2. User Reply with F@milyTree Card */}
                <div className="flex flex-col items-end max-w-[92%] ml-auto">
                  <div className="bg-[#005c4b] rounded-2xl rounded-tr-none p-3 shadow text-white">
                    <p className="text-xs mb-2">
                      Uncle! I mapped our whole tree on F@milyTree. Just click below:
                    </p>

                    {/* Rich Link Card inside WhatsApp */}
                    <div className="rounded-xl bg-[#025144] p-3 border border-emerald-400/30 text-left">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-base">🌳</span>
                        <span className="font-bold text-xs text-amber-300 font-mono">
                          F@milyTree • Raju Heritage
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-200 leading-snug mb-2">
                        5 Generations • 42 Relatives • Role-Based Collaboration
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-emerald-500/30">
                        <span className="text-[10px] font-mono font-bold text-amber-200">
                          ?join=BHANU-8210
                        </span>
                        <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-0.5">
                          1-Tap Join ➔
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-200 mt-1">
                      <span>10:15 AM</span>
                      <span>✓✓</span>
                    </div>
                  </div>
                </div>

                {/* 3. Aunt Message: Real-Time Sync Celebration */}
                <div className="flex flex-col items-start max-w-[85%]">
                  <div className="bg-[#202c33] rounded-2xl rounded-tl-none p-3 shadow text-slate-200">
                    <p className="text-[11px] font-bold text-pink-400 mb-1">Aunt Anusha (California)</p>
                    <p className="text-xs leading-relaxed">
                      Just joined from my phone! It didn't ask for any password. Added our baby's birthday and it updated on everyone's screens instantly! ✨
                    </p>
                    <span className="text-[9px] text-slate-400 text-right block mt-1">10:17 AM</span>
                  </div>
                </div>
              </div>

              {/* Chat Footer with Copy Code Trigger */}
              <div className="px-4 py-3 bg-[#202c33] border-t border-white/5 flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-mono">
                  Your Code: <strong className="text-amber-300">BHANU-8210</strong>
                </span>
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-slate-950" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Family Privacy & Security Trust Shield (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Card 1: Living Relative Privacy */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-amber-500/40 transition-colors shadow-md dark:shadow-lg">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-1">
                    Privacy Shield &amp; View-Only Roles
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Protect living relatives&apos; private dates and locations while giving guests clean View-Only access and trusted kin Owner or Editor roles.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Zero Ads & No Selling Data */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 transition-colors shadow-md dark:shadow-lg">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-400/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-1">
                    Zero Ads • No Data Selling
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your family photographs, lineage records, and oral memories are sacred. We never sell your data or serve commercial ads.
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Permanent Cloud Vault */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-white/10 hover:border-sky-500/40 transition-colors shadow-md dark:shadow-lg">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-500/20 border border-sky-300 dark:border-sky-400/40 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-1">
                    Cloud Layout Sync &amp; Safe Archive
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Lock custom tree layouts in MongoDB so every phone and laptop sees the same arrangement, with full Activity History and Undo-safe Archive restore.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
