import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Eye, EyeOff, FileWarning, Flag, Lock, ShieldCheck, Vote } from 'lucide-react';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { soundEngine } from '../services/soundEngine';

export const ClueVaultPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, toggleClueFlag, syncFromMock } = useGame();
  const theme = getTheme(state.themeId);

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
        <div
          className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0"
          style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-[0.2em]" style={{ color: theme.secondary }}>
              <FileWarning className="w-3.5 h-3.5" /> Clue Board &bull; {state.clues.length} Anonymous Dispatches
            </span>
            <h1 className="font-display font-bold text-lg leading-tight">
              Tap to Decrypt &amp; Flag Fakes
            </h1>
          </div>
          {flaggedCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-[#E63956]/25 border border-[#E63956]/60 text-[#FFD6DF] font-mono text-[10px] font-bold shrink-0">
              {flaggedCount} Suspect
            </span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto noir-scroll space-y-2.5 pr-0.5">
          {state.clues.length === 0 ? (
            <div
              className="rounded-2xl p-6 text-center space-y-2"
              style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
            >
              <Lock className="w-6 h-6 mx-auto opacity-50" />
              <p className="font-display font-bold text-sm">No clues yet</p>
              <p className="text-xs font-mono" style={{ color: theme.inkMuted }}>
                Complete a QR handshake or Signal Heist to unlock anonymous clues.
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
                  transition={{ delay: Math.min(idx * 0.05, 0.25) }}
                  className="rounded-2xl p-3.5 space-y-2.5"
                  style={{
                    backgroundColor: flagged ? '#2C101A' : theme.surface,
                    border: `1.5px solid ${flagged ? '#E63956' : decrypted ? theme.primary : 'rgba(244,162,97,0.35)'}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-black/35 text-[#E9C46A]">
                      Anonymous Dispatch #{state.clues.length - idx}
                    </span>

                    {flagged ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E63956]/25 text-[#FFD6DF] text-[9px] font-mono font-bold uppercase">
                        <AlertTriangle className="w-2.5 h-2.5" /> Suspect Fake
                      </span>
                    ) : decrypted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34D399]/20 text-[#A7F3D0] text-[9px] font-mono font-bold uppercase">
                        <ShieldCheck className="w-2.5 h-2.5" /> Unsealed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4A261]/20 text-[#FDE68A] text-[9px] font-mono font-bold uppercase">
                        <Lock className="w-2.5 h-2.5" /> Sealed
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleDecrypt(clue.clue_id)}
                    className="w-full text-left rounded-xl bg-black/35 border border-white/10 p-3 hover:border-[#F4A261]/55 transition-colors"
                  >
                    <AnimatePresence mode="wait">
                      {decrypted ? (
                        <motion.p
                          key="open"
                          initial={{ opacity: 0, filter: 'blur(3px)' }}
                          animate={{ opacity: 1, filter: 'blur(0px)' }}
                          exit={{ opacity: 0 }}
                          className="text-xs sm:text-sm leading-relaxed text-[#FFF8EB]"
                        >
                          {clue.clue_text}
                        </motion.p>
                      ) : (
                        <motion.div
                          key="sealed"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="space-y-1.5"
                        >
                          <div className="h-3 w-[74%] rounded redacted-stripe" />
                          <div className="h-3 w-[90%] rounded redacted-stripe" />
                          <p className="text-[10px] font-mono pt-0.5 inline-flex items-center gap-1" style={{ color: theme.primary }}>
                            <Eye className="w-3 h-3" /> Tap to reveal anonymous clue
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>

                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => toggleDecrypt(clue.clue_id)}
                      className="inline-flex items-center gap-1 text-[#C5BBA8] hover:text-white"
                    >
                      {decrypted ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {decrypted ? 'Re-Seal' : 'Reveal'}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleClueFlag(clue.clue_id)}
                      className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 border ${
                        flagged
                          ? 'bg-white/10 border-white/20 text-white'
                          : 'bg-[#E63956]/20 border-[#E63956]/60 text-[#FFD6DF]'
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
          className="w-full py-3 rounded-2xl bg-[#E63956] hover:bg-[#F24464] text-white font-display font-bold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Vote className="w-4 h-4" /> Enter 20s Final Tribunal
        </button>
      </div>
    </FestiveShell>
  );
};
