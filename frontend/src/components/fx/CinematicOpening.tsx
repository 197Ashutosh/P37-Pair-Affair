import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Volume2 } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';

interface CinematicOpeningProps {
  accentColor: string;
  onFinish: () => void;
}

/** Faded cinema cold-open for PAIR AFFAIR with subtle letterbox bars, atmospheric audio & floating dust. */
export const CinematicOpening: React.FC<CinematicOpeningProps> = ({ accentColor, onFinish }) => {
  const [beat, setBeat] = useState(0);
  const [audioTriggered, setAudioTriggered] = useState(false);

  useEffect(() => {
    // Attempt immediate autoplay-safe cue; user tap guarantees audio unlock on strict browsers.
    try {
      soundEngine.playIntroSequence();
    } catch {
      // ignore autoplay block until user interacts
    }

    const t1 = window.setTimeout(() => setBeat(1), 1100);
    const t2 = window.setTimeout(() => setBeat(2), 2550);
    const t3 = window.setTimeout(() => setBeat(3), 4100);
    const tEnd = window.setTimeout(() => onFinish(), 5600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tEnd);
    };
  }, [onFinish]);

  const handleEnterWithSound = () => {
    if (!audioTriggered) {
      setAudioTriggered(true);
      soundEngine.unlock();
      soundEngine.playIntroSequence();
    }
    onFinish();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.75, ease: 'easeInOut' } }}
      onClick={handleEnterWithSound}
      className="fixed inset-0 z-[90] w-screen h-[100dvh] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer"
      style={{
        background: `radial-gradient(circle at 50% 45%, ${accentColor}22 0%, #090d16 55%, #030508 100%)`,
      }}
    >
      {/* Subtle drifting atmospheric light motes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 18 }).map((_, i) => (
          <motion.span
            key={i}
            initial={{
              x: `${(i * 37) % 100}vw`,
              y: `${(i * 53) % 100}vh`,
              opacity: 0,
            }}
            animate={{
              y: [`${(i * 53) % 100}vh`, `${((i * 53) % 100) - 18}vh`],
              opacity: [0, 0.55, 0],
            }}
            transition={{
              duration: 4.2 + (i % 4),
              repeat: Infinity,
              delay: (i % 5) * 0.4,
              ease: 'easeInOut',
            }}
            className="absolute rounded-full"
            style={{
              width: `${2 + (i % 3) * 2}px`,
              height: `${2 + (i % 3) * 2}px`,
              backgroundColor: i % 3 === 0 ? accentColor : '#faf3e8',
              boxShadow: `0 0 12px ${i % 3 === 0 ? accentColor : '#faf3e8'}`,
            }}
          />
        ))}
      </div>

      {/* Top & bottom cinema letterbox bars */}
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '8vh' }}
        transition={{ duration: 1.6, ease: 'easeOut' }}
        className="fixed top-0 inset-x-0 bg-black/95 z-10 border-b border-white/5"
      />
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '8vh' }}
        transition={{ duration: 1.6, ease: 'easeOut' }}
        className="fixed bottom-0 inset-x-0 bg-black/95 z-10 border-t border-white/5"
      />

      {/* Skip control */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleEnterWithSound();
        }}
        className="fixed top-[10vh] right-5 z-20 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md text-[11px] font-mono font-bold uppercase tracking-widest text-[#FAF3E8] inline-flex items-center gap-1.5 transition-all"
      >
        Skip <ArrowRight className="w-3.5 h-3.5" />
      </button>

      {/* Center faded movie dialogue beats */}
      <div className="relative z-10 px-6 max-w-2xl text-center">
        <AnimatePresence mode="wait">
          {beat === 0 && (
            <motion.p
              key="c0"
              initial={{ opacity: 0, filter: 'blur(10px)', y: 12 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              exit={{ opacity: 0, filter: 'blur(10px)', y: -12 }}
              transition={{ duration: 0.7 }}
              className="font-mono text-xs sm:text-sm uppercase tracking-[0.42em] text-[#FAF3E8]/80"
            >
              An Agentic Social Mystery
            </motion.p>
          )}
          {beat === 1 && (
            <motion.p
              key="c1"
              initial={{ opacity: 0, filter: 'blur(10px)', y: 14 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              exit={{ opacity: 0, filter: 'blur(10px)', y: -14 }}
              transition={{ duration: 0.7 }}
              className="font-display font-semibold text-2xl sm:text-4xl text-[#FAF3E8]/95 leading-relaxed"
            >
              Every room hides a connection.
              <br />
              <span style={{ color: '#FF4D6D' }}>Two players</span> are hiding a mask.
            </motion.p>
          )}
          {beat === 2 && (
            <motion.p
              key="c2"
              initial={{ opacity: 0, filter: 'blur(10px)', scale: 0.96 }}
              animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
              exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.04 }}
              transition={{ duration: 0.65 }}
              className="font-mono text-sm sm:text-base uppercase tracking-[0.34em]"
              style={{ color: accentColor }}
            >
              Tap anywhere for live audio &bull; Entering Venue
            </motion.p>
          )}
          {beat >= 3 && (
            <motion.div
              key="c3"
              initial={{ opacity: 0, scale: 0.9, filter: 'blur(12px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="space-y-3"
            >
              <h1
                className="font-display font-black text-6xl sm:text-8xl tracking-tight leading-none text-[#FAF3E8]"
                style={{ textShadow: `0 0 42px ${accentColor}80, 0 12px 30px rgba(0,0,0,0.8)` }}
              >
                PAIR <span style={{ color: accentColor }}>AFFAIR</span>
              </h1>
              <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.32em] text-[#FAF3E8]/80">
                Where Unexpected Pairs Happen.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom fade progress bar + audio cue */}
      <div className="fixed bottom-[10vh] inset-x-0 z-20 flex flex-col items-center gap-2.5 px-6">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-[#FAF3E8]/55">
          <Volume2 className="w-3.5 h-3.5" /> Tap anywhere to enable cinema sound
        </span>
        <div className="w-56 h-[2px] bg-white/15 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 5.5, ease: 'linear' }}
            className="h-full"
            style={{ backgroundColor: accentColor, boxShadow: `0 0 12px ${accentColor}` }}
          />
        </div>
      </div>
    </motion.div>
  );
};
