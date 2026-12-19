import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, QrCode, Search, Sparkles, Theater, Users } from 'lucide-react';
import { AgentAvatar, buildAvatarFromSeed } from '../avatar/AgentAvatar';
import type { ThemeSpec } from '../../types/ui';

export interface HQPlayerDot {
  id: string;
  codename: string;
  outfit_tag?: string;
  role?: 'AGENT' | 'IMPOSTOR';
  status?: 'ACTIVE' | 'DROPPED';
  isMe?: boolean;
}

interface HQMapEdge {
  source: string;
  target: string;
  status?: 'ASSIGNED' | 'HANDSHAKED' | 'HEALED';
  ml_score?: number;
}

export type HQZoneId = 'portal' | 'lounge' | 'clues' | 'scanner' | 'stage';

interface SocialHQMapProps {
  players: HQPlayerDot[];
  edges?: HQMapEdge[];
  theme: ThemeSpec;
  showImpostors?: boolean;
  onSelectZone?: (zone: HQZoneId) => void;
  onSelectPlayer?: (player: HQPlayerDot) => void;
  compact?: boolean;
}

const ZONE_POSITIONS: Record<HQZoneId, { x: number; y: number; label: string; icon: React.ReactNode }> = {
  portal: { x: 18, y: 27, label: 'QR Portal', icon: <QrCode className="w-3 h-3" /> },
  lounge: { x: 24, y: 66, label: 'Bonfire Lounge', icon: <Flame className="w-3 h-3" /> },
  clues: { x: 52, y: 34, label: 'Clue Board', icon: <Search className="w-3 h-3" /> },
  scanner: { x: 78, y: 62, label: 'Scan Deck', icon: <Sparkles className="w-3 h-3" /> },
  stage: { x: 52, y: 80, label: 'Reveal Stage', icon: <Users className="w-3 h-3" /> },
};

/**
 * Optimized 2.5D isometric-inspired social headquarters (inspired by the 6-step winter HQ illustration).
 * Smooth on ordinary smartphones without requiring heavy WebGL shaders.
 */
