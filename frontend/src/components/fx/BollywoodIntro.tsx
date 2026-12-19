import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';
import type { ThemeSpec } from '../../types/ui';

interface BollywoodIntroProps {
  codename: string;
  eventLabel: string;
  theme: ThemeSpec;
  onComplete: () => void;
}

/** Sunlit warm festival cinema entrance — dramatic, playful, joyful! */
export const BollywoodIntro: React.FC<BollywoodIntroProps> = ({
  codename,
  eventLabel,
  onComplete,
}) => {
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    soundEngine.unlock();
    soundEngine.playIntroSequence();

    const t1 = window.setTimeout(() => setBeat(1), 650);
    const t2 = window.setTimeout(() => setBeat(2), 1850);
    const t3 = window.setTimeout(() => setBeat(3), 3050);
    const tEnd = window.setTimeout(() => onComplete(), 5000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tEnd);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
      className="fixed inset-0 z-[80] h-[100dvh] w-screen flex flex-col items-center justify-center px-6 text-center select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #FFD166 0%, #FF9A3C 52%, #FF6B5A 100%)',
      }}
    >
      <button
        type="button"
        onClick={onComplete}
        className="game-btn absolute top-5 right-5 z-20 px-4 py-1.5 rounded-full bg-[#FFFCF4] text-[#2D241E] text-xs uppercase inline-flex items-center gap-1"
      >
        Skip <ArrowRight className="w-3.5 h-3.5" />
      </button>

      <div className="relative z-10 max-w-md space-y-4">
        <AnimatePresence mode="wait">
          {beat === 0 && (
            <motion.p
              key="b0"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="font-display font-bold text-lg text-[#4A2C18] uppercase tracking-widest"
            >
              {eventLabel}
            </motion.p>
          )}
          {beat === 1 && (
            <motion.h2
              key="b1"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="game-title-stroke text-4xl sm:text-5xl text-[#FFF8E6]"
            >
              Starring <span className="text-[#FFD166]">{codename}!</span>
            </motion.h2>
          )}
          {beat === 2 && (
            <motion.p
              key="b2"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="font-display font-bold text-2xl sm:text-3xl text-[#2D241E] leading-snug"
            >
              Every district holds a secret.
              <br />
              Someone here wears a hidden mask!
            </motion.p>
          )}
          {beat >= 3 && (
            <motion.div
              key="b3"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              className="space-y-3"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFCF4] border-2 border-[#4A2C18] text-xs font-display font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B5A]" /> Welcome To The Adventure
              </span>
              <h1 className="game-title-stroke text-4xl sm:text-6xl text-[#FFF8E6] leading-tight">
                WELCOME TO
                <br />
                PAIR AFFAIR!
              </h1>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute bottom-8 inset-x-8 max-w-sm mx-auto h-3 rounded-full bg-[#FFFCF4]/50 border-2 border-[#4A2C18] overflow-hidden">
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 5, ease: 'linear' }}
          className="h-full bg-[#52C44D]"
        />
      </div>
    </motion.div>
  );
};
