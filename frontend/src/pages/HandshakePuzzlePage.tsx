import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, EyeOff, Flame, Heart, KeyRound, Lock, QrCode, Sparkles, Vault } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { GingerbreadProp } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { api } from '../services/api';

export const HandshakePuzzlePage: React.FC = () => {
  const { edgeId = 'EDGE-4829' } = useParams();
  const navigate = useNavigate();
  const { state, addLocalClue } = useGame();
  const roomCode = state.roomCode || 'WINTER';

  const [partnerPin, setPartnerPin] = useState('');
  const [pairing, setPairing] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);

  const [activeEdgeId, setActiveEdgeId] = useState(edgeId);
  const [puzzlePrompt, setPuzzlePrompt] = useState<string | null>(null);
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
    setPairError(null);
    setPairing(true);
    try {
      const codeInput = (pinOverride ?? partnerPin).trim() || '4829';
      const res = await api.handshake(roomCode, {
        player_id: state.playerId,
        partner_pin_or_qr: codeInput,
      });
      setActiveEdgeId(res.edge_id);
      setPuzzlePrompt(res.puzzle_prompt);
      setTimerSec(res.timer_sec || 60);
      setImpostorAllowed(res.is_impostor_action_allowed || state.role === 'IMPOSTOR');
    } catch (err) {
      setPairError(err instanceof Error ? err.message : 'Handshake failed. Check the 4-digit PIN.');
    } finally {
      setPairing(false);
    }
  };

  const handlePuzzleLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocking(true);
    try {
      const res = await api.puzzleLock(roomCode, {
        edge_id: activeEdgeId,
        player_id: state.playerId,
        answer: answer.trim() || 'Hot chocolate + Kasoor!',
        keep_signal: keepSignal,
        plant_poison: impostorAllowed ? plantPoison : false,
      });
      setUnlockedClue(res.unlocked_clue);
      addLocalClue({
        clue_id: `clue_${Date.now()}`,
        clue_text: res.unlocked_clue,
        is_poison: impostorAllowed ? plantPoison : false,
        source_edge: activeEdgeId,
        round_num: state.round,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setLocking(false);
    }
  };

  const myQrPayload = `PAIR-AFFAIR:${roomCode}:${state.playerId}:${state.myPin}`;

  return (
    <FestiveShell scene="fireplace">
      <ConfettiBurst active={Boolean(unlockedClue)} />

      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-sunshine-yellow border-2 border-ink font-mono font-bold text-xs shadow-poster-sm">
              QR HANDSHAKE &amp; 60s PUZZLE
            </span>
            <h1 className="font-display font-extrabold text-2xl mt-1">
              {unlockedClue ? 'Clue Unlocked!' : puzzlePrompt ? 'Solve Together in 60s!' : 'Verify Your Match IRL'}
            </h1>
          </div>
          <GingerbreadProp size={52} />
        </div>

        {/* Phase 1: Dynamic QR + 4-Digit Signal PIN */}
        {!puzzlePrompt && (
          <TiltCard3D maxTilt={4}>
            <div className="bg-white poster-outline-lg rounded-[28px] p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-cream border-2 border-ink rounded-2xl p-4">
                <div className="flex flex-col items-center">
                  <div className="bg-white p-2.5 rounded-2xl border-2 border-ink shadow-poster-sm">
                    <QRCodeSVG value={myQrPayload} size={118} />
                  </div>
                  <span className="mt-2 text-[11px] font-mono font-bold text-deep-burgundy">
                    YOUR LIVE HANDSHAKE QR
                  </span>
                </div>

                <div className="bg-sunshine-yellow border-2 border-ink rounded-2xl p-4 text-center shadow-poster-sm">
                  <span className="text-[11px] font-mono font-bold uppercase block">
                    4-DIGIT SIGNAL PIN
                  </span>
                  <span className="font-mono font-bold text-4xl tracking-widest block my-1">
                    {state.myPin}
                  </span>
                  <span className="text-[11px] font-semibold text-ink/80 block">
                    Camera shy? Read this PIN aloud!
                  </span>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyHandshake();
                }}
                className="space-y-3"
              >
                <label className="block text-xs font-display font-extrabold uppercase">
                  Enter Partner&apos;s 4-Digit PIN or QR Code
                </label>
                <div className="flex gap-2 items-stretch">
                  <input
                    type="text"
                    value={partnerPin}
                    onChange={(e) => setPartnerPin(e.target.value.toUpperCase())}
                    placeholder="e.g. 4829"
                    className="flex-1 min-w-0 w-full bg-cream border-2 border-ink rounded-xl px-3.5 py-3 font-mono font-bold text-base sm:text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-blue"
                  />
                  <ChunkyButton type="submit" variant="green" className="shrink-0" disabled={pairing}>
                    <KeyRound className="w-4 h-4" />
                    {pairing ? 'Syncing...' : 'PAIR'}
                  </ChunkyButton>
                </div>

                <ChunkyButton
                  type="button"
                  variant="blue"
                  size="sm"
                  className="w-full"
                  onClick={() => void handleVerifyHandshake('4829')}
                  disabled={pairing}
                >
                  <QrCode className="w-4 h-4" /> Quick Demo QR Scan (Pair Now)
                </ChunkyButton>

                {pairError && (
                  <p className="text-xs font-bold text-festive-red bg-festive-red/10 border border-festive-red rounded-xl px-3 py-2">
                    {pairError}
                  </p>
                )}
              </form>
            </div>
          </TiltCard3D>
        )}

        {/* Phase 2: 60s Icebreaker Puzzle + Private Keep Signal + Impostor Poison */}
        {puzzlePrompt && !unlockedClue && (
          <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <TiltCard3D maxTilt={4}>
              <form
                onSubmit={handlePuzzleLock}
                className="bg-white poster-outline-lg rounded-[28px] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-sky-blue border-2 border-ink font-mono font-bold text-xs">
                    PAIRED • {activeEdgeId}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-festive-red text-white border-2 border-ink font-mono font-bold text-sm">
                    <Clock className="w-4 h-4" /> {timerSec}s
                  </span>
                </div>

                <div className="bg-cream border-2 border-ink rounded-2xl p-4">
                  <p className="text-xs font-display font-extrabold uppercase text-deep-burgundy mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-festive-red" /> 60-Second Icebreaker Puzzle
                  </p>
                  <p className="text-sm sm:text-base font-semibold leading-snug">{puzzlePrompt}</p>
                </div>

                <div>
                  <label className="block text-xs font-display font-extrabold uppercase mb-1">
                    Your Shared Answer
                  </label>
                  <input
                    type="text"
                    required
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type what you both agreed on..."
                    className="w-full bg-cream border-2 border-ink rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-christmas-green"
                  />
                </div>

                {/* Private Keep Signal Toggle */}
                <button
                  type="button"
                  onClick={() => setKeepSignal((v) => !v)}
                  className={`w-full text-left p-4 rounded-2xl border-[2.5px] border-ink transition-all flex items-center justify-between gap-3 ${
                    keepSignal ? 'bg-christmas-green text-white shadow-poster-sm' : 'bg-cream text-ink'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-display font-extrabold text-sm flex items-center gap-1.5">
                      <Heart className="w-4 h-4 fill-current" /> Keep Signal (Private)
                    </p>
                    <p className={`text-xs font-medium ${keepSignal ? 'text-cream' : 'text-ink/75'}`}>
                      <EyeOff className="w-3 h-3 inline mr-1" />
                      Hidden from partner! Reveals socials ONLY if BOTH tap Keep Signal.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white text-ink border-2 border-ink font-mono font-bold text-xs shrink-0">
                    {keepSignal ? 'ON' : 'OFF'}
                  </span>
                </button>

                {/* Impostor-only Plant Fake Clue Switch */}
                {impostorAllowed && (
                  <button
                    type="button"
                    onClick={() => setPlantPoison((v) => !v)}
                    className={`w-full text-left p-4 rounded-2xl border-[2.5px] border-ink transition-all flex items-center justify-between gap-3 ${
                      plantPoison ? 'bg-festive-red text-white shadow-poster-sm' : 'bg-sunshine-yellow/40 text-ink'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <p className="font-display font-extrabold text-sm flex items-center gap-1.5">
                        <Flame className="w-4 h-4" /> Plant Fake Clue (Impostor Sabotage)
                      </p>
                      <p className={`text-xs font-medium ${plantPoison ? 'text-cream' : 'text-ink/80'}`}>
                        Slip a fabricated poison clue into the room&apos;s Clue Vault!
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white text-ink border-2 border-ink font-mono font-bold text-xs shrink-0">
                      {plantPoison ? 'POISON ON' : 'OFF'}
                    </span>
                  </button>
                )}

                <ChunkyButton type="submit" variant="yellow" size="lg" className="w-full" disabled={locking}>
                  <Lock className="w-4 h-4" />
                  {locking ? 'Locking Puzzle...' : 'LOCK PUZZLE & UNLOCK CLUE'}
                </ChunkyButton>
              </form>
            </TiltCard3D>
          </motion.div>
        )}

        {/* Phase 3: Unlocked Clue Result */}
        {unlockedClue && (
          <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <div className="bg-christmas-green text-white poster-outline-lg rounded-[28px] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-7 h-7 text-sunshine-yellow shrink-0" />
                <div>
                  <h2 className="font-display font-extrabold text-xl">Handshake Complete!</h2>
                  <p className="text-xs font-mono opacity-90">
                    AWS Cedar Mutual Lock Hidden • Keep Signal Saved
                  </p>
                </div>
              </div>

              <div className="bg-white text-ink border-[2.5px] border-ink rounded-2xl p-4 shadow-poster-sm">
                <span className="text-[11px] font-mono font-bold uppercase text-deep-burgundy block mb-1">
                  Unlocked Spy Clue
                </span>
                <p className="text-sm sm:text-base font-bold leading-snug">{unlockedClue}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ChunkyButton variant="yellow" onClick={() => navigate(`/clues/${roomCode}`)}>
                  <Vault className="w-4 h-4" /> Open Clue Vault
                </ChunkyButton>
                <ChunkyButton variant="white" onClick={() => navigate(`/mission/${roomCode}`)}>
                  Back to Hunt HUD
                </ChunkyButton>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </FestiveShell>
  );
};
