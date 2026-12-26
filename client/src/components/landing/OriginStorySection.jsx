import React from 'react';
import { Sparkles } from 'lucide-react';
import PaperCrumple from '../paper-crumple/PaperCrumple.jsx';
import Ferrofluid from '../ferrofluid/Ferrofluid.jsx';

export default function OriginStorySection() {
  return (
    <section className="relative py-20 sm:py-28 px-2 sm:px-4 lg:px-6 bg-amber-50/40 dark:bg-[#07090e] overflow-hidden border-t border-b border-amber-500/15 w-full transition-colors duration-300">
      {/* 3D Ferrofluid Magnetic Fluid Interactive Background */}
      <div className="absolute inset-0 w-full h-full overflow-hidden z-0">
        <Ferrofluid
          colors={['#fbbf24', '#f59e0b', '#d97706']}
          color="#07090e"
          transparent={true}
          opacity={0.8}
          scale={1.8}
          speed={0.4}
          turbulence={0.85}
          spikeHeight={1.1}
          fluidity={0.7}
          clickPulse={true}
          mouseInteraction={true}
          className="w-full h-full"
        />
      </div>

      {/* Ambient Celestial Glow Overlays */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none z-[1]" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-yellow-500/10 rounded-full blur-[140px] pointer-events-none z-[1]" />

      <div className="w-full max-w-[98vw] 2xl:max-w-[1600px] mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 px-4">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white drop-shadow-md">
            Every Family Has Roots,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 dark:from-amber-300 dark:via-yellow-400 dark:to-amber-500">
              Every Branch Has a Story
            </span>
          </h2>
        </div>

        {/* Full-Width Horizontal 3D Interactive Paper Crumple Parchment */}
        <div className="w-full flex flex-col items-center">
          <div className="relative w-full">
            {/* Golden Ambient Halo */}
            <div className="absolute -inset-4 sm:-inset-6 bg-gradient-to-b from-amber-400/20 via-yellow-500/10 to-transparent rounded-3xl blur-3xl pointer-events-none" />

            {/* Ultra-Transparent Glass Card (Matching Navigation Bar Style) */}
            <div className="relative bg-white/85 dark:bg-black/[0.12] backdrop-blur-md rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-white/[0.08] hover:border-amber-400/50 dark:hover:border-white/[0.15] shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.5)] p-2 sm:p-4 md:p-5 overflow-hidden w-full transition-colors duration-300">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.02] rounded-t-xl mb-3 text-xs sm:text-sm">
                <span className="font-mono text-xs sm:text-sm text-amber-800 dark:text-amber-300 font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  Interactive 3D Family Scroll
                </span>
                <span className="text-[11px] sm:text-xs text-amber-700 dark:text-amber-400/90 font-medium px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                  Hold & Drag to Fold
                </span>
              </div>

              <div className="w-full flex items-center justify-center">
                <PaperCrumple
                  src="/assets/suryavanshi-parchment.png"
                  height={800}
                  width={1500}
                  sceneHeight={780}
                  style={{ height: 'clamp(520px, 52vw, 820px)', width: '100%' }}
                  foldCount={16}
                  wrinkleDepth={0.85}
                  shadow={true}
                  className="cursor-grab active:cursor-grabbing w-full"
                />
              </div>

              <div className="text-center pt-3 border-t border-slate-200/80 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.02] rounded-b-xl text-xs text-amber-800 dark:text-amber-300/90 font-medium flex items-center justify-center gap-2">
                <span>🖐️</span>
                <span>Click, hold & drag anywhere to fold, crinkle, and test the 3D paper scroll</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
