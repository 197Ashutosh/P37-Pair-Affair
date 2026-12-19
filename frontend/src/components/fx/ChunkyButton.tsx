import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';

type ButtonVariant = 'red' | 'green' | 'yellow' | 'blue' | 'white' | 'burgundy' | 'ghost';

interface ChunkyButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Blood Crimson (Impostor / blade / high-alert actions)
  red: 'bg-blood-crimson/90 text-white border border-blood-crimson/90 shadow-[0_0_18px_rgba(255,42,95,0.35)] hover:bg-blood-crimson hover:shadow-[0_0_26px_rgba(255,42,95,0.55)]',
  // Emerald Verified (Safe / Pair / Confirmed actions)
  green:
    'bg-noir-emerald/90 text-obsidian border border-noir-emerald shadow-[0_0_18px_rgba(16,185,129,0.32)] hover:bg-noir-emerald hover:shadow-[0_0_24px_rgba(16,185,129,0.5)]',
  // Amber (Auto-Heal / Lock / Primary Tactical)
  yellow:
    'bg-noir-amber/95 text-obsidian border border-amber-300/80 shadow-[0_0_18px_rgba(245,158,11,0.32)] hover:bg-amber-400 hover:shadow-[0_0_24px_rgba(245,158,11,0.5)]',
  // Neon Cyan (Field Agent / Primary Intel CTA)
  blue: 'bg-neon-cyan/95 text-obsidian border border-cyan-200/80 shadow-[0_0_20px_rgba(0,240,255,0.34)] hover:bg-cyan-300 hover:shadow-[0_0_28px_rgba(0,240,255,0.56)]',
  // Frosted Glass Secondary
  white:
    'bg-noir-surface/80 text-slate-100 border border-slate-400/30 hover:border-neon-cyan/60 hover:text-neon-cyan hover:shadow-[0_0_14px_rgba(0,240,255,0.2)]',
  // Deep Crimson Ghost / Classified
  burgundy:
    'bg-[#220B17]/90 text-rose-200 border border-blood-crimson/50 hover:border-blood-crimson hover:bg-blood-crimson/25 hover:shadow-[0_0_18px_rgba(255,42,95,0.3)]',
  // Subtle Outline Ghost
  ghost:
    'bg-transparent text-slate-300 border border-slate-600/40 hover:border-slate-300/60 hover:text-white',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-[11px] rounded-xl',
  md: 'px-4 py-2.5 text-xs rounded-xl',
  lg: 'px-5 py-3 text-sm rounded-2xl',
};

export const ChunkyButton: React.FC<ChunkyButtonProps> = ({
  variant = 'blue',
  size = 'md',
  className = '',
  children,
  disabled,
  ...rest
}) => {
  const reduced = useReducedMotion();

  return (
    <motion.button
      whileHover={!disabled && !reduced ? { y: -1, scale: 1.01 } : undefined}
      whileTap={!disabled && !reduced ? { scale: 0.97 } : undefined}
      transition={{ type: 'spring', stiffness: 460, damping: 28 }}
      disabled={disabled}
      className={`font-display font-bold tracking-wide uppercase backdrop-blur-md transition-all inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
};
