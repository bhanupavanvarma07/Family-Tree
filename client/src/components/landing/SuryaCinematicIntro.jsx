import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X, Volume2, VolumeX, Play, Pause, ArrowRight } from 'lucide-react';

export default function SuryaCinematicIntro({ onComplete }) {
  const videoRef = useRef(null);
  const [isDismissing, setIsDismissing] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(5.04);
  const [showSoundPrompt, setShowSoundPrompt] = useState(true);

  const handleDismiss = useCallback(() => {
    setIsDismissing((already) => {
      if (already) return true;
      setTimeout(() => {
        if (onComplete) onComplete();
      }, 500);
      return true;
    });
  }, [onComplete]);

  // Attempt autoplay safely
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.log('Video autoplay waiting for interaction:', err);
          setIsPlaying(false);
        });
    }
  }, []);

  // Update progress
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      const dur = videoRef.current.duration || duration;
      setCurrentTime(cur);
      setProgress(dur > 0 ? (cur / dur) * 100 : 0);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 5.04);
    }
  };

  const toggleSound = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
      setShowSoundPrompt(false);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Skip on Escape key
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleDismiss]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: isDismissing ? 0 : 1, scale: isDismissing ? 1.04 : 1 }}
      exit={{ opacity: 0, scale: 1.06 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#07090e] p-4 sm:p-6 overflow-hidden ${
        isDismissing ? 'pointer-events-none' : ''
      }`}
    >
      {/* Background Divine Solar Rays & Rotating Celestial Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 35, repeat: Infinity, ease: 'linear' }}
        className="absolute w-[1000px] h-[1000px] rounded-full pointer-events-none opacity-40"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, rgba(245, 158, 11, 0.35) 30deg, transparent 60deg, rgba(254, 240, 138, 0.4) 120deg, transparent 180deg, rgba(217, 119, 6, 0.35) 240deg, transparent 300deg, rgba(245, 158, 11, 0.35) 360deg)',
          filter: 'blur(50px)',
        }}
      />

      {/* Ambient Golden Core Glow */}
      <motion.div
        animate={{ scale: [1, 1.25, 1], opacity: [0.6, 0.9, 0.6] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute w-[700px] h-[700px] rounded-full bg-gradient-to-tr from-amber-600/35 via-yellow-500/30 to-amber-300/15 blur-[120px] pointer-events-none"
      />

      {/* Main Cinematic Video Theater Container */}
      <div className="relative z-10 w-full max-w-5xl flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="relative w-full aspect-video rounded-3xl overflow-hidden border-2 border-amber-400/50 shadow-[0_0_80px_rgba(245,158,11,0.4)] bg-[#0b0f19] group cursor-pointer"
          onClick={togglePlay}
        >
          {/* The Video Source */}
          <video
            ref={videoRef}
            src="/assets/surya-intro.mp4"
            poster="/assets/surya-chariot.jpg"
            autoPlay
            playsInline
            muted={isMuted}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleDismiss}
            onError={() => {
              console.warn('Video failed, advancing smoothly');
              setTimeout(handleDismiss, 2000);
            }}
            className="w-full h-full object-cover sm:object-contain bg-black"
          />

          {/* Vignette Edge Feathering */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/80 via-transparent to-black/60" />

          {/* Top Bar inside Video */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-auto">
            {/* Lineage Pill */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/40 text-amber-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>F@milyTree • Visual Heritage Experience</span>
            </div>

            {/* Action Buttons: Sound Toggle & Skip */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleSound}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-amber-300 hover:text-white text-xs font-medium backdrop-blur-md border border-amber-400/30 transition-all cursor-pointer"
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                    <span>Unmute</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Sound On</span>
                  </>
                )}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDismiss();
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/30 transition-all hover:scale-105 cursor-pointer"
              >
                <span>Skip Video</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Center Play/Pause Overlay indicator when paused */}
          {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-xs z-10 pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-amber-500/90 text-slate-950 flex items-center justify-center shadow-2xl pl-1">
                <Play className="w-8 h-8 fill-slate-950" />
              </div>
            </div>
          )}

          {/* Sound Prompt Hint (first 2 seconds if muted) */}
          {showSoundPrompt && isMuted && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-14 left-1/2 -translate-x-1/2 z-20 pointer-events-auto"
            >
              <button
                onClick={toggleSound}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/40 hover:scale-105 transition-transform cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Tap for Sound</span>
              </button>
            </motion.div>
          )}

          {/* Bottom Video Metadata */}
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-amber-200/90 z-20 pointer-events-none">
            <span className="font-serif tracking-wider font-semibold drop-shadow-md">
              F@milyTree • Digital Ancestral Sanctuary
            </span>
            <span className="font-mono text-amber-300 font-bold drop-shadow-md">
              {Math.floor(currentTime)}s / {Math.ceil(duration)}s
            </span>
          </div>

          {/* Golden Video Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-800/80 z-30">
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.8)] transition-all duration-100 ease-linear"
            />
          </div>
        </motion.div>

        {/* Sub-bar Prompt */}
        <p className="mt-4 text-xs text-amber-300/80 flex items-center gap-1.5 font-medium">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>Full story unfolds after video concludes • Press Esc to skip</span>
        </p>
      </div>
    </motion.div>
  );
}
