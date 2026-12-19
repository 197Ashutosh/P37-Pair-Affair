import React from 'react';

export const NoirDivider: React.FC<{ label?: string; accent?: 'cyan' | 'crimson' | 'amber' }> = ({
  label,
  accent = 'cyan',
}) => {
  const pillColor =
    accent === 'crimson'
      ? 'text-blood-crimson border-blood-crimson/40 bg-blood-crimson/10'
      : accent === 'amber'
      ? 'text-noir-amber border-noir-amber/40 bg-noir-amber/10'
      : 'text-neon-cyan border-neon-cyan/40 bg-neon-cyan/10';

  const lineColor =
    accent === 'crimson'
      ? 'from-transparent via-blood-crimson/40 to-transparent'
      : accent === 'amber'
      ? 'from-transparent via-noir-amber/40 to-transparent'
      : 'from-transparent via-neon-cyan/35 to-transparent';

  return (
    <div className="my-2 flex items-center gap-2.5">
      <div className={`h-px flex-1 bg-gradient-to-r ${lineColor}`} />
      {label ? (
        <span
          className={`px-2.5 py-0.5 border rounded-full font-mono text-[9px] font-bold uppercase tracking-[0.2em] ${pillColor}`}
        >
          {label}
        </span>
      ) : (
        <span className="w-1.5 h-1.5 rotate-45 bg-neon-cyan/60" />
      )}
      <div className={`h-px flex-1 bg-gradient-to-r ${lineColor}`} />
    </div>
  );
};

// Backwards-compatible alias without cartoon props
export const PosterDivider = NoirDivider;
