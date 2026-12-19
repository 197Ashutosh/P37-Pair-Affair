import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const SHARDS = [
  { id: 1, x: -135, y: -95, r: -70, color: '#FF2A5F', w: 14, h: 5 },
  { id: 2, x: -85, y: -145, r: 42, color: '#00F0FF', w: 10, h: 4 },
  { id: 3, x: -25, y: -160, r: 95, color: '#F59E0B', w: 12, h: 4 },
  { id: 4, x: 45, y: -145, r: -48, color: '#00F0FF', w: 16, h: 4 },
  { id: 5, x: 105, y: -105, r: 64, color: '#FF2A5F', w: 13, h: 5 },
  { id: 6, x: 140, y: -45, r: -85, color: '#F59E0B', w: 10, h: 4 },
  { id: 7, x: -115, y: 45, r: 30, color: '#00F0FF', w: 12, h: 4 },
  { id: 8, x: 120, y: 55, r: -28, color: '#FF2A5F', w: 14, h: 4 },
  { id: 9, x: 0, y: -115, r: 20, color: '#00F0FF', w: 8, h: 8 },
  { id: 10, x: -60, y: -55, r: -110, color: '#FF2A5F', w: 9, h: 3 },
  { id: 11, x: 70, y: -50, r: 125, color: '#F59E0B', w: 11, h: 3 },
  { id: 12, x: -15, y: 80, r: 50, color: '#00F0FF', w: 10, h: 3 },
];

export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const reduced = useReducedMotion();
  if (!active || reduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      {SHARDS.map((shard) => (
        <motion.div
          key={shard.id}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
          animate={{
            x: shard.x * 1.9,
            y: shard.y * 1.7 + 120,
            scale: 1.05,
            opacity: 0,
            rotate: shard.r * 3.2,
          }}
          transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
          className="absolute"
        >
          <span
            className="block rounded-[1px]"
            style={{
              width: shard.w,
              height: shard.h,
              backgroundColor: shard.color,
              boxShadow: `0 0 12px ${shard.color}`,
            }}
          />
        </motion.div>
      ))}
    </div>
  );
};
