import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Clock, Siren, Vote } from 'lucide-react';
import { AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

const TRIBUNAL_DURATION_SEC = 20;

export const FinalVotePage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, recordVoteIds, syncFromMock } = useGame();
  const { notify } = useToast();

  const endTsRef = useRef<number>(
    state.tribunalEndTs > Date.now() && state.tribunalEndTs - Date.now() <= 21_000
      ? state.tribunalEndTs
      : Date.now() + TRIBUNAL_DURATION_SEC * 1000
  );

  const [timerSec, setTimerSec] = useState(TRIBUNAL_DURATION_SEC);
  const [selectedIds, setSelectedIds] = useState<string[]>(state.suspectedIds.slice(0, 2));
  const [liveCandidates, setLiveCandidates] = useState(state.tribunalCandidates);
  const [submitting, setSubmitting] = useState(false);
  const autoLockedRef = useRef(false);

  useEffect(() => {
    if (state.tribunalCandidates.length > 0) {
      setLiveCandidates(state.tribunalCandidates);
    }
  }, [state.tribunalCandidates]);

  useEffect(() => {
    let active = true;
    const loadCandidates = async () => {
      try {
        const g = await api.getHostGraph(roomCode);
        if (!active) return;
        const cands = g.nodes
          .filter((n) => n.status === 'ACTIVE' && n.id !== state.playerId)
          .map((n) => ({
            player_id: n.id,
            codename: n.codename,
            outfit_tag: n.outfit_tag,
          }));
        if (cands.length > 0) setLiveCandidates(cands);
      } catch {
        // Keep existing candidate state if offline
      }
    };
    if (state.tribunalCandidates.length === 0) void loadCandidates();
    return () => {
      active = false;
    };
  }, [roomCode, state.playerId, state.tribunalCandidates.length]);

  const lockVote = useCallback(
    async (idsToSubmit: string[]) => {
      if (autoLockedRef.current) return;
      autoLockedRef.current = true;
      setSubmitting(true);
      try {
        recordVoteIds(idsToSubmit);
        await api.submitVote(roomCode, {
          voter_id: state.playerId || 'player_you',
          accused_ids: idsToSubmit,
        });
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Opening reveal...', { tone: 'alert' });
      } finally {
        soundEngine.playCelebration();
        navigate(`/declassified/${roomCode}`);
      }
    },
    [navigate, notify, recordVoteIds, roomCode, state.playerId]
  );

  useEffect(() => {
    syncFromMock(roomCode);
    soundEngine.playImpostorReveal();
  }, [roomCode, syncFromMock]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endTsRef.current - Date.now()) / 1000));
      setTimerSec(left);
      if (left <= 5 && left > 0) soundEngine.playTick();
      if (left === 0 && !autoLockedRef.current) void lockVote(selectedIds);
    }, 250);
    return () => window.clearInterval(id);
  }, [lockVote, selectedIds]);

  const toggleCandidate = (id: string) => {
    soundEngine.playTap();
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  return (
    <FestiveShell scene="mission" moodOverride="impostor">
      <div className="flex-1 min-h-0 flex flex-col gap-2.5">
        <motion.div
          animate={{ scale: timerSec <= 5 ? [1, 1.02, 1] : 1 }}
          transition={{ duration: 0.5, repeat: timerSec <= 5 ? Infinity : 0 }}
          className="game-panel rounded-2xl bg-[#F04E5E] text-white p-3 flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#FFD166] text-[#2D241E] border-2 border-[#4A2C18] flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="text-[9px] font-mono uppercase tracking-wider block text-[#FFE082]">
                Final Vote &bull; 20 Seconds
              </span>
              <h1 className="font-display font-bold text-lg leading-tight truncate">
                Unmask the Impostors!
              </h1>
            </div>
          </div>

          <div className="rounded-xl bg-white text-[#2D241E] border-2 border-[#4A2C18] px-3 py-1.5 shrink-0">
            <span className="font-mono font-extrabold text-xl inline-flex items-center gap-1 leading-none">
              <Clock className="w-4 h-4 text-[#F04E5E]" /> {timerSec}s
            </span>
          </div>
        </motion.div>

        <div className="h-2.5 w-full rounded-full bg-[#FFFCF4] border-2 border-[#4A2C18] overflow-hidden shrink-0">
          <div
            className="h-full bg-[#F04E5E] transition-all duration-300"
            style={{ width: `${(timerSec / TRIBUNAL_DURATION_SEC) * 100}%` }}
          />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto game-scroll pr-0.5">
          <div className="grid grid-cols-2 gap-2">
            {liveCandidates.map((cand) => {
              const picked = selectedIds.includes(cand.player_id);
              return (
                <motion.button
                  key={cand.player_id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => toggleCandidate(cand.player_id)}
                  className={`rounded-2xl p-2.5 border-[2.5px] text-left flex items-center gap-2 transition-all ${
                    picked ? 'bg-[#FFD166] border-[#4A2C18] shadow-toy-sm' : 'bg-[#FFFCF4] border-[#C9A87C]'
                  }`}
                >
                  <AgentAvatar config={buildAvatarFromSeed(cand.codename, cand.outfit_tag)} size={38} mood={picked ? 'suspicious' : 'calm'} />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-xs text-[#2D241E] truncate">{cand.codename}</p>
                    <p className="text-[9px] font-bold text-[#6E5542] line-clamp-2 leading-tight">{cand.outfit_tag}</p>
                  </div>
                  {picked && (
                    <span className="w-5 h-5 rounded-full bg-[#F04E5E] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={selectedIds.length === 0 || submitting}
          onClick={() => void lockVote(selectedIds)}
          className="game-btn w-full py-3.5 rounded-2xl bg-[#52C44D] text-white text-sm uppercase inline-flex items-center justify-center gap-2 disabled:opacity-45 shrink-0"
        >
          <Vote className="w-4 h-4" />
          {submitting ? 'Opening Reveal Stage...' : `Lock Vote (${selectedIds.length}/2)`}
        </button>
      </div>
    </FestiveShell>
  );
};
