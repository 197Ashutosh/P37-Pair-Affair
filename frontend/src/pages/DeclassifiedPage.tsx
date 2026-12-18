import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, HeartHandshake, RotateCcw, Sparkles, Theater, Trophy } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { DiscoBallProp, PosterDivider } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';
import type { DeclassifiedResponse } from '../types/game';

function buildSocialHref(handle: string): string {
  const clean = handle.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.includes('linkedin.com')) return `https://${clean.replace(/^@/, '')}`;
  const username = clean.replace(/^@/, '');
  return `https://instagram.com/${username}`;
}

export const DeclassifiedPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state } = useGame();

  const [data, setData] = useState<DeclassifiedResponse | null>(state.declassified);
  const [shattered, setShattered] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.getDeclassified(roomCode, state.playerId);
        if (active) setData(res);
      } catch {
        // Fallback if backend not ready
      }
    };
    void load();
    const timer = window.setTimeout(() => setShattered(true), 550);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [roomCode, state.playerId]);

  return (
    <FestiveShell scene="finale">
      <ConfettiBurst active={shattered} />

      <div className="space-y-5 pt-2">
        {/* Mask Shatter Hero Reveal */}
        <div className="relative bg-white poster-outline-lg rounded-[30px] p-6 text-center overflow-hidden">
          <div className="flex justify-center mb-2">
            <DiscoBallProp size={62} />
          </div>

          {/* Animated Shattering Crimson Mask */}
          <div className="relative h-20 flex items-center justify-center my-2">
            <motion.div
              animate={shattered ? { x: -46, y: -12, rotate: -26, opacity: 0.2 } : { x: 0, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 14 }}
              className="absolute"
            >
              <div className="w-14 h-14 rounded-l-full bg-festive-red border-[3px] border-ink flex items-center justify-center">
                <Theater className="w-7 h-7 text-white" />
              </div>
            </motion.div>

            <motion.div
              animate={shattered ? { x: 46, y: 10, rotate: 28, opacity: 0.2 } : { x: 0, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 14 }}
              className="absolute"
            >
              <div className="w-14 h-14 rounded-r-full bg-festive-red border-[3px] border-ink flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-sunshine-yellow" />
              </div>
            </motion.div>

            {shattered && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative z-10 px-4 py-2 rounded-2xl bg-sunshine-yellow border-[2.5px] border-ink shadow-poster font-display font-extrabold text-sm sm:text-base flex items-center gap-2"
              >
                <Trophy className="w-5 h-5 text-festive-red" />
                {data?.agents_won ? 'IMPOSTORS UNMASKED!' : 'IMPOSTORS ESCAPED!'}
              </motion.div>
            )}
          </div>

          <h1 className="poster-title text-festive-red text-3xl sm:text-4xl mt-1">
            DECLASSIFIED!
          </h1>

          {/* Real Impostors List */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(data?.impostors || []).map((imp) => (
              <span
                key={imp.player_id}
                className="px-3.5 py-1.5 rounded-2xl bg-festive-red text-white border-2 border-ink shadow-poster-sm text-xs font-display font-extrabold"
              >
                🎭 {imp.codename} ({imp.outfit_tag})
              </span>
            ))}
          </div>
        </div>

        <PosterDivider label="MUTUAL KEEP SIGNAL MATCHES" />

        {/* Swipeable / Interactive Mutual Match Keepsake Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold px-1">
            <span className="flex items-center gap-1.5 text-christmas-green font-display font-extrabold text-sm">
              <HeartHandshake className="w-4 h-4" /> AWS Cedar Unlocked Socials
            </span>
            <span className="font-mono text-deep-burgundy">
              {data?.my_mutual_matches.length || 0} MUTUAL PAIRS
            </span>
          </div>

          {(data?.my_mutual_matches || []).length === 0 ? (
            <div className="bg-white poster-outline rounded-2xl p-5 text-center text-sm font-semibold">
              No mutual Keep Signal pairs unlocked yet—complete a handshake puzzle first!
            </div>
          ) : (
            <div className="flex gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory no-scrollbar">
              {data!.my_mutual_matches.map((match) => (
                <div key={match.player_id} className="min-w-[85%] sm:min-w-[74%] snap-center">
                  <TiltCard3D maxTilt={6}>
                    <article className="bg-christmas-green text-white poster-outline-lg rounded-[26px] p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-ink border-2 border-ink font-mono font-bold text-[11px] mb-1">
                            {match.codename}
                          </span>
                          <h2 className="font-display font-extrabold text-2xl leading-tight">
                            {match.real_name}
                          </h2>
                          <p className="text-xs font-medium text-cream/90">{match.outfit_tag}</p>
                        </div>

                        <div className="px-3 py-2 rounded-2xl bg-sunshine-yellow text-ink border-2 border-ink shadow-poster-sm text-center shrink-0">
                          <span className="font-display font-extrabold text-xl leading-none block">
                            {match.synergy_pct}%
                          </span>
                          <span className="text-[10px] font-mono font-bold">SYNERGY</span>
                        </div>
                      </div>

                      {match.shared_vibe && (
                        <p className="text-xs font-semibold bg-ink/20 border border-white/30 rounded-xl px-3 py-2">
                          ✨ {match.shared_vibe}
                        </p>
                      )}

                      <a
                        href={buildSocialHref(match.social_handle)}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white text-ink border-2 border-ink shadow-poster-sm font-display font-extrabold text-sm hover:bg-sunshine-yellow transition-colors"
                      >
                        {match.social_handle} <ExternalLink className="w-4 h-4" />
                      </a>
                    </article>
                  </TiltCard3D>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <ChunkyButton variant="yellow" onClick={() => navigate(`/host/${roomCode}`)}>
            View Host War-Room
          </ChunkyButton>
          <ChunkyButton variant="white" onClick={() => navigate('/')}>
            <RotateCcw className="w-4 h-4" /> Play Another Party
          </ChunkyButton>
        </div>
      </div>
    </FestiveShell>
  );
};
