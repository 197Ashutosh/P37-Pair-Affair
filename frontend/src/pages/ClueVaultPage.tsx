import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Flag, ShieldCheck, Vault, Vote } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';

export const ClueVaultPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, toggleClueFlag, syncFromMock } = useGame();

  useEffect(() => {
    syncFromMock(roomCode);
  }, [roomCode, syncFromMock]);

  const flaggedCount = state.clues.filter((c) => c.flagged_by_user).length;

  return (
    <FestiveShell scene="fireplace">
      <div className="space-y-4 pt-1">
        <div className="bg-white poster-outline-lg rounded-[26px] p-5 flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-blue border-2 border-ink font-mono font-bold text-xs shadow-poster-sm">
              <Vault className="w-3.5 h-3.5" /> CLUE VAULT • {state.clues.length} COLLECTED
            </span>
            <h1 className="font-display font-extrabold text-2xl mt-2">
              Compare Notes &amp; Spot Fake Clues
            </h1>
            <p className="text-xs font-medium text-ink/75 mt-0.5">
              Impostors can plant poison clues during handshakes. Flag any clue that contradicts the party!
            </p>
          </div>
          {flaggedCount > 0 && (
            <div className="px-3 py-2 rounded-2xl bg-festive-red text-white border-2 border-ink text-center shrink-0">
              <span className="font-display font-extrabold text-xl block leading-none">{flaggedCount}</span>
              <span className="text-[10px] font-mono font-bold">FLAGGED</span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {state.clues.map((clue, idx) => {
            const flagged = Boolean(clue.flagged_by_user);
            return (
              <motion.div
                key={clue.clue_id}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: idx * 0.05 }}
              >
                <TiltCard3D maxTilt={3.5}>
                  <div
                    className={`poster-outline rounded-[24px] p-4 space-y-3 transition-colors ${
                      flagged ? 'bg-festive-red/15' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-sunshine-yellow border-2 border-ink font-mono font-bold text-[11px]">
                          ROUND {clue.round_num} • {clue.source_edge}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-ink/65">
                          {clue.timestamp}
                        </span>
                      </div>

                      {flagged ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-festive-red text-white border-2 border-ink text-[11px] font-display font-extrabold">
                          <AlertTriangle className="w-3 h-3" /> SUSPECTED FAKE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-christmas-green/20 text-ink border border-ink text-[11px] font-bold">
                          <ShieldCheck className="w-3 h-3 text-christmas-green" /> Active Lead
                        </span>
                      )}
                    </div>

                    <p className="text-sm sm:text-base font-bold leading-snug">{clue.clue_text}</p>

                    <div className="flex justify-end">
                      <ChunkyButton
                        type="button"
                        size="sm"
                        variant={flagged ? 'white' : 'red'}
                        onClick={() => toggleClueFlag(clue.clue_id)}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        {flagged ? 'Unflag Clue' : 'Flag as Suspected Fake'}
                      </ChunkyButton>
                    </div>
                  </div>
                </TiltCard3D>
              </motion.div>
            );
          })}
        </div>

        <ChunkyButton
          type="button"
          variant="yellow"
          size="lg"
          className="w-full"
          onClick={() => navigate(`/tribunal/${roomCode}`)}
        >
          <Vote className="w-5 h-5" /> Ready for Final Vote →
        </ChunkyButton>
      </div>
    </FestiveShell>
  );
};
