import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  LogOut,
  RotateCcw,
  Share2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { SpyArtifact3D } from '../components/fx/SpyArtifact3D';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { ENDGAME_HEADLINES, pickRandom } from '../data/copy';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { DeclassifiedResponse } from '../types/game';

function buildSocialHref(handle: string): string {
  const clean = handle.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.includes('linkedin.com')) return `https://${clean.replace(/^@/, '')}`;
  return `https://instagram.com/${clean.replace(/^@/, '')}`;
}

export const DeclassifiedPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, resetSession } = useGame();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [data, setData] = useState<DeclassifiedResponse | null>(state.declassified);
  const [shattered, setShattered] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.getDeclassified(roomCode, state.playerId || 'player_you');
        if (active) setData(res);
      } catch {
        // Keep last state
      }
    };
    void load();
    const timer = window.setTimeout(() => {
      setShattered(true);
      soundEngine.playCelebration();
    }, 650);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [roomCode, state.playerId]);

  const impostorIds = (data?.impostors || []).map((i) => i.player_id);
  const guessedRight =
    state.lastVotedIds.length > 0 && state.lastVotedIds.some((id) => impostorIds.includes(id));

  const headlinePool = data?.agents_won
    ? ENDGAME_HEADLINES[state.eventCategory].win
    : ENDGAME_HEADLINES[state.eventCategory].lose;
  const headline = pickRandom(headlinePool, roomCode.length);

  const handleShare = async () => {
    const text = `Just played PAIR AFFAIR (${state.eventSubLabel})! ${headline} Unlocked ${data?.my_mutual_matches.length || 0} mutual matches.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'PAIR AFFAIR', text, url: window.location.origin });
      } else {
        await navigator.clipboard.writeText(text);
        notify('Result copied — ready to drop in your story!', { tone: 'info' });
      }
    } catch {
      // User cancelled share
    }
  };

  return (
    <FestiveShell scene="finale" moodOverride="celebrate" scrollMode="page">
      <ConfettiBurst active={shattered} />

      <div className="space-y-3.5 pb-6">
        {/* Grand Movie Finale Reveal Card */}
        <section
          className="rounded-[28px] p-5 text-center relative overflow-hidden"
          style={{
            background: `linear-gradient(160deg, ${theme.surface} 0%, #24131E 100%)`,
            border: `1.5px solid ${theme.accent}`,
          }}
        >
          <div className="flex flex-col items-center">
            <SpyArtifact3D variant="shatter" shattered={shattered} size={148} />
            {shattered && (
              <motion.span
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ backgroundColor: theme.accent, color: '#0E1726' }}
              >
                <Trophy className="w-3.5 h-3.5" />
                {data?.agents_won ? 'Impostors Unmasked!' : 'Impostors Escaped!'}
              </motion.span>
            )}
          </div>

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#FFF8EB] mt-3 leading-tight">
            {headline}
          </h1>

          {/* Suspicion Verdict */}
          {state.lastVotedIds.length > 0 && (
            <div
              className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold ${
                guessedRight
                  ? 'bg-[#34D399]/20 text-[#A7F3D0] border border-[#34D399]/50'
                  : 'bg-[#E63956]/20 text-[#FFD6DF] border border-[#E63956]/50'
              }`}
            >
              {guessedRight ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
              {guessedRight ? 'Your Vote Caught an Impostor!' : 'You Were Fooled This Time'}
            </div>
          )}

          {/* Unmasked Impostors */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(data?.impostors || []).map((imp) => (
              <div
                key={imp.player_id}
                className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#36111D] border border-[#E63956]/60"
              >
                <AgentAvatar config={buildAvatarFromSeed(imp.codename, imp.outfit_tag)} size={32} isImpostor />
                <div className="text-left">
                  <p className="font-display font-bold text-xs text-white leading-none">{imp.codename}</p>
                  <p className="text-[9px] font-mono text-[#FFB3C1]">{imp.outfit_tag}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Personal Stats Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-black/30 p-2">
              <p className="font-mono font-extrabold text-lg text-[#4CC9D6]">{state.handshakesCompleted}</p>
              <p className="text-[9px] font-mono uppercase text-[#C5BBA8]">Handshakes</p>
            </div>
            <div className="rounded-xl bg-black/30 p-2">
              <p className="font-mono font-extrabold text-lg text-[#F4A261]">{state.clues.length}</p>
              <p className="text-[9px] font-mono uppercase text-[#C5BBA8]">Clues</p>
            </div>
            <div className="rounded-xl bg-black/30 p-2">
              <p className="font-mono font-extrabold text-lg text-[#34D399]">{data?.my_mutual_matches.length || 0}</p>
              <p className="text-[9px] font-mono uppercase text-[#C5BBA8]">Mutual</p>
            </div>
          </div>
        </section>

        {/* Mutual Keep Signal Match Cards (AWS Cedar Authorized Only) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-[#34D399]">
              <HeartHandshake className="w-4 h-4" /> Mutual Connections Unlocked
            </span>
            <span className="font-mono text-[10px] text-[#C5BBA8]">AWS Cedar Verified</span>
          </div>

          {(data?.my_mutual_matches || []).length === 0 ? (
            <div className="rounded-2xl p-4 text-center text-xs font-mono text-[#C5BBA8]" style={{ backgroundColor: theme.surface }}>
              No mutual Keep Signal matches unlocked yet — complete a handshake next round!
            </div>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory no-scrollbar">
              {data!.my_mutual_matches.map((match) => (
                <article
                  key={match.player_id}
                  className="min-w-[85%] snap-center rounded-3xl p-4 space-y-3"
                  style={{
                    backgroundColor: '#152623',
                    border: '1px solid rgba(52,211,153,0.45)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AgentAvatar config={buildAvatarFromSeed(match.codename, match.outfit_tag)} size={50} mood="celebrate" highlight />
                      <div className="min-w-0">
                        <span className="text-[9px] font-mono uppercase text-[#4CC9D6] font-bold block">
                          {match.codename}
                        </span>
                        <h2 className="font-display font-bold text-lg text-white leading-tight truncate">
                          {match.real_name}
                        </h2>
                        <p className="text-[10px] font-mono text-[#C5BBA8] truncate">{match.outfit_tag}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-[#E9C46A]/20 border border-[#E9C46A]/55 text-[#FDE68A] font-mono font-bold text-sm shrink-0">
                      {match.synergy_pct}%
                    </span>
                  </div>

                  {match.shared_vibe && (
                    <p className="text-[11px] text-[#E6FAF4] bg-black/30 rounded-xl px-3 py-2">
                      {match.shared_vibe}
                    </p>
                  )}

                  <a
                    href={buildSocialHref(match.social_handle)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-[#34D399] text-[#0E1726] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    {match.social_handle} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Share / Replay / Leave */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="py-2.5 rounded-xl bg-white/10 border border-white/15 font-display font-bold text-xs inline-flex items-center justify-center gap-1"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
          <button
            type="button"
            onClick={() => navigate(`/join/${roomCode}`)}
            className="py-2.5 rounded-xl font-display font-bold text-xs inline-flex items-center justify-center gap-1"
            style={{ backgroundColor: theme.secondary, color: '#0E1726' }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Replay
          </button>
          <button
            type="button"
            onClick={() => {
              resetSession();
              navigate('/');
            }}
            className="py-2.5 rounded-xl bg-[#36111D] border border-[#E63956]/50 text-[#FFD6DF] font-display font-bold text-xs inline-flex items-center justify-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Leave
          </button>
        </div>
      </div>
    </FestiveShell>
  );
};
