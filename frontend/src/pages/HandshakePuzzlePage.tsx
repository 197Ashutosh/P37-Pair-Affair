import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  EyeOff,
  FileWarning,
  Flame,
  Heart,
  KeyRound,
  Lock,
  QrCode,
  Radio,
  Sparkles,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { HandshakeBurst } from '../components/game/HandshakeBurst';
import { SignalHeistGame } from '../components/game/SignalHeistGame';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

export const HandshakePuzzlePage: React.FC = () => {
  const { edgeId = 'EDGE-4829' } = useParams();
  const navigate = useNavigate();
  const { state, addLocalClue, incrementHandshake } = useGame();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);
  const roomCode = state.roomCode || 'WINTER';

  const [partnerPin, setPartnerPin] = useState('');
  const [pairing, setPairing] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);

  const [activeEdgeId, setActiveEdgeId] = useState(edgeId);
  const [puzzlePrompt, setPuzzlePrompt] = useState<string | null>(null);
  const [mode, setMode] = useState<'puzzle' | 'heist'>('puzzle');
  const [timerSec, setTimerSec] = useState(60);
  const [impostorAllowed, setImpostorAllowed] = useState(state.role === 'IMPOSTOR');

  const [answer, setAnswer] = useState('');
  const [keepSignal, setKeepSignal] = useState(true);
  const [plantPoison, setPlantPoison] = useState(false);
  const [locking, setLocking] = useState(false);
  const [unlockedClue, setUnlockedClue] = useState<string | null>(null);

  useEffect(() => {
    if (!puzzlePrompt || unlockedClue) return;
    const t = window.setInterval(() => {
      setTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [puzzlePrompt, unlockedClue]);

  const handleVerifyHandshake = async (pinOverride?: string) => {
    soundEngine.unlock();
    setPairError(null);
    setPairing(true);
    try {
      const codeInput = (pinOverride ?? partnerPin).trim() || '4829';
      const res = await api.handshake(roomCode, {
        player_id: state.playerId || 'player_you',
        partner_pin_or_qr: codeInput,
      });
      setActiveEdgeId(res.edge_id);
      setPuzzlePrompt(res.puzzle_prompt);
      setTimerSec(res.timer_sec || 60);
      setImpostorAllowed(res.is_impostor_action_allowed || state.role === 'IMPOSTOR');
      setShowBurst(true);
      incrementHandshake();
    } catch (err) {
      setPairError(err instanceof Error ? err.message : 'Handshake failed. Check the 4-digit PIN.');
    } finally {
      setPairing(false);
    }
  };

  const lockWithAnswer = async (finalAnswer: string) => {
    setLocking(true);
    try {
      const res = await api.puzzleLock(roomCode, {
        edge_id: activeEdgeId,
        player_id: state.playerId || 'player_you',
        answer: finalAnswer.trim() || 'Verified IRL',
        keep_signal: keepSignal,
        plant_poison: impostorAllowed ? plantPoison : false,
      });
      soundEngine.playClueReveal();
      setUnlockedClue(res.unlocked_clue);
      addLocalClue({
        clue_id: `clue_${Date.now()}`,
        clue_text: res.unlocked_clue,
        is_poison: impostorAllowed ? plantPoison : false,
        source_edge: activeEdgeId,
        round_num: state.round,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      notify(plantPoison && impostorAllowed ? 'Poison Clue injected into room vault!' : 'New Clue unlocked!', {
        tone: plantPoison && impostorAllowed ? 'alert' : 'clue',
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to lock puzzle.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setLocking(false);
    }
  };

  const myQrPayload = `PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`;

  return (
    <>
      <AnimatePresence>
        {showBurst && (
          <HandshakeBurst
            myCodename={state.codename}
            myAvatar={state.avatar}
            partnerLabel={activeEdgeId}
            partnerAvatar={buildAvatarFromSeed(activeEdgeId, 'scarf glasses')}
            halfCipher={state.halfCipher}
            onComplete={() => setShowBurst(false)}
          />
        )}
      </AnimatePresence>

      <FestiveShell scene="fireplace" scrollMode="page">
        <div className="space-y-3 pb-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.primary }}>
                Handshake &amp; Challenge // {activeEdgeId}
              </span>
              <h1 className="font-display font-bold text-xl" style={{ color: theme.ink }}>
                {unlockedClue ? 'Clue Recovered!' : puzzlePrompt ? 'Complete Challenge Together' : 'Meet & Scan IRL'}
              </h1>
            </div>
            {puzzlePrompt && !unlockedClue && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E63956]/20 border border-[#E63956]/60 text-[#FFD6DF] font-mono font-bold text-sm shrink-0">
                <Clock className="w-3.5 h-3.5" /> {timerSec}s
              </span>
            )}
          </div>

          {/* Phase 1: QR + 4-Digit Signal PIN */}
          {!puzzlePrompt && (
            <section
              className="rounded-3xl p-4 space-y-4"
              style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
            >
              <div className="grid grid-cols-2 gap-3 items-center rounded-2xl bg-black/35 border border-white/10 p-3">
                <div className="flex flex-col items-center">
                  <div className="bg-white p-2 rounded-xl shadow-md">
                    <QRCodeSVG value={myQrPayload} size={106} />
                  </div>
                  <span className="mt-1.5 text-[9px] font-mono uppercase tracking-wider text-[#C5BBA8]">
                    Your Live QR
                  </span>
                </div>
                <div className="h-full rounded-xl bg-[#251D17] border border-[#F4A261]/45 p-3 flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-[#F4A261]">
                    4-Digit PIN
                  </span>
                  <span className="font-mono font-extrabold text-3xl tracking-[0.18em] text-[#FFF8EB] my-1">
                    {state.myPin}
                  </span>
                  <span className="text-[9px] font-mono text-[#C5BBA8]">No camera? Say aloud</span>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyHandshake();
                }}
                className="space-y-2.5"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={partnerPin}
                    onChange={(e) => setPartnerPin(e.target.value.toUpperCase())}
                    placeholder="Partner PIN"
                    className="flex-1 min-w-0 rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 font-mono font-bold text-base tracking-[0.22em] text-center text-[#FFF8EB] focus:outline-none focus:border-[#4CC9D6]"
                  />
                  <button
                    type="submit"
                    disabled={pairing}
                    className="px-5 rounded-xl font-display font-bold text-xs uppercase inline-flex items-center gap-1.5"
                    style={{ backgroundColor: theme.primary, color: '#0E1726' }}
                  >
                    <KeyRound className="w-4 h-4" /> {pairing ? 'Sync' : 'Pair'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={pairing}
                  onClick={() => void handleVerifyHandshake('4829')}
                  className="w-full py-2.5 rounded-xl bg-white/10 border border-white/15 font-display font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:border-[#F4A261]/60"
                >
                  <QrCode className="w-4 h-4 text-[#F4A261]" /> Quick Demo Handshake Burst
                </button>

                {pairError && (
                  <p className="text-xs font-mono text-[#FFD6DF] bg-[#E63956]/20 border border-[#E63956]/50 rounded-xl px-3 py-2">
                    {pairError}
                  </p>
                )}
              </form>
            </section>
          )}

          {/* Phase 2: Choose Classic 60s Icebreaker OR SIGNAL HEIST Co-op Mini-Game */}
          {puzzlePrompt && !unlockedClue && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 bg-black/35 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setMode('puzzle')}
                  className="py-2 rounded-lg text-xs font-display font-bold inline-flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: mode === 'puzzle' ? theme.primary : 'transparent',
                    color: mode === 'puzzle' ? '#0E1726' : theme.inkMuted,
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" /> 60s Icebreaker
                </button>
                <button
                  type="button"
                  onClick={() => setMode('heist')}
                  className="py-2 rounded-lg text-xs font-display font-bold inline-flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: mode === 'heist' ? theme.accent : 'transparent',
                    color: mode === 'heist' ? '#0E1726' : theme.inkMuted,
                  }}
                >
                  <Radio className="w-3.5 h-3.5" /> Signal Heist
                </button>
              </div>

              {/* Private Keep Signal + Impostor Poison Controls (shared across both modes!) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setKeepSignal((v) => !v)}
                  className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                    keepSignal ? 'bg-[#34D399]/15 border-[#34D399]/60' : 'bg-black/30 border-white/15'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-xs inline-flex items-center gap-1.5">
                      <Heart className={`w-3.5 h-3.5 ${keepSignal ? 'fill-[#34D399] text-[#34D399]' : ''}`} />
                      Private Keep Signal
                    </p>
                    <p className="text-[10px] font-mono text-[#C5BBA8] truncate">
                      <EyeOff className="w-2.5 h-2.5 inline mr-1" />
                      Unlocks socials only if BOTH tap Keep
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-black/40 border border-white/20">
                    {keepSignal ? 'ON' : 'OFF'}
                  </span>
                </button>

                {impostorAllowed && (
                  <button
                    type="button"
                    onClick={() => setPlantPoison((v) => !v)}
                    className={`w-full text-left p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      plantPoison ? 'bg-[#E63956]/25 border-[#E63956]' : 'bg-black/30 border-[#E63956]/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-display font-bold text-xs text-[#FF85A1] inline-flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" /> Plant Fake Clue (Impostor)
                      </p>
                      <p className="text-[10px] font-mono text-[#C5BBA8] truncate">
                        Slip decoy evidence into the room Clue Board
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-black/40 border border-[#E63956]/60">
                      {plantPoison ? 'ARMED' : 'OFF'}
                    </span>
                  </button>
                )}
              </div>

              {mode === 'heist' ? (
                <SignalHeistGame
                  onComplete={(decoded) => void lockWithAnswer(decoded)}
                  onCancel={() => setMode('puzzle')}
                />
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void lockWithAnswer(answer);
                  }}
                  className="rounded-3xl p-4 space-y-3"
                  style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
                >
                  <div className="rounded-2xl bg-black/35 border border-white/10 p-3">
                    <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#4CC9D6] block mb-1">
                      Personalized Icebreaker
                    </span>
                    <p className="text-xs sm:text-sm leading-relaxed">{puzzlePrompt}</p>
                  </div>
                  <input
                    type="text"
                    required
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type what you both agreed on..."
                    className="w-full rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 text-xs text-[#FFF8EB]"
                  />
                  <button
                    type="submit"
                    disabled={locking}
                    className="w-full py-3 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
                    style={{ backgroundColor: theme.secondary, color: '#0E1726' }}
                  >
                    <Lock className="w-4 h-4" /> {locking ? 'Locking...' : 'Lock Puzzle & Unlock Clue'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Phase 3: Unlocked Clue */}
          {unlockedClue && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-[#162724] border border-[#34D399]/55 p-5 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-7 h-7 text-[#34D399] shrink-0" />
                <div>
                  <h2 className="font-display font-bold text-lg text-[#FFF8EB]">Signal Locked!</h2>
                  <p className="text-[10px] font-mono text-[#A7F3D0] uppercase">
                    AWS Cedar Mutual Lock Hidden
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-black/40 border border-[#F4A261]/40 p-4">
                <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-[#F4A261] block mb-1">
                  Unlocked Clue
                </span>
                <p className="text-sm font-medium leading-relaxed text-[#FFF8EB]">{unlockedClue}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/clues/${roomCode}`)}
                  className="py-2.5 rounded-xl bg-[#4CC9D6] text-[#0E1726] font-display font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <FileWarning className="w-4 h-4" /> Clue Board
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/mission/${roomCode}`)}
                  className="py-2.5 rounded-xl bg-white/10 text-white font-display font-bold text-xs"
                >
                  Back to HQ
                </button>
              </div>
            </motion.section>
          )}
        </div>
      </FestiveShell>
    </>
  );
};
