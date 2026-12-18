import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Clock, Siren, Vote } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';

export const FinalVotePage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, syncFromMock } = useGame();

  const [timerSec, setTimerSec] = useState(state.tribunalTimerSec || 60);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    syncFromMock(roomCode);
  }, [roomCode, syncFromMock]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const toggleCandidate = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleLockVote = async () => {
    if (selectedIds.length === 0) return;
    setSubmitting(true);
    try {
      await api.submitVote(roomCode, {
        voter_id: state.playerId,
        accused_ids: selectedIds,
      });
      navigate(`/declassified/${roomCode}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FestiveShell scene="hall">
      <div className="space-y-4 pt-1">
        {/* Flashing Party Siren Alert Banner */}
        <motion.div
          animate={{ scale: [1, 1.01, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          className="bg-festive-red text-white poster-outline-lg rounded-[26px] p-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sunshine-yellow text-ink border-2 border-ink flex items-center justify-center shrink-0">
              <Siren className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sunshine-yellow block">
                MINUTE 18 TRIBUNAL
              </span>
              <h1 className="font-display font-extrabold text-xl sm:text-2xl leading-tight">
                UNMASK THE IMPOSTORS!
              </h1>
            </div>
          </div>

          <div className="bg-white text-ink border-2 border-ink rounded-2xl px-3.5 py-2 text-center shrink-0">
            <span className="text-[10px] font-mono font-bold block">TIMER</span>
            <span className="font-mono font-bold text-xl inline-flex items-center gap-1">
              <Clock className="w-4 h-4 text-festive-red" /> {timerSec}s
            </span>
          </div>
        </motion.div>

        <div className="flex items-center justify-between bg-white poster-outline rounded-2xl px-4 py-2.5 text-xs font-bold">
          <span>Tap up to 2 suspects you think were bluffing:</span>
          <span className="px-2.5 py-1 rounded-full bg-sunshine-yellow border-2 border-ink font-mono">
            {selectedIds.length} / 2 SELECTED
          </span>
        </div>

        {/* Suspects Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {state.tribunalCandidates.map((cand) => {
            const picked = selectedIds.includes(cand.player_id);
            return (
              <motion.button
                key={cand.player_id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => toggleCandidate(cand.player_id)}
                className={`text-left p-3.5 rounded-2xl border-[2.5px] border-ink transition-all flex items-center justify-between gap-3 ${
                  picked
                    ? 'bg-sunshine-yellow shadow-poster -translate-y-0.5'
                    : 'bg-white hover:bg-cream shadow-poster-sm'
                }`}
              >
                <div>
                  <p className="font-display font-extrabold text-base">{cand.codename}</p>
                  <p className="text-xs font-medium text-ink/75">{cand.outfit_tag}</p>
                </div>
                <span
                  className={`w-7 h-7 rounded-xl border-2 border-ink flex items-center justify-center shrink-0 ${
                    picked ? 'bg-festive-red text-white' : 'bg-cream'
                  }`}
                >
                  {picked && <Check className="w-4 h-4" />}
                </span>
              </motion.button>
            );
          })}
        </div>

        <ChunkyButton
          type="button"
          variant="green"
          size="lg"
          className="w-full"
          disabled={selectedIds.length === 0 || submitting}
          onClick={handleLockVote}
        >
          <Vote className="w-5 h-5" />
          {submitting ? 'Locking Vote...' : 'LOCK VOTE & REVEAL MASKS'}
        </ChunkyButton>
      </div>
    </FestiveShell>
  );
};
