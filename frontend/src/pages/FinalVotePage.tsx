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

  // Synchronized 20-second deadline (uses server tribunalEndTs if pushed via WS)
  const endTsRef = useRef<number>(
    state.tribunalEndTs > Date.now() && state.tribunalEndTs - Date.now() <= 21_000
      ? state.tribunalEndTs
      : Date.now() + TRIBUNAL_DURATION_SEC * 1000
  );

  const [timerSec, setTimerSec] = useState(TRIBUNAL_DURATION_SEC);
  const [selectedIds, setSelectedIds] = useState<string[]>(state.suspectedIds.slice(0, 2));
  const [submitting, setSubmitting] = useState(false);
  const autoLockedRef = useRef(false);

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
        notify(err instanceof Error ? err.message : 'Vote submitted offline — opening reveal.', {
          tone: 'alert',
        });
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
      if (left === 0 && !autoLockedRef.current) {
        void lockVote(selectedIds);
      }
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
        {/* Dramatic 20-Second Siren Banner */}
        <motion.div
          animate={{ scale: timerSec <= 5 ? [1, 1.02, 1] : 1 }}
          transition={{ duration: 0.6, repeat: timerSec <= 5 ? Infinity : 0 }}
          className="rounded-2xl bg-[#340E1A] border-2 border-[#E63956] p-3 flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#E63956]/25 text-[#FF4D6D] flex items-center justify-center shrink-0">
              <Siren className="w-5 h-5 animate-pulse" />
            </span>
            <div className="min-w-0">
              <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#FFB3C1] block">
                Final Tribunal &bull; 20 Seconds
              </span>
              <h1 className="font-display font-bold text-lg text-white leading-tight truncate">
                Unmask the Impostors
              </h1>
            </div>
          </div>

          <div className="rounded-xl bg-black/50 border border-[#E63956] px-3 py-1.5 text-center shrink-0">
            <span className="font-mono font-extrabold text-xl text-white inline-flex items-center gap-1 leading-none">
              <Clock className="w-4 h-4 text-[#FF4D6D]" /> {timerSec}s
            </span>
          </div>
        </motion.div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden shrink-0">
          <div
            className="h-full bg-[#E63956] transition-all duration-300"
            style={{ width: `${(timerSec / TRIBUNAL_DURATION_SEC) * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#FFD6DF] px-1 shrink-0">
          <span>Pick up to 2 suspects</span>
          <span className="font-bold">{selectedIds.length} / 2 SELECTED</span>
        </div>

        {/* Suspects Grid with Mini-Me Avatars */}
        <div className="flex-1 min-h-0 overflow-y-auto noir-scroll pr-0.5">
          <div className="grid grid-cols-2 gap-2">
            {state.tribunalCandidates.map((cand) => {
              const picked = selectedIds.includes(cand.player_id);
              const av = buildAvatarFromSeed(cand.codename, cand.outfit_tag);
              return (
                <motion.button
                  key={cand.player_id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => toggleCandidate(cand.player_id)}
                  className={`rounded-2xl p-2.5 border text-left flex items-center gap-2 transition-all ${
                    picked
                      ? 'bg-[#E63956]/28 border-[#FF4D6D] shadow-[0_0_16px_rgba(230,57,86,0.3)]'
                      : 'bg-[#1D1520]/85 border-white/12 hover:border-[#F4A261]/60'
                  }`}
                >
                  <AgentAvatar config={av} size={38} mood={picked ? 'suspicious' : 'calm'} />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-xs text-white truncate">{cand.codename}</p>
                    <p className="text-[9px] font-mono text-[#D2BFC6] line-clamp-2 leading-tight">{cand.outfit_tag}</p>
                  </div>
                  {picked && (
                    <span className="w-5 h-5 rounded-full bg-[#E63956] text-white flex items-center justify-center shrink-0">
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
          className="w-full py-3.5 rounded-2xl bg-[#E63956] hover:bg-[#F24464] disabled:opacity-45 text-white font-display font-bold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Vote className="w-4 h-4" />
          {submitting ? 'Shattering Masks...' : 'Lock Vote & Reveal'}
        </button>
      </div>
    </FestiveShell>
  );
};
