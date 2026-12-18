import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const CONFETTI_PIECES = [
  { id: 1, x: -120, y: -90, r: -45, color: '#ED303B', shape: 'rect' },
  { id: 2, x: -75, y: -135, r: 30, color: '#26A653', shape: 'circle' },
  { id: 3, x: -20, y: -150, r: 80, color: '#FFD447', shape: 'star' },
  { id: 4, x: 40, y: -140, r: -35, color: '#55C5EA', shape: 'rect' },
  { id: 5, x: 95, y: -110, r: 50, color: '#ED649B', shape: 'circle' },
  { id: 6, x: 130, y: -60, r: -75, color: '#FFD447', shape: 'rect' },
  { id: 7, x: -100, y: 40, r: 25, color: '#55C5EA', shape: 'star' },
  { id: 8, x: 110, y: 50, r: -20, color: '#26A653', shape: 'rect' },
  { id: 9, x: 0, y: -105, r: 15, color: '#ED303B', shape: 'star' },
];

export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const reduced = useReducedMotion();
  if (!active || reduced) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden">
      {CONFETTI_PIECES.map((piece) => (
        <motion.div
          key={piece.id}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
          animate={{ x: piece.x * 1.8, y: piece.y * 1.8 + 160, scale: 1.1, opacity: 0, rotate: piece.r * 3 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          className="absolute"
        >
          {piece.shape === 'circle' ? (
            <span
              className="block w-4 h-4 rounded-full border-2 border-ink"
              style={{ backgroundColor: piece.color }}
            />
          ) : piece.shape === 'star' ? (
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"
                fill={piece.color}
                stroke="#171717"
                strokeWidth="2"
              />
            </svg>
          ) : (
            <span
              className="block w-5 h-3 rounded-sm border-2 border-ink"
              style={{ backgroundColor: piece.color }}
            />
          )}
        </motion.div>
      ))}
    </div>
  );
};
