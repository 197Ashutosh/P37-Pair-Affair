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
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

export const HandshakePuzzlePage: React.FC = () => {
  const { edgeId = 'EDGE-4829' } = useParams();
  const navigate = useNavigate();
  const { state, addLocalClue, incrementHandshake } = useGame();
  const { notify } = useToast();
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
      notify(plantPoison && impostorAllowed ? 'Fake Clue planted!' : 'Clue Scroll unlocked!', {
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
          <div className="game-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase text-[#1FAF73]">
                QR Handshake &bull; {activeEdgeId}
              </span>
              <h1 className="font-display font-bold text-xl leading-tight">
                {unlockedClue ? 'Clue Unlocked!' : puzzlePrompt ? 'Solve Together!' : 'Meet & Scan IRL'}
              </h1>
            </div>
            {puzzlePrompt && !unlockedClue && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F04E5E] text-white border-2 border-[#4A2C18] font-mono font-bold text-sm shrink-0">
                <Clock className="w-3.5 h-3.5" /> {timerSec}s
              </span>
            )}
          </div>

          {!puzzlePrompt && (
            <section className="game-panel rounded-3xl p-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3 items-center rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3">
                <div className="flex flex-col items-center">
                  <div className="bg-white p-2 rounded-xl border-2 border-[#4A2C18]">
                    <QRCodeSVG value={myQrPayload} size={102} />
                  </div>
                  <span className="mt-1 text-[9px] font-mono font-bold uppercase text-[#7A4B2A]">
                    Your Live QR
                  </span>
                </div>
                <div className="h-full rounded-xl bg-[#FFD166] border-2 border-[#4A2C18] p-3 flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] font-mono font-bold uppercase text-[#4A2C18]">
                    4-Digit PIN
                  </span>
                  <span className="font-mono font-extrabold text-3xl tracking-[0.14em] text-[#2D241E] my-1">
                    {state.myPin}
                  </span>
                  <span className="text-[10px] font-bold text-[#593822]">Read aloud IRL</span>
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
                    className="game-input flex-1 min-w-0 rounded-xl px-3 py-2.5 font-mono text-base tracking-[0.2em] text-center"
                  />
                  <button
                    type="submit"
                    disabled={pairing}
                    className="game-btn px-5 rounded-xl bg-[#52C44D] text-white text-xs uppercase inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-4 h-4" /> Pair
                  </button>
                </div>

                <button
                  type="button"
                  disabled={pairing}
                  onClick={() => void handleVerifyHandshake('4829')}
                  className="game-btn w-full py-2.5 rounded-xl bg-[#2EC4C6] text-[#2D241E] text-xs uppercase inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" /> Demo Handshake Burst
                </button>

                {pairError && (
                  <p className="text-xs font-bold text-[#F04E5E] bg-[#FFF0F1] border-2 border-[#F04E5E] rounded-xl px-3 py-2">
                    {pairError}
                  </p>
                )}
              </form>
            </section>
          )}

          {puzzlePrompt && !unlockedClue && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('puzzle')}
                  className={`game-btn py-2.5 rounded-xl text-xs uppercase inline-flex items-center justify-center gap-1.5 ${
                    mode === 'puzzle' ? 'bg-[#2EC4C6]' : 'bg-[#FFFCF4]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> 60s Puzzle
                </button>
                <button
                  type="button"
                  onClick={() => setMode('heist')}
                  className={`game-btn py-2.5 rounded-xl text-xs uppercase inline-flex items-center justify-center gap-1.5 ${
                    mode === 'heist' ? 'bg-[#FFD166]' : 'bg-[#FFFCF4]'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" /> Signal Heist
                </button>
              </div>

              <button
                type="button"
                onClick={() => setKeepSignal((v) => !v)}
                className={`w-full text-left p-3 rounded-2xl border-[2.5px] flex items-center justify-between gap-2 ${
                  keepSignal ? 'bg-[#E6FAF0] border-[#1FAF73]' : 'bg-[#FFFCF4] border-[#C9A87C]'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs inline-flex items-center gap-1.5">
                    <Heart className={`w-3.5 h-3.5 ${keepSignal ? 'fill-[#1FAF73] text-[#1FAF73]' : ''}`} />
                    Private Keep Signal
                  </p>
                  <p className="text-[10px] font-bold text-[#6E5542] truncate">
                    <EyeOff className="w-2.5 h-2.5 inline mr-1" /> Reveals socials only if BOTH tap Keep
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border-2 border-[#4A2C18] font-mono text-[10px] font-bold">
                  {keepSignal ? 'ON' : 'OFF'}
                </span>
              </button>

              {impostorAllowed && (
                <button
                  type="button"
                  onClick={() => setPlantPoison((v) => !v)}
                  className={`w-full text-left p-3 rounded-2xl border-[2.5px] flex items-center justify-between gap-2 ${
                    plantPoison ? 'bg-[#F04E5E] text-white border-[#4A2C18]' : 'bg-[#FFF0F1] border-[#F04E5E]'
                  }`}
                >
                  <div>
                    <p className="font-display font-bold text-xs inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" /> Plant Fake Clue (Impostor)
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white text-[#2D241E] border border-[#4A2C18] font-mono text-[10px] font-bold">
                    {plantPoison ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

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
                  className="game-panel rounded-3xl p-4 space-y-3"
                >
                  <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3">
                    <p className="text-xs sm:text-sm font-bold leading-snug">{puzzlePrompt}</p>
                  </div>
                  <input
                    type="text"
                    required
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type what you both agreed on..."
                    className="game-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={locking}
                    className="game-btn w-full py-3 rounded-2xl bg-[#FFD166] text-sm uppercase inline-flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" /> {locking ? 'Locking...' : 'Lock Puzzle & Get Clue'}
                  </button>
                </form>
              )}
            </div>
          )}

          {unlockedClue && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="game-panel rounded-3xl bg-[#E6FAF0] p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-8 h-8 text-[#1FAF73]" />
                <div>
                  <h2 className="font-display font-bold text-xl">Handshake Complete!</h2>
                  <p className="text-[10px] font-mono font-bold text-[#157850] uppercase">
                    AWS Cedar Mutual Lock Saved
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-white border-2 border-[#4A2C18] p-4">
                <p className="text-sm font-bold leading-snug">{unlockedClue}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/clues/${roomCode}`)}
                  className="game-btn py-2.5 rounded-xl bg-[#FFD166] text-xs uppercase inline-flex items-center justify-center gap-1"
                >
                  <FileWarning className="w-4 h-4" /> Clue Board
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/mission/${roomCode}`)}
                  className="game-btn py-2.5 rounded-xl bg-[#52C44D] text-white text-xs uppercase"
                >
                  Back to World
                </button>
              </div>
            </motion.section>
          )}
        </div>
      </FestiveShell>
    </>
  );
};
