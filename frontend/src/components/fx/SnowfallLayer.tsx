import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const FLAKES = [
  { id: 1, left: '6%', size: 12, duration: 11, delay: 0, color: '#FFFFFF' },
  { id: 2, left: '14%', size: 9, duration: 14, delay: 2, color: '#55C5EA' },
  { id: 3, left: '24%', size: 14, duration: 10, delay: 4, color: '#FFFFFF' },
  { id: 4, left: '35%', size: 10, duration: 13, delay: 1, color: '#FFD447' },
  { id: 5, left: '47%', size: 12, duration: 15, delay: 3, color: '#FFFFFF' },
  { id: 6, left: '58%', size: 9, duration: 11.5, delay: 0.5, color: '#55C5EA' },
  { id: 7, left: '68%', size: 13, duration: 12.5, delay: 5, color: '#FFFFFF' },
  { id: 8, left: '78%', size: 10, duration: 14.5, delay: 2.5, color: '#FFFFFF' },
  { id: 9, left: '88%', size: 12, duration: 10.5, delay: 1.5, color: '#55C5EA' },
  { id: 10, left: '95%', size: 9, duration: 13.5, delay: 3.5, color: '#FFFFFF' },
];

export const SnowfallLayer: React.FC<{ density?: 'light' | 'normal' }> = ({ density = 'normal' }) => {
  const reduced = useReducedMotion();
  if (reduced) return null;

  const list = density === 'light' ? FLAKES.slice(0, 6) : FLAKES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      {list.map((flake) => (
        <motion.div
          key={flake.id}
          initial={{ y: -30, x: 0, rotate: 0, opacity: 0.85 }}
          animate={{
            y: ['0vh', '106vh'],
            x: [0, 14, -12, 8, 0],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: flake.duration,
            delay: flake.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{ left: flake.left, width: flake.size, height: flake.size }}
          className="absolute -top-6"
        >
          <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[1px_1px_0px_#171717]">
            <path
              d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"
              stroke="#171717"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"
              stroke={flake.color}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
      ))}
    </div>
  );
};
