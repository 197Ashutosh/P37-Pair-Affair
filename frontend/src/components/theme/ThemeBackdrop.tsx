import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ThemeSpec } from '../../types/ui';

interface ThemeBackdropProps {
  theme: ThemeSpec;
  moodOverride?: 'agent' | 'impostor' | 'celebrate';
}

const MOTIF_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 7.4 + 4) % 96}%`,
  top: `${(i * 11.3 + 3) % 92}%`,
  size: 2.5 + (i % 4) * 1.4,
  duration: 9 + (i % 5) * 2.5,
  delay: (i % 6) * 0.7,
}));

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({ theme, moodOverride }) => {
  const reduced = useReducedMotion();

  const topGlow =
    moodOverride === 'impostor'
      ? 'rgba(230, 57, 86, 0.25)'
      : moodOverride === 'celebrate'
      ? 'rgba(233, 196, 106, 0.26)'
      : `${theme.secondary}26`;

  const sideGlow =
    moodOverride === 'impostor' ? 'rgba(90, 12, 28, 0.45)' : `${theme.primary}1F`;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
      {/* Rich painterly multi-stop sky/interior gradient */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 22% 14%, ${topGlow} 0%, transparent 48%), radial-gradient(circle at 82% 76%, ${sideGlow} 0%, transparent 52%), linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBase} 55%, ${theme.bgBottom} 100%)`,
        }}
      />

      {/* Theme-specific textured layer */}
      {theme.motif === 'blueprints' && (
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: `linear-gradient(${theme.primary} 1px, transparent 1px), linear-gradient(90deg, ${theme.primary} 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
      )}
      {theme.motif === 'halftone' && (
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: `radial-gradient(${theme.secondary} 1.3px, transparent 1.3px)`,
            backgroundSize: '18px 18px',
          }}
        />
      )}

      {/* String of warm fairy / lantern lights across the top edge for festive themes */}
      {(theme.motif === 'snow' || theme.motif === 'embers' || theme.motif === 'fireworks' || theme.motif === 'vinyl') && (
        <svg
          viewBox="0 0 600 44"
          className="absolute top-0 inset-x-0 w-full h-11 opacity-75"
          preserveAspectRatio="none"
        >
          <path
            d="M0 10 Q100 32 200 12 T400 12 T600 14"
            fill="none"
            stroke="rgba(255,248,235,0.22)"
            strokeWidth="1.5"
          />
          {Array.from({ length: 12 }, (_, idx) => {
            const x = 25 + idx * 50;
            const y = idx % 2 === 0 ? 20 : 14;
            const fill =
              idx % 3 === 0 ? theme.secondary : idx % 3 === 1 ? theme.accent : theme.primary;
            return (
              <g key={idx}>
                <circle cx={x} cy={y + 4} r="9" fill={fill} opacity="0.22" />
                <circle cx={x} cy={y + 4} r="3.2" fill={fill} opacity="0.92" />
              </g>
            );
          })}
        </svg>
      )}

      {/* Subtle architectural paper grain */}
      <div
        className="absolute inset-0 opacity-[0.045] mix-blend-overlay"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.6) 0.7px, transparent 0.7px)',
          backgroundSize: '6px 6px',
        }}
      />

      {/* Ambient animated motif particles */}
      {!reduced &&
        MOTIF_PARTICLES.map((p) => {
          const isEmber = theme.motif === 'embers';
          const isSnow = theme.motif === 'snow';
          const color = isEmber
            ? p.id % 2 === 0 ? '#FF9F1C' : '#F4D35E'
            : isSnow
            ? '#FFF9F0'
            : p.id % 3 === 0
            ? theme.accent
            : p.id % 2 === 0
            ? theme.primary
            : theme.secondary;

          return (
            <motion.span
              key={p.id}
              initial={{
                y: isEmber ? '106vh' : '-4vh',
                opacity: 0,
              }}
              animate={
                theme.motif === 'fireworks'
                  ? { opacity: [0, 0.85, 0], scale: [0.4, 1.4, 0.6] }
                  : {
                      y: isEmber ? ['106vh', '-6vh'] : ['-4vh', '106vh'],
                      x: [0, 12, -10, 6, 0],
                      opacity: [0, 0.7, 0.55, 0],
                    }
              }
              transition={{
                duration: theme.motif === 'fireworks' ? 3.5 + (p.id % 3) : p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'linear',
              }}
              style={{
                left: p.left,
                top: theme.motif === 'fireworks' ? p.top : undefined,
                width: p.size,
                height: p.size,
                backgroundColor: color,
                boxShadow: `0 0 ${p.size * 3}px ${color}`,
              }}
              className="absolute rounded-full"
            />
          );
        })}

      {/* Warm edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 48%, rgba(6, 8, 16, 0.58) 100%)',
        }}
      />
    </div>
  );
};
