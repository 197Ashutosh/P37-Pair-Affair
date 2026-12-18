import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';

type ButtonVariant = 'red' | 'green' | 'yellow' | 'blue' | 'white' | 'burgundy';

interface ChunkyButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  red: 'bg-festive-red text-white hover:bg-[#dc2630]',
  green: 'bg-christmas-green text-white hover:bg-[#219549]',
  yellow: 'bg-sunshine-yellow text-ink hover:bg-[#f5c732]',
  blue: 'bg-sky-blue text-ink hover:bg-[#41b7de]',
  white: 'bg-white text-ink hover:bg-cream',
  burgundy: 'bg-deep-burgundy text-white hover:bg-[#571d32]',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs rounded-xl',
  md: 'px-5 py-3 text-sm rounded-2xl',
  lg: 'px-6 py-4 text-base rounded-2xl',
};

export const ChunkyButton: React.FC<ChunkyButtonProps> = ({
  variant = 'yellow',
  size = 'md',
  className = '',
  children,
  disabled,
  ...rest
}) => {
  const reduced = useReducedMotion();

  return (
    <motion.button
      whileHover={!disabled && !reduced ? { y: -2, scale: 1.01 } : undefined}
      whileTap={!disabled && !reduced ? { x: 2, y: 2, boxShadow: '1px 1px 0px #171717' } : undefined}
      transition={{ type: 'spring', stiffness: 450, damping: 26 }}
      disabled={disabled}
      className={`font-display font-extrabold tracking-tight border-[2.5px] border-ink shadow-poster transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
};
