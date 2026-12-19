import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, Volume2 } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';
import type { ThemeSpec } from '../../types/ui';

interface BollywoodIntroProps {
  codename: string;
  eventLabel: string;
  theme: ThemeSpec;
  onComplete: () => void;
}

/**
 * Bollywood mystery-thriller movie opening sequence after registration/QR entry.
 * Plays procedural suspenseful audio (with user gesture unlock + mute) and transitions cleanly to the lobby.
 */
export const BollywoodIntro: React.FC<BollywoodIntroProps> = ({
  codename,
  eventLabel,
  theme,
  onComplete,
}) => {
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    soundEngine.unlock();
    soundEngine.playIntroSequence();

    const t1 = window.setTimeout(() => setBeat(1), 650);
    const t2 = window.setTimeout(() => setBeat(2), 1850);
    const t3 = window.setTimeout(() => setBeat(3), 3150);
    const tEnd = window.setTimeout(() => onComplete(), 5400);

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
      exit={{ opacity: 0, transition: { duration: 0.55 } }}
      className="fixed inset-0 z-[80] h-[100dvh] w-screen overflow-hidden flex flex-col items-center justify-center px-6 text-center select-none"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${theme.secondary}33 0%, ${theme.bgBase} 52%, #05070D 100%)`,
      }}
    >
      {/* Sweeping warm cinema spotlight */}
      <motion.div
        animate={{ x: ['-22%', '22%', '0%'], scale: [0.9, 1.15, 1] }}
        transition={{ duration: 5.2, ease: 'easeInOut' }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `conic-gradient(from 180deg at 50% 0%, transparent 0deg, ${theme.accent}22 25deg, transparent 58deg)`,
        }}
      />

      {/* Film letterbox bars */}
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '8vh' }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="absolute top-0 inset-x-0 bg-black/90 pointer-events-none"
      />
      <motion.div
        initial={{ height: '14vh' }}
        animate={{ height: '8vh' }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="absolute bottom-0 inset-x-0 bg-black/90 pointer-events-none"
      />

      {/* Skip control */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute top-[10vh] right-5 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/25 text-[#FAF3E7] font-mono text-[11px] font-bold uppercase tracking-wider hover:bg-white/20 transition-colors"
      >
        Skip <ArrowRight className="w-3.5 h-3.5" />
      </button>

      {/* Sound indicator */}
      <div className="absolute top-[10vh] left-5 z-20 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-[#E9C46A]">
        <Volume2 className="w-3.5 h-3.5 animate-pulse" /> Cinema Audio
      </div>

      {/* Main dynamic title sequence */}
      <div className="relative z-10 max-w-md space-y-5">
        <AnimatePresence mode="wait">
          {beat === 0 && (
            <motion.p
              key="b0"
              initial={{ opacity: 0, letterSpacing: '0.4em' }}
              animate={{ opacity: 1, letterSpacing: '0.26em' }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.6 }}
              className="font-mono text-xs uppercase text-[#F4A261]"
            >
              {eventLabel}
            </motion.p>
          )}

          {beat === 1 && (
            <motion.div
              key="b1"
              initial={{ opacity: 0, scale: 1.12, filter: 'blur(6px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.7 }}
              className="space-y-2"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#C5BBA8]">
                A Live Social Mystery Starring
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#FFF8EB]">
                Agent <span style={{ color: theme.primary }}>{codename}</span>
              </h2>
            </motion.div>
          )}

          {beat === 2 && (
            <motion.div
              key="b2"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.6 }}
              className="space-y-2"
            >
              <p className="font-display font-semibold text-xl sm:text-2xl text-[#FFF8EB] leading-snug">
                Every stranger in this room holds a clue.
              </p>
              <p className="font-mono text-xs sm:text-sm text-[#E63956] tracking-wide">
                Someone right here is wearing a hidden mask.
              </p>
            </motion.div>
          )}

          {beat >= 3 && (
            <motion.div
              key="b3"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 18 }}
              className="space-y-3"
            >
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9C46A]/15 border border-[#E9C46A]/60 text-[#E9C46A] font-mono text-[10px] font-bold uppercase tracking-[0.24em]">
                <Sparkles className="w-3 h-3" /> Opening Scene
              </span>
              <h1
                className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-[1.05]"
                style={{
                  color: '#FFF8EB',
                  textShadow: `0 6px 32px ${theme.secondary}66, 0 2px 18px ${theme.primary}55`,
                }}
              >
                WELCOME TO
                <br />
                <span style={{ color: theme.primary }}>PAIR</span>{' '}
                <span style={{ color: theme.danger }}>AFFAIR</span>
              </h1>
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#D4CBB8]">
                Where Unexpected Pairs Happen.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom progress bar */}
      <div className="absolute bottom-[10vh] left-8 right-8 max-w-sm mx-auto">
        <div className="h-[2px] w-full bg-white/15 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 5.4, ease: 'linear' }}
            className="h-full"
            style={{
              background: `linear-gradient(90deg, ${theme.primary}, ${theme.accent}, ${theme.danger})`,
            }}
          />
        </div>
      </div>
    </motion.div>
  );
};
