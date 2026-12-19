import React from 'react';

export type SceneVariant = 'hall' | 'lobby' | 'mission' | 'fireplace' | 'finale' | 'warroom';

interface PartyVenueSceneProps {
  variant?: SceneVariant;
  eventTheme?: string;
  compact?: boolean;
}

export const PartyVenueScene: React.FC<PartyVenueSceneProps> = ({
  variant = 'hall',
  compact = false,
}) => {
  const isCrimsonMood = variant === 'finale' || variant === 'mission';
  const isAmberMood = variant === 'fireplace';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Obsidian Base + Tactical Grid */}
      <div className="absolute inset-0 noir-bg" />

      {/* Atmospheric Spotlight Cones */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[360px] rounded-full blur-[90px] transition-colors duration-700"
        style={{
          background: isCrimsonMood
            ? 'radial-gradient(circle, rgba(255,42,95,0.22) 0%, rgba(0,240,255,0.08) 55%, transparent 75%)'
            : isAmberMood
            ? 'radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(0,240,255,0.08) 55%, transparent 75%)'
            : 'radial-gradient(circle, rgba(0,240,255,0.18) 0%, rgba(255,42,95,0.09) 55%, transparent 75%)',
        }}
      />

      {/* Side Accent Rim Lights */}
      {!compact && (
        <>
          <div className="absolute bottom-[-120px] -left-24 w-72 h-72 rounded-full bg-neon-cyan/10 blur-[100px]" />
          <div className="absolute top-[30%] -right-24 w-72 h-72 rounded-full bg-blood-crimson/12 blur-[100px]" />
        </>
      )}

      {/* Subtle Tactical Targeting Reticle Watermark */}
      {!compact && (
        <svg
          viewBox="0 0 400 400"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[460px] opacity-[0.07]"
        >
          <circle cx="200" cy="200" r="150" fill="none" stroke="#00F0FF" strokeWidth="1" strokeDasharray="6 10" />
          <circle cx="200" cy="200" r="102" fill="none" stroke="#FF2A5F" strokeWidth="1" strokeDasharray="3 8" />
          <line x1="200" y1="20" x2="200" y2="75" stroke="#00F0FF" strokeWidth="1" />
          <line x1="200" y1="325" x2="200" y2="380" stroke="#00F0FF" strokeWidth="1" />
          <line x1="20" y1="200" x2="75" y2="200" stroke="#00F0FF" strokeWidth="1" />
          <line x1="325" y1="200" x2="380" y2="200" stroke="#00F0FF" strokeWidth="1" />
        </svg>
      )}

      {/* Animated Subtle CRT Scanlines */}
      <div className="absolute inset-0 noir-scanlines opacity-60" />

      {/* Deep Cinematic Vignette */}
      <div className="absolute inset-0 noir-vignette" />
    </div>
  );
};
