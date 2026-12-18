import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { DiscoBallProp, GingerbreadProp, SnowmanProp, WrappedPresentProp } from './FestiveDecor';

export type SceneVariant = 'hall' | 'lobby' | 'mission' | 'fireplace' | 'finale' | 'warroom';

interface PartyVenueSceneProps {
  variant?: SceneVariant;
  eventTheme?: string;
  compact?: boolean;
}

export const PartyVenueScene: React.FC<PartyVenueSceneProps> = ({
  variant = 'hall',
  eventTheme = 'Christmas & NYE Winter Party',
  compact = false,
}) => {
  const reduced = useReducedMotion();
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setIsTouch(window.matchMedia('(pointer: coarse)').matches);
    }
  }, []);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 20 });
  const sy = useSpring(my, { stiffness: 120, damping: 20 });

  const bgShiftX = useTransform(sx, [-0.5, 0.5], [10, -10]);
  const midShiftX = useTransform(sx, [-0.5, 0.5], [18, -18]);
  const fgShiftX = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const bgShiftY = useTransform(sy, [-0.5, 0.5], [6, -6]);

  useEffect(() => {
    if (reduced || isTouch) return;
    const onMove = (e: MouseEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [reduced, isTouch, mx, my]);

  const lowerTheme = eventTheme.toLowerCase();
  const isBonfire = lowerTheme.includes('lohri') || lowerTheme.includes('bonfire');
  const isNye = lowerTheme.includes('nye') || lowerTheme.includes('new year') || lowerTheme.includes('disco');

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Warm cream illustrated room wall + floor horizon */}
      <div className="absolute inset-0 bg-cream" />
      <div
        className="absolute inset-x-0 bottom-0 h-[28vh] border-t-[3px] border-ink/20"
        style={{
          background:
            variant === 'finale'
              ? 'linear-gradient(180deg, #F9E4BC 0%, #FFD44733 100%)'
              : 'linear-gradient(180deg, #F9E4BC 0%, #FFE4B8 100%)',
        }}
      />

      {/* Background Layer: Snowy Window + Festive Mantel / Fireplace (inspired by Ref 2) */}
      <motion.div
        style={!reduced && !isTouch ? { x: bgShiftX, y: bgShiftY } : undefined}
        className="absolute inset-0"
      >
        {/* Left Snowy Window */}
        <svg
          viewBox="0 0 260 220"
          className="absolute top-12 -left-6 w-48 sm:w-64 opacity-25 sm:opacity-70"
        >
          <rect x="14" y="14" width="220" height="180" rx="14" fill="#55C5EA" stroke="#171717" strokeWidth="4" />
          <rect x="26" y="26" width="196" height="156" rx="8" fill="#2A6F97" stroke="#171717" strokeWidth="3" />
          {/* Snowflakes in window */}
          <circle cx="58" cy="60" r="4" fill="#FFFFFF" />
          <circle cx="96" cy="48" r="3" fill="#FFFFFF" />
          <circle cx="155" cy="72" r="4.5" fill="#FFFFFF" />
          <circle cx="190" cy="54" r="3.5" fill="#FFFFFF" />
          <circle cx="72" cy="112" r="3" fill="#FFFFFF" />
          <circle cx="132" cy="128" r="4" fill="#FFFFFF" />
          <circle cx="182" cy="116" r="3" fill="#FFFFFF" />
          {/* Snow bank */}
          <path d="M26 150 Q80 136 135 148 T222 145 L222 182 L26 182 Z" fill="#FFFFFF" />
          {/* Window panes */}
          <line x1="124" y1="26" x2="124" y2="182" stroke="#171717" strokeWidth="4" />
          <line x1="26" y1="104" x2="222" y2="104" stroke="#171717" strokeWidth="4" />
          {/* Potted poinsettia */}
          <rect x="180" y="170" width="38" height="28" rx="4" fill="#FFFFFF" stroke="#171717" strokeWidth="3" />
          <circle cx="199" cy="158" r="14" fill="#ED303B" stroke="#171717" strokeWidth="2.5" />
          <circle cx="199" cy="158" r="4" fill="#FFD447" stroke="#171717" strokeWidth="2" />
        </svg>

        {/* Right Cozy Fireplace with Stockings & Wreath */}
        {!compact && (
          <svg
            viewBox="0 0 260 230"
            className="hidden md:block absolute top-14 right-2 w-60 opacity-80"
          >
            {/* Wreath */}
            <circle cx="135" cy="36" r="24" fill="#26A653" stroke="#171717" strokeWidth="3" />
            <circle cx="135" cy="36" r="10" fill="#FFF1D6" stroke="#171717" strokeWidth="2.5" />
            <path d="M128 54l7 10 7-10z" fill="#ED303B" stroke="#171717" strokeWidth="2" />
            {/* Mantel */}
            <rect x="28" y="82" width="210" height="16" rx="4" fill="#C97A3E" stroke="#171717" strokeWidth="3" />
            <rect x="44" y="98" width="178" height="114" fill="#68253D" stroke="#171717" strokeWidth="3.5" />
            {/* Hearth */}
            <path d="M84 212v-54c0-26 98-26 98 0v54z" fill="#171717" />
            {/* Crackling flames */}
            <path d="M112 212c0-24 16-40 21-46 6 9 22 24 22 46z" fill="#ED303B" stroke="#171717" strokeWidth="2" />
            <path d="M121 212c0-15 9-25 12-30 5 7 12 16 12 30z" fill="#FFD447" />
            {/* Stockings */}
            <path d="M56 98h18v26c0 8-12 12-18 6s2-14 0-32z" fill="#ED303B" stroke="#171717" strokeWidth="2.5" />
            <path d="M190 98h18v26c0 8-12 12-18 6s2-14 0-32z" fill="#26A653" stroke="#171717" strokeWidth="2.5" />
          </svg>
        )}
      </motion.div>

      {/* Midground Layer: Towering Christmas Tree / Bonfire / Dancefloor (Ref 1 + Ref 2) */}
      <motion.div
        style={!reduced && !isTouch ? { x: midShiftX } : undefined}
        className="absolute inset-0"
      >
        {isBonfire ? (
          /* Lohri / Winter Bonfire Centerpiece */
          <svg
            viewBox="0 0 260 280"
            className="hidden sm:block absolute bottom-8 right-6 w-56 opacity-80"
          >
            <ellipse cx="130" cy="244" rx="85" ry="18" fill="#68253D" stroke="#171717" strokeWidth="3" />
            <rect x="65" y="220" width="130" height="18" rx="6" transform="rotate(-12 130 229)" fill="#C97A3E" stroke="#171717" strokeWidth="3" />
            <rect x="65" y="220" width="130" height="18" rx="6" transform="rotate(14 130 229)" fill="#A05A2C" stroke="#171717" strokeWidth="3" />
            <path d="M84 222c0-56 36-96 46-116 14 22 48 60 48 116z" fill="#ED303B" stroke="#171717" strokeWidth="3.5" />
            <path d="M104 222c0-36 22-62 27-76 10 18 26 40 26 76z" fill="#FFD447" stroke="#171717" strokeWidth="2.5" />
            <circle cx="95" cy="95" r="5" fill="#FFD447" stroke="#171717" strokeWidth="2" />
            <circle cx="165" cy="82" r="4" fill="#ED649B" stroke="#171717" strokeWidth="2" />
          </svg>
        ) : (
          /* Grand Illustrated Christmas Tree from Reference Image 2 */
          <svg
            viewBox="0 0 320 400"
            className={`absolute bottom-0 ${
              variant === 'warroom'
                ? 'right-2 w-56 opacity-45'
                : 'left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-6 w-64 sm:w-80 opacity-30 sm:opacity-80'
            }`}
          >
            {/* Trunk */}
            <rect x="136" y="340" width="48" height="52" fill="#8C4A27" stroke="#171717" strokeWidth="3.5" />
            {/* Layered tree boughs */}
            <path d="M160 34 L250 142 L212 142 L274 236 L228 236 L296 344 L24 344 L92 236 L46 236 L108 142 L70 142 Z" fill="#26A653" stroke="#171717" strokeWidth="4" strokeLinejoin="round" />
            {/* Garland arcs */}
            <path d="M98 136 Q160 166 222 136" fill="none" stroke="#FFD447" strokeWidth="5" strokeDasharray="3 8" strokeLinecap="round" />
            <path d="M68 228 Q160 264 252 228" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="3 8" strokeLinecap="round" />
            <path d="M44 316 Q160 356 276 316" fill="none" stroke="#FFD447" strokeWidth="5" strokeDasharray="3 8" strokeLinecap="round" />
            {/* Top Yellow Star */}
            <path
              d="M160 6l7 16 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2z"
              fill="#FFD447"
              stroke="#171717"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Ornaments & Bows */}
            <circle cx="136" cy="116" r="9" fill="#ED303B" stroke="#171717" strokeWidth="2.5" />
            <circle cx="186" cy="126" r="8" fill="#55C5EA" stroke="#171717" strokeWidth="2.5" />
            <circle cx="116" cy="202" r="10" fill="#FFD447" stroke="#171717" strokeWidth="2.5" />
            <circle cx="198" cy="206" r="10" fill="#ED649B" stroke="#171717" strokeWidth="2.5" />
            <circle cx="158" cy="276" r="11" fill="#55C5EA" stroke="#171717" strokeWidth="2.5" />
            <circle cx="96" cy="296" r="10" fill="#ED303B" stroke="#171717" strokeWidth="2.5" />
            <circle cx="222" cy="298" r="10" fill="#FFD447" stroke="#171717" strokeWidth="2.5" />
            {/* Red ribbons */}
            <path d="M150 174l10 6 10-6-3 10-7-3-7 3z" fill="#ED303B" stroke="#171717" strokeWidth="2" />
            <path d="M116 266l10 6 10-6-3 10-7-3-7 3z" fill="#ED303B" stroke="#171717" strokeWidth="2" />
            <path d="M196 266l10 6 10-6-3 10-7-3-7 3z" fill="#ED303B" stroke="#171717" strokeWidth="2" />
          </svg>
        )}

        {/* NYE Light-up Checkerboard Dancefloor tile patch (from Ref 1) */}
        {(isNye || variant === 'finale' || variant === 'hall') && (
          <svg
            viewBox="0 0 180 70"
            className="hidden lg:block absolute bottom-6 left-12 w-48 opacity-85"
          >
            <g transform="skewX(-18)">
              {[
                ['#FFD447', '#ED303B', '#55C5EA', '#26A653'],
                ['#55C5EA', '#FFFFFF', '#ED649B', '#FFD447'],
              ].map((row, r) =>
                row.map((col, c) => (
                  <rect
                    key={`${r}-${c}`}
                    x={26 + c * 32}
                    y={10 + r * 22}
                    width="32"
                    height="22"
                    fill={col}
                    stroke="#171717"
                    strokeWidth="2.5"
                  />
                ))
              )}
            </g>
          </svg>
        )}
      </motion.div>

      {/* Interactive Foreground Props (pointer-events-auto on individual toys!) */}
      <motion.div
        style={!reduced && !isTouch ? { x: fgShiftX } : undefined}
        className="absolute inset-0"
      >
        {/* Top-right Disco Ball */}
        <div className="pointer-events-auto hidden sm:block absolute top-14 right-8 lg:right-14">
          <DiscoBallProp size={variant === 'finale' ? 92 : 74} />
        </div>

        {/* Bottom-left Snowman + Gingerbread + Presents */}
        {!compact && (
          <>
            <div className="pointer-events-auto hidden md:block absolute bottom-4 left-4">
              <SnowmanProp size={74} />
            </div>
            <div className="pointer-events-auto hidden lg:block absolute bottom-6 left-24">
              <WrappedPresentProp size={52} boxColor="#ED303B" ribbonColor="#FFD447" />
            </div>
            <div className="pointer-events-auto hidden lg:block absolute bottom-5 right-10">
              <GingerbreadProp size={60} />
            </div>
            <div className="pointer-events-auto hidden md:block absolute bottom-4 right-28">
              <WrappedPresentProp size={54} boxColor="#55C5EA" ribbonColor="#ED649B" />
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};
