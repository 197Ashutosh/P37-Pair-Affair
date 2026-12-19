import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ThemeSpec } from '../../types/ui';

interface ThemeBackdropProps {
  theme: ThemeSpec;
  moodOverride?: 'agent' | 'impostor' | 'celebrate';
}

const FLUFFY_PUFFS = [
  { id: 1, left: '6%', top: '12%', w: 120 },
  { id: 2, left: '72%', top: '10%', w: 150 },
  { id: 3, left: '38%', top: '18%', w: 96 },
];

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({ theme, moodOverride }) => {
  const reduced = useReducedMotion();
  const isImp = moodOverride === 'impostor';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {/* Bright sunlit storybook sky-to-cream backdrop */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: isImp
            ? 'linear-gradient(180deg, #FF9B9B 0%, #FFE0D6 55%, #FFF4E6 100%)'
            : `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBase} 48%, ${theme.bgBottom} 100%)`,
        }}
      />

      {/* Soft painted clouds */}
      {FLUFFY_PUFFS.map((c) => (
        <motion.div
          key={c.id}
          animate={reduced ? undefined : { x: [0, 18, 0] }}
          transition={{ duration: 14 + c.id * 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ left: c.left, top: c.top, width: c.w, height: c.w * 0.4 }}
          className="absolute rounded-full bg-white/65 blur-[2px]"
        />
      ))}

      {/* Gentle bottom green rolling hills silhouette */}
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-36 opacity-55"
      >
        <path d="M0 120 Q220 20 500 95 T980 65 T1200 110 L1200 180 L0 180 Z" fill="#52C44D" />
        <path d="M0 140 Q300 65 650 125 T1200 95 L1200 180 L0 180 Z" fill="#1FAF73" />
      </svg>

      {/* Festive top bunting lights */}
      <svg viewBox="0 0 600 36" className="absolute top-0 inset-x-0 w-full h-9 opacity-85" preserveAspectRatio="none">
        <path d="M0 8 Q150 28 300 10 T600 12" fill="none" stroke="#593822" strokeWidth="2" opacity="0.45" />
        {[35, 95, 155, 215, 275, 335, 395, 455, 515, 575].map((x, idx) => (
          <circle
            key={x}
            cx={x}
            cy={idx % 2 === 0 ? 18 : 13}
            r="5"
            fill={idx % 4 === 0 ? '#F04E5E' : idx % 4 === 1 ? '#FFD166' : idx % 4 === 2 ? '#52C44D' : '#FF9A3C'}
            stroke="#593822"
            strokeWidth="1.2"
          />
        ))}
      </svg>
    </div>
  );
};
