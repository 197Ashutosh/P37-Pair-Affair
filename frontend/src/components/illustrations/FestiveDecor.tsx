import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const DiscoBallProp: React.FC<{ size?: number; className?: string }> = ({
  size = 84,
  className = '',
}) => {
  const [turbo, setTurbo] = useState(false);
  const reduced = useReducedMotion();

  const handleClick = () => {
    setTurbo(true);
    window.setTimeout(() => setTurbo(false), 1100);
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label="Spin disco ball"
      title="Click to spin the disco ball!"
      whileHover={!reduced ? { scale: 1.08, rotate: 6 } : undefined}
      whileTap={!reduced ? { scale: 0.94 } : undefined}
      animate={
        reduced
          ? undefined
          : turbo
          ? { rotate: [0, 360], scale: [1, 1.12, 1] }
          : { y: [0, -4, 0] }
      }
      transition={
        turbo
          ? { duration: 0.9, ease: 'easeOut' }
          : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
      }
      className={`cursor-pointer select-none focus:outline-none ${className}`}
      style={{ width: size, height: size + 18 }}
    >
      <svg viewBox="0 0 100 120" className="w-full h-full overflow-visible drop-shadow-[3px_3px_0px_#171717]">
        {/* Hanging cord */}
        <line x1="50" y1="0" x2="50" y2="20" stroke="#171717" strokeWidth="3.5" />
        {/* Circle base */}
        <circle cx="50" cy="64" r="40" fill="#FFF1D6" stroke="#171717" strokeWidth="3.5" />
        {/* Disco tiles clipped inside circle */}
        <clipPath id="discoClip">
          <circle cx="50" cy="64" r="38.5" />
        </clipPath>
        <g clipPath="url(#discoClip)">
          {[
            ['#FFD447', '#26A653', '#55C5EA', '#ED303B', '#FFD447', '#ED649B'],
            ['#55C5EA', '#FFFFFF', '#ED303B', '#FFD447', '#26A653', '#55C5EA'],
            ['#26A653', '#ED649B', '#FFD447', '#55C5EA', '#FFFFFF', '#ED303B'],
            ['#ED303B', '#FFD447', '#26A653', '#FFFFFF', '#ED649B', '#55C5EA'],
            ['#FFD447', '#55C5EA', '#ED649B', '#26A653', '#ED303B', '#FFD447'],
          ].map((row, rIdx) =>
            row.map((color, cIdx) => (
              <rect
                key={`${rIdx}-${cIdx}`}
                x={10 + cIdx * 13.5}
                y={24 + rIdx * 16}
                width="13.5"
                height="16"
                fill={color}
                stroke="#171717"
                strokeWidth="2"
              />
            ))
          )}
        </g>
        <circle cx="50" cy="64" r="40" fill="none" stroke="#171717" strokeWidth="3.5" />
        {/* Sparkle */}
        <path
          d="M84 36l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"
          fill="#FFFFFF"
          stroke="#171717"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </motion.button>
  );
};

export const GingerbreadProp: React.FC<{ size?: number; className?: string }> = ({
  size = 66,
  className = '',
}) => {
  const [hop, setHop] = useState(false);
  const reduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={() => {
        setHop(true);
        window.setTimeout(() => setHop(false), 600);
      }}
      aria-label="Gingerbread party friend"
      whileHover={!reduced ? { rotate: [-4, 4, 0], scale: 1.07 } : undefined}
      animate={hop && !reduced ? { y: [0, -14, 0], rotate: [0, -10, 10, 0] } : undefined}
      transition={{ duration: 0.5 }}
      className={`cursor-pointer select-none focus:outline-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-[2.5px_2.5px_0px_#171717]">
        {/* Head */}
        <circle cx="40" cy="21" r="13" fill="#C97A3E" stroke="#171717" strokeWidth="3" />
        {/* Body & arms & legs */}
        <path
          d="M27 33h26c6 0 11 4 11 8s-4 7-9 7h-5v19c0 4-3 7-7 7s-6-3-6-7v-8h-4v8c0 4-3 7-6 7s-7-3-7-7V48h-5c-5 0-9-3-9-7s5-8 11-8z"
          fill="#C97A3E"
          stroke="#171717"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Icing & face */}
        <circle cx="35" cy="19" r="2" fill="#171717" />
        <circle cx="45" cy="19" r="2" fill="#171717" />
        <path d="M35 25c2.5 3 7.5 3 10 0" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        {/* Bowtie & buttons */}
        <path d="M33 34l7 4 7-4-2 5-5-2-5 2z" fill="#ED303B" stroke="#171717" strokeWidth="1.8" />
        <circle cx="40" cy="46" r="3" fill="#26A653" stroke="#171717" strokeWidth="1.8" />
        <circle cx="40" cy="55" r="3" fill="#FFD447" stroke="#171717" strokeWidth="1.8" />
      </svg>
    </motion.button>
  );
};

export const SnowmanProp: React.FC<{ size?: number; className?: string }> = ({
  size = 72,
  className = '',
}) => {
  const [wiggle, setWiggle] = useState(false);
  const reduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={() => {
        setWiggle(true);
        window.setTimeout(() => setWiggle(false), 700);
      }}
      aria-label="Winter snowman mascot"
      whileHover={!reduced ? { scale: 1.07 } : undefined}
      animate={wiggle && !reduced ? { rotate: [0, -10, 10, -6, 0] } : undefined}
      transition={{ duration: 0.55 }}
      className={`cursor-pointer select-none focus:outline-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 84 92" className="w-full h-full drop-shadow-[2.5px_2.5px_0px_#171717]">
        {/* Body */}
        <circle cx="42" cy="64" r="20" fill="#FFFFFF" stroke="#171717" strokeWidth="3" />
        <circle cx="42" cy="36" r="14" fill="#FFFFFF" stroke="#171717" strokeWidth="3" />
        {/* Scarf */}
        <rect x="29" y="45" width="26" height="8" rx="4" fill="#ED303B" stroke="#171717" strokeWidth="2.5" />
        <path d="M47 50l6 15-8 2-4-14z" fill="#26A653" stroke="#171717" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Top Hat */}
        <rect x="27" y="18" width="30" height="5" rx="2" fill="#171717" />
        <rect x="32" y="5" width="20" height="14" rx="2" fill="#68253D" stroke="#171717" strokeWidth="2.5" />
        <rect x="32" y="14" width="20" height="4" fill="#FFD447" />
        {/* Face & buttons */}
        <circle cx="37" cy="33" r="2" fill="#171717" />
        <circle cx="47" cy="33" r="2" fill="#171717" />
        <path d="M42 36l11 2-11 3z" fill="#FFD447" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="42" cy="60" r="2.5" fill="#171717" />
        <circle cx="42" cy="69" r="2.5" fill="#171717" />
      </svg>
    </motion.button>
  );
};

