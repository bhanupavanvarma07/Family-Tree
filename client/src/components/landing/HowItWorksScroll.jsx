import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { KeyRound, UserPlus, Share2, CheckCircle2, Sparkles, ArrowLeft } from 'lucide-react';

const STEPS = [
  {
    step: "01",
    icon: <KeyRound className="w-8 h-8 text-amber-400" />,
    title: "Create Dynasty or Join ID",
    subtitle: "Instant Initialization",
    desc: "Start fresh with your family name or simply enter your relative's Family ID (e.g. BHANU-8210). All branches load instantly from your live database.",
    tag: "Takes 5 Seconds",
  },
  {
    step: "02",
    icon: <UserPlus className="w-8 h-8 text-yellow-400" />,
    title: "Grow Generations with 1-Click",
    subtitle: "Smart Automated Layout",
    desc: "Hover any member card to add parents on top, spouses on the side, or children below. Our layout engine handles line routing automatically.",
    tag: "Zero Manual Drawing",
  },
  {
    step: "03",
    icon: <Share2 className="w-8 h-8 text-amber-300" />,
    title: "Invite Family & Preserve Forever",
    subtitle: "Global Collaboration",
    desc: "Share your WhatsApp invite link worldwide. Relatives claim their personal profiles, upload Cloudinary portraits, and celebrate living heritage together.",
    tag: "Permanent Cloud Vault",
  },
];

export default function HowItWorksScroll() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Moves from RIGHT TO LEFT as you scroll down
  const x = useTransform(scrollYProgress, [0, 1], ["12%", "-18%"]);

  return (
    <section ref={containerRef} className="relative py-28 bg-[#07090e] overflow-hidden border-t border-b border-amber-500/10">
      {/* Background Solar Nebula */}
      <div className="absolute top-1/2 right-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 mb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-widest mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Simple 3-Step Journey</span>
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-white tracking-tight">
          How to Build Your Legacy,{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-500">
            Step by Step
          </span>
        </h2>
        <p className="mt-4 text-sm sm:text-base text-slate-400 max-w-lg mx-auto">
          As you scroll, notice how the cards flow smoothly from right to left. Simplicity designed for all family generations.
        </p>
      </div>

      {/* Horizontal Moving Stream (Right to Left) */}
      <div className="relative w-full overflow-hidden py-6">
        <motion.div style={{ x }} className="flex gap-8 w-max px-8">
          {STEPS.map((item, idx) => (
            <div
              key={idx}
              className="w-[320px] sm:w-[400px] p-8 rounded-3xl bg-gradient-to-br from-[#0f1422] to-[#0b0f19] border-2 border-amber-500/30 hover:border-amber-400/70 shadow-[0_15px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] group shrink-0 relative overflow-hidden"
            >
              {/* Step Number Watermark */}
              <div className="absolute -top-4 -right-2 text-7xl font-extrabold text-white/[0.04] pointer-events-none select-none font-mono">
                {item.step}
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    {item.icon}
                  </div>
                  <span className="text-xs font-mono font-extrabold text-amber-400 border border-amber-500/40 bg-amber-500/10 px-3 py-1 rounded-full">
                    STEP {item.step}
                  </span>
                </div>

                <p className="text-xs font-bold uppercase tracking-wider text-amber-300/80 mb-1">
                  {item.subtitle}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-4 group-hover:text-amber-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-6">
                  {item.desc}
                </p>
              </div>

              <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {item.tag}
                </span>
                <span className="text-amber-400 font-mono text-[11px]">Ready in seconds</span>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
