import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { AvatarConfig, AvatarHair, AvatarMood, AvatarOutfit, AvatarAccessory } from '../../types/ui';

const SKINS = ['#F5D0B5', '#E8B896', '#D49A6A', '#C07D52', '#8F5936', '#FCE4D4'];
const HAIR_COLORS = ['#1C1917', '#3B2820', '#5C3A21', '#8C3B2B', '#23304A', '#6D4C7D', '#D9A05B'];
const OUTFIT_COLORS = ['#2EC4B6', '#E76F51', '#3B5998', '#E9C46A', '#9B5DE5', '#2A9D8F', '#E63956', '#4A5568'];
const ACCENT_COLORS = ['#F4A261', '#E9C46A', '#4CC9D6', '#FF758F', '#34D399', '#F8FAFC'];
const HAIR_STYLES: AvatarHair[] = ['short', 'wavy', 'spiky', 'bun', 'bob', 'curly'];
const OUTFITS: AvatarOutfit[] = ['puffer', 'trench', 'hoodie', 'varsity', 'sweater', 'cape'];
const ACCESSORIES: AvatarAccessory[] = ['none', 'beanie', 'headphones', 'scarf', 'beret', 'glasses'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministically derives a rich expressive mini-me avatar from a player's codename/outfit tag. */
export function buildAvatarFromSeed(seed: string, outfitHint = ''): AvatarConfig {
  const h = hashString(seed || 'Agent');
  const lower = outfitHint.toLowerCase();

  let outfit: AvatarOutfit = OUTFITS[h % OUTFITS.length];
  if (lower.includes('trench') || lower.includes('coat')) outfit = 'trench';
  else if (lower.includes('hoodie')) outfit = 'hoodie';
  else if (lower.includes('puffer') || lower.includes('parka')) outfit = 'puffer';
  else if (lower.includes('varsity') || lower.includes('bomber')) outfit = 'varsity';
  else if (lower.includes('sweater') || lower.includes('cardigan') || lower.includes('knit')) outfit = 'sweater';
  else if (lower.includes('cape') || lower.includes('flannel')) outfit = 'cape';

  let accessory: AvatarAccessory = ACCESSORIES[(h >> 5) % ACCESSORIES.length];
  if (lower.includes('beanie')) accessory = 'beanie';
  else if (lower.includes('headphone')) accessory = 'headphones';
  else if (lower.includes('scarf')) accessory = 'scarf';
  else if (lower.includes('beret')) accessory = 'beret';

  const glasses = lower.includes('glass') || lower.includes('spec') || ((h >> 9) % 3 === 0);

  return {
    skin: SKINS[h % SKINS.length],
    hairColor: HAIR_COLORS[(h >> 3) % HAIR_COLORS.length],
    hairStyle: HAIR_STYLES[(h >> 4) % HAIR_STYLES.length],
    outfit,
    outfitColor: OUTFIT_COLORS[(h >> 6) % OUTFIT_COLORS.length],
    accentColor: ACCENT_COLORS[(h >> 8) % ACCENT_COLORS.length],
    accessory,
    glasses,
    mood: 'calm',
  };
}

export const AVATAR_PRESETS = { SKINS, HAIR_COLORS, OUTFIT_COLORS, ACCENT_COLORS, HAIR_STYLES, OUTFITS, ACCESSORIES };

interface AgentAvatarProps {
  config: AvatarConfig;
  size?: number;
  mood?: AvatarMood;
  label?: string;
  isImpostor?: boolean;
  highlight?: boolean;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}

export const AgentAvatar: React.FC<AgentAvatarProps> = ({
  config,
  size = 64,
  mood,
  label,
  isImpostor = false,
  highlight = false,
  className = '',
  interactive = false,
  onClick,
}) => {
  const reduced = useReducedMotion();
  const activeMood = isImpostor ? 'impostor' : mood || config.mood || 'calm';
  const mainOutfit = isImpostor ? '#4A1221' : config.outfitColor;
  const trim = isImpostor ? '#E63956' : config.accentColor;

  const Wrapper = interactive ? motion.button : motion.div;

  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      whileHover={!reduced && interactive ? { y: -3, scale: 1.05 } : undefined}
      whileTap={!reduced && interactive ? { scale: 0.96 } : undefined}
      animate={
        reduced
          ? undefined
          : activeMood === 'celebrate'
          ? { y: [0, -7, 0], rotate: [0, -3, 3, 0] }
          : activeMood === 'impostor'
          ? { y: [0, -2, 0] }
          : { y: [0, -2.5, 0] }
      }
      transition={{
        duration: activeMood === 'celebrate' ? 0.9 : 3.2,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={`inline-flex flex-col items-center select-none ${interactive ? 'cursor-pointer' : ''} ${className}`}
    >
      <div
        className="relative flex items-center justify-center rounded-2xl"
        style={{
          width: size,
          height: size,
          filter: highlight
            ? 'drop-shadow(0 6px 14px rgba(76, 201, 214, 0.42))'
            : isImpostor
            ? 'drop-shadow(0 6px 16px rgba(230, 57, 86, 0.48))'
            : 'drop-shadow(0 5px 10px rgba(0, 0, 0, 0.4))',
        }}
      >
        <svg viewBox="0 0 80 92" className="w-full h-full overflow-visible">
          {/* Ground shadow */}
          <ellipse cx="40" cy="86" rx="22" ry="4.5" fill="rgba(0,0,0,0.34)" />

          {/* Back hair for bob/wavy/curly */}
          {config.hairStyle === 'bob' && (
            <path d="M21 30c0-14 38-14 38 0l2 19H19l2-19z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'bun' && (
            <circle cx="40" cy="11" r="8" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'curly' && (
            <g fill={config.hairColor} stroke="#141115" strokeWidth="2">
              <circle cx="23" cy="24" r="8" />
              <circle cx="57" cy="24" r="8" />
              <circle cx="31" cy="16" r="8" />
              <circle cx="49" cy="16" r="8" />
            </g>
          )}

          {/* Outfit body */}
          <path
            d={
              config.outfit === 'cape'
                ? 'M16 84 L22 50 Q40 44 58 50 L64 84 Z'
                : config.outfit === 'trench'
                ? 'M20 84 L23 50 Q40 45 57 50 L60 84 Z'
                : 'M22 82 Q21 54 27 50 Q40 46 53 50 Q59 54 58 82 Z'
            }
            fill={mainOutfit}
            stroke="#141115"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Outfit detail lines */}
          {config.outfit === 'puffer' && (
            <g stroke="#141115" strokeWidth="1.5" opacity="0.55">
              <line x1="23" y1="60" x2="57" y2="60" />
              <line x1="22" y1="69" x2="58" y2="69" />
              <line x1="40" y1="49" x2="40" y2="82" />
            </g>
          )}
          {config.outfit === 'hoodie' && (
            <g>
              <path d="M31 50 Q40 58 49 50" fill="none" stroke="#141115" strokeWidth="2" />
              <line x1="35" y1="54" x2="35" y2="64" stroke={trim} strokeWidth="2.2" strokeLinecap="round" />
              <line x1="45" y1="54" x2="45" y2="64" stroke={trim} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
          {config.outfit === 'varsity' && (
            <g>
              <path d="M23 52 L28 52 L25 78 L20 78 Z" fill={trim} stroke="#141115" strokeWidth="1.8" />
              <path d="M57 52 L52 52 L55 78 L60 78 Z" fill={trim} stroke="#141115" strokeWidth="1.8" />
              <circle cx="33" cy="60" r="3.2" fill={trim} />
            </g>
          )}
          {config.outfit === 'trench' && (
            <g>
              <path d="M33 50 L40 62 L47 50" fill="none" stroke={trim} strokeWidth="2.5" />
              <rect x="22" y="65" width="36" height="4.5" rx="2" fill={trim} stroke="#141115" strokeWidth="1.6" />
            </g>
          )}

          {/* Scarf accessory */}
          {config.accessory === 'scarf' && (
            <g>
              <rect x="25" y="45" width="30" height="8.5" rx="4" fill={trim} stroke="#141115" strokeWidth="2" />
              <path d="M45 51 L51 67 L43 68 L39 52 Z" fill={trim} stroke="#141115" strokeWidth="2" strokeLinejoin="round" />
            </g>
          )}

          {/* Head */}
          <ellipse cx="40" cy="31" rx="16.5" ry="17.5" fill={config.skin} stroke="#141115" strokeWidth="2.4" />

          {/* Cheek blush */}
          {!isImpostor && (
            <>
              <ellipse cx="30" cy="36" rx="3" ry="1.8" fill="#E76F51" opacity="0.35" />
              <ellipse cx="50" cy="36" rx="3" ry="1.8" fill="#E76F51" opacity="0.35" />
            </>
          )}

          {/* Front Hair */}
          {config.hairStyle === 'short' && (
            <path d="M23 28 Q24 12 40 12 Q56 12 57 28 Q50 20 40 22 Q30 20 23 28 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'spiky' && (
            <path d="M22 28 L25 14 L32 20 L38 9 L45 19 L52 12 L58 27 Q49 20 40 22 Q31 20 22 28 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" strokeLinejoin="round" />
          )}
          {config.hairStyle === 'wavy' && (
            <path d="M22 29 Q24 11 40 12 Q56 11 58 29 Q51 22 45 25 Q39 19 32 24 Q26 22 22 29 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'bun' && (
            <path d="M24 26 Q28 14 40 14 Q52 14 56 26 Q47 21 40 22 Q33 21 24 26 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'bob' && (
            <path d="M22 26 Q27 12 40 12 Q53 12 58 26 Q47 22 40 22 Q31 22 22 26 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.hairStyle === 'curly' && (
            <path d="M24 25 Q32 16 40 18 Q48 16 56 25 Q48 21 40 22 Q32 21 24 25 Z" fill={config.hairColor} stroke="#141115" strokeWidth="2" />
          )}

          {/* Beanie / Beret / Headphones */}
          {config.accessory === 'beanie' && (
            <g>
              <path d="M22 23 Q24 6 40 6 Q56 6 58 23 Z" fill={trim} stroke="#141115" strokeWidth="2.2" />
              <rect x="21" y="19" width="38" height="7" rx="3.5" fill={mainOutfit} stroke="#141115" strokeWidth="2" />
              <circle cx="40" cy="5" r="4" fill={trim} stroke="#141115" strokeWidth="1.8" />
            </g>
          )}
          {config.accessory === 'beret' && (
            <ellipse cx="42" cy="14" rx="19" ry="7" transform="rotate(-10 42 14)" fill={trim} stroke="#141115" strokeWidth="2.2" />
          )}
          {config.accessory === 'headphones' && (
            <g>
              <path d="M22 30 Q22 8 40 8 Q58 8 58 30" fill="none" stroke={trim} strokeWidth="4" strokeLinecap="round" />
              <rect x="17" y="26" width="7" height="13" rx="3.5" fill={trim} stroke="#141115" strokeWidth="2" />
              <rect x="56" y="26" width="7" height="13" rx="3.5" fill={trim} stroke="#141115" strokeWidth="2" />
            </g>
          )}

          {/* Impostor Masquerade Mask OR Normal Eyes/Expression */}
          {isImpostor ? (
            <g>
              <path
                d="M23 28 Q32 24 40 28 Q48 24 57 28 L55 38 Q48 40 40 35 Q32 40 25 38 Z"
                fill="#1C0B13"
                stroke="#E63956"
                strokeWidth="2.2"
              />
              <path d="M29 31 L36 33 L30 35 Z" fill="#FF4D6D" />
              <path d="M51 31 L44 33 L50 35 Z" fill="#FF4D6D" />
            </g>
          ) : (
            <g>
              {/* Eyes */}
              <circle cx="34" cy="31.5" r="2.3" fill="#18141A" />
              <circle cx="46" cy="31.5" r="2.3" fill="#18141A" />
              <circle cx="34.7" cy="30.8" r="0.8" fill="#FFFFFF" />
              <circle cx="46.7" cy="30.8" r="0.8" fill="#FFFFFF" />

              {/* Eyebrows / Mouth by mood */}
              {activeMood === 'suspicious' && (
                <g stroke="#18141A" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="30" y1="26" x2="37" y2="27.5" />
                  <line x1="43" y1="27.5" x2="50" y2="25.5" />
                  <line x1="36" y1="40" x2="44" y2="39.2" />
                </g>
              )}
              {(activeMood === 'happy' || activeMood === 'celebrate') && (
                <path d="M34 39 Q40 44.5 46 39" fill="none" stroke="#18141A" strokeWidth="2.2" strokeLinecap="round" />
              )}
              {activeMood === 'calm' && (
                <path d="M35.5 39.5 Q40 42.5 44.5 39.5" fill="none" stroke="#18141A" strokeWidth="2" strokeLinecap="round" />
              )}
              {activeMood === 'curious' && (
                <circle cx="40" cy="40.5" r="2.3" fill="none" stroke="#18141A" strokeWidth="2" />
              )}

              {/* Glasses */}
              {config.glasses && (
                <g fill="rgba(255,255,255,0.12)" stroke="#18141A" strokeWidth="1.8">
                  <circle cx="34" cy="31.5" r="5" />
                  <circle cx="46" cy="31.5" r="5" />
                  <line x1="39" y1="31.5" x2="41" y2="31.5" />
                </g>
              )}
            </g>
          )}
        </svg>
      </div>

      {label && (
        <span
          className={`mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-display font-bold leading-none max-w-[92px] truncate border ${
            isImpostor
              ? 'bg-[#36111B]/95 text-[#FFD6DF] border-[#E63956]/70'
              : highlight
              ? 'bg-[#122634]/95 text-[#B8F2FA] border-[#4CC9D6]/70'
              : 'bg-[#171E2E]/90 text-[#F8F1E5] border-[#F4A261]/30'
          }`}
        >
          {label}
        </span>
      )}
    </Wrapper>
  );
};