export const WrappedPresentProp: React.FC<{
  size?: number;
  boxColor?: string;
  ribbonColor?: string;
  className?: string;
}> = ({ size = 56, boxColor = '#55C5EA', ribbonColor = '#ED303B', className = '' }) => {
  const [popped, setPopped] = useState(false);
  const reduced = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={() => {
        setPopped(true);
        window.setTimeout(() => setPopped(false), 500);
      }}
      aria-label="Festive gift box"
      whileHover={!reduced ? { y: -4, rotate: -3 } : undefined}
      animate={popped && !reduced ? { scale: [1, 1.2, 0.95, 1] } : undefined}
      transition={{ duration: 0.45 }}
      className={`cursor-pointer select-none focus:outline-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[2.5px_2.5px_0px_#171717]">
        {/* Bow */}
        <path
          d="M32 16c-6-8-15-6-13 0 1 4 8 4 13 0zm0 0c6-8 15-6 13 0-1 4-8 4-13 0z"
          fill={ribbonColor}
          stroke="#171717"
          strokeWidth="2.5"
        />
        {/* Box */}
        <rect x="10" y="24" width="44" height="32" rx="4" fill={boxColor} stroke="#171717" strokeWidth="3" />
        {/* Lid */}
        <rect x="7" y="17" width="50" height="10" rx="3" fill={boxColor} stroke="#171717" strokeWidth="3" />
        {/* Ribbon vertical */}
        <rect x="27" y="17" width="10" height="39" fill={ribbonColor} stroke="#171717" strokeWidth="2.5" />
      </svg>
    </motion.button>
  );
};

export const ShootingStarSticker: React.FC<{ className?: string; flip?: boolean }> = ({
  className = '',
  flip = false,
}) => (
  <svg
    viewBox="0 0 90 60"
    className={`pointer-events-none select-none drop-shadow-[2px_2px_0px_#171717] ${
      flip ? '-scale-x-100' : ''
    } ${className}`}
  >
    <path
      d="M84 6L34 32l8 12z"
      fill="#FFD447"
      stroke="#171717"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M26 24l5 11 12 2-9 8 2 11-10-6-10 6 2-11-9-8 12-2z"
      fill="#FFFFFF"
      stroke="#171717"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChristmasLightsStrip: React.FC<{ className?: string }> = ({ className = '' }) => {
  const bulbs = ['#ED303B', '#FFD447', '#26A653', '#55C5EA', '#ED649B', '#FFD447', '#26A653', '#ED303B'];
  return (
    <div aria-hidden="true" className={`w-full overflow-hidden pointer-events-none ${className}`}>
      <svg viewBox="0 0 400 30" className="w-full h-7" preserveAspectRatio="none">
        <path
          d="M0 6 Q50 18 100 7 T200 7 T300 7 T400 7"
          fill="none"
          stroke="#171717"
          strokeWidth="2.5"
        />
        {bulbs.map((color, idx) => {
          const x = 25 + idx * 50;
          const y = idx % 2 === 0 ? 12 : 10;
          return (
            <g key={idx}>
              <rect x={x - 3} y={y - 3} width="6" height="5" fill="#171717" rx="1" />
              <ellipse
                cx={x}
                cy={y + 7}
                rx="5.5"
                ry="7"
                fill={color}
                stroke="#171717"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const PosterDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="my-4 flex items-center gap-3">
    <div className="h-[3px] flex-1 bg-ink rounded-full" />
    {label ? (
      <span className="px-3 py-1 bg-sunshine-yellow border-2 border-ink shadow-poster-sm rounded-full font-display text-xs font-extrabold uppercase tracking-wide">
        {label}
      </span>
    ) : (
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path
          d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z"
          fill="#FFD447"
          stroke="#171717"
          strokeWidth="2"
        />
      </svg>
    )}
    <div className="h-[3px] flex-1 bg-ink rounded-full" />
  </div>
);