export const SocialHQMap: React.FC<SocialHQMapProps> = ({
  players,
  edges = [],
  theme,
  showImpostors = false,
  onSelectZone,
  onSelectPlayer,
  compact = false,
}) => {
  const reduced = useReducedMotion();

  // Deterministically spread players cleanly away from zone badges
  const placedPlayers = useMemo(() => {
    const anchors = [
      { x: 34, y: 20 }, { x: 68, y: 22 }, { x: 14, y: 45 }, { x: 86, y: 44 },
      { x: 36, y: 50 }, { x: 66, y: 48 }, { x: 18, y: 82 }, { x: 82, y: 82 },
      { x: 36, y: 72 }, { x: 68, y: 72 },
    ];
    return players.slice(0, compact ? 8 : 10).map((p, idx) => {
      const a = anchors[idx % anchors.length];
      return {
        ...p,
        x: p.isMe ? 50 : a.x,
        y: p.isMe ? 56 : a.y,
      };
    });
  }, [players, compact]);

  const posMap = useMemo(() => {
    const m = new Map<string, { x: number; y: number }>();
    placedPlayers.forEach((p) => m.set(p.id, { x: p.x, y: p.y }));
    return m;
  }, [placedPlayers]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[26px] border select-none ${
        compact ? 'h-[260px]' : 'h-[330px] sm:h-[360px]'
      }`}
      style={{
        borderColor: theme.border,
        background: `linear-gradient(155deg, ${theme.bgTop} 0%, ${theme.bgBase} 52%, ${theme.bgBottom} 100%)`,
        boxShadow: 'inset 0 2px 30px rgba(0,0,0,0.45), 0 18px 40px rgba(0,0,0,0.38)',
      }}
    >
      {/* 2.5D Isometric Architectural Floor Decks */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        {/* Upper Rooftop Deck */}
        <polygon
          points="8,36 50,12 92,36 50,58"
          fill="rgba(46, 56, 72, 0.72)"
          stroke="rgba(244, 162, 97, 0.35)"
          strokeWidth="0.6"
        />
        {/* Lower Warm Brick Courtyard */}
        <polygon
          points="6,64 50,42 94,64 50,92"
          fill="rgba(58, 38, 36, 0.72)"
          stroke="rgba(233, 196, 106, 0.28)"
          strokeWidth="0.6"
        />
        {/* Warm glow around bonfire lounge */}
        <circle cx="24" cy="66" r="14" fill={theme.secondary} opacity="0.18" />
        {/* Cool glow around scan deck */}
        <circle cx="78" cy="62" r="12" fill={theme.primary} opacity="0.18" />
        {/* Reveal spotlight stage */}
        <ellipse cx="52" cy="80" rx="16" ry="7" fill={theme.accent} opacity="0.14" stroke={theme.accent} strokeWidth="0.4" />

        {/* Live Animated Matchmaking Edges */}
        {edges.slice(0, 14).map((edge, idx) => {
          const s = posMap.get(edge.source);
          const t = posMap.get(edge.target);
          if (!s || !t) return null;
          const color =
            edge.status === 'HEALED'
              ? '#E9C46A'
              : edge.status === 'HANDSHAKED'
              ? theme.success
              : theme.primary;
          return (
            <g key={`${edge.source}-${edge.target}-${idx}`}>
              <line
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={color}
                strokeWidth={edge.status === 'HEALED' ? 0.9 : 0.55}
                strokeOpacity={edge.status === 'HANDSHAKED' ? 0.85 : 0.52}
                strokeDasharray={edge.status === 'ASSIGNED' ? '1.8 1.5' : undefined}
              />
              {!reduced && (
                <circle r="0.9" fill={color}>
                  <animateMotion
                    dur={`${2.6 + (idx % 3) * 0.7}s`}
                    repeatCount="indefinite"
                    path={`M${s.x},${s.y} L${t.x},${t.y}`}
                  />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {/* Clickable Interactive Rooms / Stations */}
      {(Object.keys(ZONE_POSITIONS) as HQZoneId[]).map((zoneId) => {
        const z = ZONE_POSITIONS[zoneId];
        return (
          <button
            key={zoneId}
            type="button"
            onClick={() => onSelectZone?.(zoneId)}
            style={{ left: `${z.x}%`, top: `${z.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#121622]/85 border border-white/20 text-[9px] font-mono font-bold uppercase tracking-wider text-[#F8F1E5] hover:border-[#E9C46A] hover:scale-105 transition-all shadow-lg whitespace-nowrap"
          >
            <span style={{ color: zoneId === 'lounge' ? theme.secondary : zoneId === 'stage' ? theme.accent : theme.primary }}>
              {z.icon}
            </span>
            {z.label}
          </button>
        );
      })}

      {/* Impostor Shadow Silhouette Hint Badge */}
      {showImpostors && (
        <div className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3A111D]/90 border border-[#E63956]/70 text-[#FFD6DF] text-[9px] font-mono font-bold uppercase">
          <Theater className="w-3 h-3" /> Impostor View
        </div>
      )}

      {/* Living Mini-Me Avatars inside HQ */}
      {placedPlayers.map((p) => {
        const isImp = showImpostors && p.role === 'IMPOSTOR';
        const avatar = buildAvatarFromSeed(p.codename, p.outfit_tag || '');
        return (
          <motion.div
            key={p.id}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: p.status === 'DROPPED' ? 0.35 : 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${p.isMe ? 'z-20' : 'z-10'}`}
          >
            <AgentAvatar
              config={avatar}
              size={p.isMe ? 46 : compact ? 32 : 34}
              label={p.isMe ? `★ ${p.codename}` : undefined}
              isImpostor={isImp}
              highlight={p.isMe}
              interactive={Boolean(onSelectPlayer)}
              onClick={() => onSelectPlayer?.(p)}
            />
          </motion.div>
        );
      })}
    </div>
  );
};
