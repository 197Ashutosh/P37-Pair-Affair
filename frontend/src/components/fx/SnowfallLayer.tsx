import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const PARTICLES = [
  { id: 1, left: '8%', size: 3, duration: 12, delay: 0, color: '#00F0FF' },
  { id: 2, left: '19%', size: 2, duration: 15, delay: 2, color: '#FF2A5F' },
  { id: 3, left: '31%', size: 3, duration: 11, delay: 4, color: '#00F0FF' },
  { id: 4, left: '44%', size: 2, duration: 14, delay: 1, color: '#F59E0B' },
  { id: 5, left: '57%', size: 3, duration: 16, delay: 3, color: '#00F0FF' },
  { id: 6, left: '71%', size: 2, duration: 12.5, delay: 0.5, color: '#FF2A5F' },
  { id: 7, left: '82%', size: 3, duration: 13.5, delay: 5, color: '#00F0FF' },
  { id: 8, left: '92%', size: 2, duration: 14.5, delay: 2.5, color: '#FF2A5F' },
];

export const SnowfallLayer: React.FC<{ density?: 'light' | 'normal' }> = ({ density = 'normal' }) => {
  const reduced = useReducedMotion();
  if (reduced) return null;

  const list = density === 'light' ? PARTICLES.slice(0, 5) : PARTICLES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      {list.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: '104vh', x: 0, opacity: 0 }}
          animate={{
            y: ['104vh', '-4vh'],
            x: [0, 12, -10, 6, 0],
            opacity: [0, 0.75, 0.55, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 8px ${p.color}`,
          }}
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
};
