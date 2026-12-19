import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Eye, EyeOff, FileWarning, Flag, Lock, ShieldCheck, Vote } from 'lucide-react';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { soundEngine } from '../services/soundEngine';

export const ClueVaultPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, toggleClueFlag, syncFromMock } = useGame();

  const [decryptedIds, setDecryptedIds] = useState<string[]>([]);

  useEffect(() => {
    syncFromMock(roomCode);
  }, [roomCode, syncFromMock]);

  const toggleDecrypt = (clueId: string) => {
    soundEngine.playClueReveal();
    setDecryptedIds((prev) =>
      prev.includes(clueId) ? prev.filter((id) => id !== clueId) : [...prev, clueId]
    );
  };

  const flaggedCount = state.clues.filter((c) => c.flagged_by_user).length;

  return (
    <FestiveShell scene="fireplace">
      <div className="flex-1 min-h-0 flex flex-col gap-2.5">
        <div className="game-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-[#FF9A3C]">
              <FileWarning className="w-3.5 h-3.5" /> Clue Board &bull; {state.clues.length} Scrolls
            </span>
            <h1 className="font-display font-bold text-lg leading-tight">
              Tap to Open &amp; Spot Fake Clues
            </h1>
          </div>
          {flaggedCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#F04E5E] text-white border-2 border-[#4A2C18] font-mono text-[10px] font-bold shrink-0">
              {flaggedCount} Fake?
            </span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto game-scroll space-y-2.5 pr-0.5">
          {state.clues.length === 0 ? (
            <div className="game-panel rounded-3xl p-6 text-center space-y-2">
              <Lock className="w-7 h-7 mx-auto text-[#FF9A3C]" />
              <p className="font-display font-bold text-base">No clue scrolls yet!</p>
              <p className="text-xs text-[#6E5542]">
                Explore Mystery Quarter or scan a partner&apos;s QR code to collect clues.
              </p>
            </div>
          ) : (
            state.clues.map((clue, idx) => {
              const flagged = Boolean(clue.flagged_by_user);
              const decrypted = decryptedIds.includes(clue.clue_id);

              return (
                <motion.div
                  key={clue.clue_id}
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className={`game-panel rounded-2xl p-3.5 space-y-2.5 ${
                    flagged ? 'bg-[#FFF0F1] border-[#F04E5E]' : 'bg-[#FFFCF4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FFD166] border border-[#4A2C18]">
                      Anonymous Clue #{state.clues.length - idx}
                    </span>

                    {flagged ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F04E5E] text-white text-[9px] font-bold uppercase">
                        <AlertTriangle className="w-2.5 h-2.5" /> Suspect
                      </span>
                    ) : decrypted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#52C44D] text-white text-[9px] font-bold uppercase">
                        <ShieldCheck className="w-2.5 h-2.5" /> Open
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FF9A3C] text-[#2D241E] text-[9px] font-bold uppercase">
                        <Lock className="w-2.5 h-2.5" /> Sealed
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleDecrypt(clue.clue_id)}
                    className="w-full text-left rounded-xl bg-[#FFF6E0] border-2 border-[#D4B48C] p-3 hover:border-[#FF9A3C] transition-colors"
                  >
                    <AnimatePresence mode="wait">
                      {decrypted ? (
                        <motion.p
                          key="open"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-sm font-bold leading-snug text-[#2D241E]"
                        >
                          {clue.clue_text}
                        </motion.p>
                      ) : (
                        <motion.div key="sealed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1.5">
                          <div className="h-3 w-[74%] rounded clue-sealed-stripe" />
                          <div className="h-3 w-[90%] rounded clue-sealed-stripe" />
                          <p className="text-[11px] font-bold text-[#1FAF73] inline-flex items-center gap-1 pt-0.5">
                            <Eye className="w-3.5 h-3.5" /> Tap scroll to reveal clue
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>

                  <div className="flex items-center justify-between text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => toggleDecrypt(clue.clue_id)}
                      className="inline-flex items-center gap-1 text-[#7A4B2A]"
                    >
                      {decrypted ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {decrypted ? 'Fold Back' : 'Open Scroll'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleClueFlag(clue.clue_id)}
                      className={`game-btn px-2.5 py-1 rounded-lg text-[10px] inline-flex items-center gap-1 ${
                        flagged ? 'bg-white' : 'bg-[#F04E5E] text-white'
                      }`}
                    >
                      <Flag className="w-3 h-3" /> {flagged ? 'Unflag' : 'Flag Fake'}
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(`/tribunal/${roomCode}`)}
          className="game-btn w-full py-3 rounded-2xl bg-[#F04E5E] text-white text-sm uppercase inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Vote className="w-4 h-4" /> Enter 20s Final Vote
        </button>
      </div>
    </FestiveShell>
  );
};
