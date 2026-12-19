import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { HANDSHAKE_HYPE_LINES, pickRandom } from '../../data/copy';
import { soundEngine } from '../../services/soundEngine';
import type { AvatarConfig } from '../../types/ui';
import { AgentAvatar } from '../avatar/AgentAvatar';

interface HandshakeBurstProps {
  myCodename: string;
  myAvatar: AvatarConfig;
  partnerLabel: string;
  partnerAvatar: AvatarConfig;
  halfCipher: string;
  onComplete: () => void;
}

/**
 * Exaggerated cinematic handshake burst where both avatars rush together,
 * collide in a golden energy flash, and fuse the secret cipher.
 * Uses a ref for onComplete so parent timer ticks never reset the auto-dismiss timeout.
 */
export const HandshakeBurst: React.FC<HandshakeBurstProps> = ({
  myCodename,
  myAvatar,
  partnerLabel,
  partnerAvatar,
  halfCipher,
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    soundEngine.playHandshakeBurst();
    const timer = window.setTimeout(() => onCompleteRef.current(), 2400);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onCompleteRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => onCompleteRef.current()}
      className="fixed inset-0 z-[75] flex flex-col items-center justify-center px-6 bg-[#0B101C]/92 backdrop-blur-md text-center overflow-hidden cursor-pointer"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onCompleteRef.current();
        }}
        className="absolute top-5 right-5 z-30 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-xs font-mono font-bold text-white hover:bg-white/20"
      >
        Continue <X className="w-3.5 h-3.5" />
      </button>

      {/* Expanding radial energy burst */}
      <motion.div
        initial={{ scale: 0.1, opacity: 0 }}
        animate={{ scale: [0.1, 2.6, 3.2], opacity: [0, 0.75, 0] }}
        transition={{ delay: 0.55, duration: 1.3, ease: 'easeOut' }}
        className="absolute w-48 h-48 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(233,196,106,0.95) 0%, rgba(76,201,214,0.6) 45%, transparent 72%)',
        }}
      />

      {/* Two avatars rushing toward center */}
      <div className="relative flex items-center justify-center gap-2 my-6 h-32 pointer-events-none">
        <motion.div
          initial={{ x: -120, rotate: -14 }}
          animate={{ x: [-120, 8, -4, 0], rotate: [-14, 6, 0] }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <AgentAvatar config={myAvatar} size={86} mood="celebrate" label={myCodename} highlight />
        </motion.div>

        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 1] }}
          transition={{ delay: 0.58, duration: 0.48 }}
          className="absolute z-20 w-12 h-12 rounded-full bg-[#E9C46A] text-[#0E1726] flex items-center justify-center shadow-[0_0_28px_#E9C46A]"
        >
          <Sparkles className="w-6 h-6" />
        </motion.div>

        <motion.div
          initial={{ x: 120, rotate: 14 }}
          animate={{ x: [120, -8, 4, 0], rotate: [14, -6, 0] }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <AgentAvatar config={partnerAvatar} size={86} mood="celebrate" label={partnerLabel} />
        </motion.div>
      </div>

      {/* Connected Cipher Lockup */}
      <motion.div
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.72, duration: 0.45 }}
        className="space-y-2 max-w-sm pointer-events-none"
      >
        <span className="inline-block px-3 py-1 rounded-full bg-[#34D399]/20 border border-[#34D399]/60 text-[#A7F3D0] font-mono text-[10px] font-bold uppercase tracking-[0.22em]">
          Cipher Locked
        </span>
        <h2 className="font-display font-extrabold text-3xl text-[#FFF8EB] tracking-tight">
          {halfCipher} <span className="text-[#E9C46A]">× LINKED</span>
        </h2>
        <p className="font-display text-sm text-[#D4CBB8]">
          {pickRandom(HANDSHAKE_HYPE_LINES, halfCipher.length)}
        </p>
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/45 pt-1">
          Tap anywhere to continue
        </p>
      </motion.div>
    </motion.div>
  );
};
