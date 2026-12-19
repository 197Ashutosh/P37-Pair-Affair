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
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { ENDGAME_HEADLINES, pickRandom } from '../data/copy';
import { CityWorld3D } from '../game/CityWorld3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';
import type { DeclassifiedResponse } from '../types/game';

function buildSocialHref(handle: string): string {
  const clean = handle.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.includes('linkedin.com')) return `https://${clean.replace(/^@/, '')}`;
  return `https://instagram.com/${clean.replace(/^@/, '')}`;
}

/** Grand Reveal Stage 3D Finale — celebrates on the live sunlit stage island! */
export const DeclassifiedPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, resetSession } = useGame();
  const { notify } = useToast();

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
    }, 550);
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
    const text = `Just explored PAIR AFFAIR (${state.eventSubLabel})! ${headline} Unlocked ${data?.my_mutual_matches.length || 0} mutual matches.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'PAIR AFFAIR', text, url: window.location.origin });
      } else {
        await navigator.clipboard.writeText(text);
        notify('Result copied — ready to share!', { tone: 'info' });
      }
    } catch {
      // ignore cancel
    }
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-y-auto overflow-x-hidden">
      {/* LIVE 3D GRAND REVEAL PLAZA BACKGROUND */}
      <CityWorld3D
        mode="reveal"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
        screenHeadline={data?.agents_won ? 'IMPOSTORS CAUGHT' : 'CASE CLOSED'}
      />
      <ConfettiBurst active={shattered} />

      <div className="relative z-20 max-w-md mx-auto px-3 py-5 space-y-3.5">
        <motion.section
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="game-panel rounded-[30px] p-5 text-center space-y-3"
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFD166] border-2 border-[#4A2C18] text-xs font-mono font-bold uppercase">
            <Trophy className="w-4 h-4 text-[#F04E5E]" />
            {data?.agents_won ? 'Impostors Unmasked!' : 'Impostors Escaped!'}
          </span>

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D241E] leading-tight">
            {headline}
          </h1>

          {state.lastVotedIds.length > 0 && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 border-[#4A2C18] ${
                guessedRight ? 'bg-[#52C44D] text-white' : 'bg-[#F04E5E] text-white'
              }`}
            >
              {guessedRight ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
              {guessedRight ? 'Your Vote Caught One!' : 'Fooled This Round!'}
            </span>
          )}

          {/* Unmasked Impostors */}
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {(data?.impostors || []).map((imp) => (
              <div
                key={imp.player_id}
                className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#FFF0F1] border-2 border-[#F04E5E]"
              >
                <AgentAvatar config={buildAvatarFromSeed(imp.codename, imp.outfit_tag)} size={32} isImpostor />
                <div className="text-left">
                  <p className="font-display font-bold text-xs text-[#2D241E] leading-none">{imp.codename}</p>
                  <p className="text-[9px] font-mono text-[#F04E5E]">{imp.outfit_tag}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-[#E8FAF9] border-2 border-[#2EC4C6] p-2">
              <p className="font-display font-bold text-xl text-[#157850]">{state.handshakesCompleted}</p>
              <p className="text-[9px] font-mono font-bold uppercase text-[#593822]">Handshakes</p>
            </div>
            <div className="rounded-xl bg-[#FFF3D4] border-2 border-[#FF9A3C] p-2">
              <p className="font-display font-bold text-xl text-[#B45309]">{state.clues.length}</p>
              <p className="text-[9px] font-mono font-bold uppercase text-[#593822]">Clues</p>
            </div>
            <div className="rounded-xl bg-[#E6FAF0] border-2 border-[#52C44D] p-2">
              <p className="font-display font-bold text-xl text-[#157850]">{data?.my_mutual_matches.length || 0}</p>
              <p className="text-[9px] font-mono font-bold uppercase text-[#593822]">Mutual</p>
            </div>
          </div>
        </motion.section>

        {/* Mutual Match Keepsake Cards */}
        <section className="space-y-2">
          <div className="game-hud-pill rounded-full px-3.5 py-1 inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#5EEAD4]">
            <HeartHandshake className="w-4 h-4" /> Mutual Connections (Cedar Unlocked)
          </div>

          {(data?.my_mutual_matches || []).length === 0 ? (
            <div className="game-panel rounded-2xl p-4 text-center text-xs font-bold text-[#6E5542]">
              Complete a handshake next round to unlock mutual socials!
            </div>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {data!.my_mutual_matches.map((match) => (
                <article
                  key={match.player_id}
                  className="min-w-[85%] snap-center game-panel rounded-3xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AgentAvatar config={buildAvatarFromSeed(match.codename, match.outfit_tag)} size={50} mood="celebrate" highlight />
                      <div className="min-w-0">
                        <span className="text-[9px] font-mono uppercase text-[#1FAF73] font-bold block">
                          {match.codename}
                        </span>
                        <h2 className="font-display font-bold text-lg text-[#2D241E] leading-tight truncate">
                          {match.real_name}
                        </h2>
                        <p className="text-[10px] font-mono text-[#7A4B2A] truncate">{match.outfit_tag}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-[#FFD166] border-2 border-[#4A2C18] font-mono font-bold text-sm shrink-0">
                      {match.synergy_pct}%
                    </span>
                  </div>

                  {match.shared_vibe && (
                    <p className="text-[11px] font-semibold bg-[#FFF3D4] rounded-xl px-3 py-1.5 text-[#4A2C18]">
                      {match.shared_vibe}
                    </p>
                  )}

                  <a
                    href={buildSocialHref(match.social_handle)}
                    target="_blank"
                    rel="noreferrer"
                    className="game-btn w-full py-2.5 rounded-xl bg-[#52C44D] text-white text-xs uppercase inline-flex items-center justify-center gap-1.5"
                  >
                    {match.social_handle} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Share / Replay / Leave */}
        <div className="grid grid-cols-3 gap-2 pb-6">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="game-btn py-3 rounded-2xl bg-[#FFFCF4] text-[#2D241E] border-2 border-[#4A2C18] text-xs inline-flex items-center justify-center gap-1"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
          <button
            type="button"
            onClick={() => navigate(`/join/${roomCode}`)}
            className="game-btn py-3 rounded-2xl bg-[#FFD166] text-[#2D241E] border-2 border-[#4A2C18] text-xs inline-flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Replay
          </button>
          <button
            type="button"
            onClick={() => {
              resetSession();
              navigate('/');
            }}
            className="game-btn py-3 rounded-2xl bg-[#F04E5E] text-white text-xs inline-flex items-center justify-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Leave
          </button>
        </div>
      </div>
    </div>
  );
};
