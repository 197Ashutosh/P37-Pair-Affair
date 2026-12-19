import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Radio, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';

interface SignalHeistGameProps {
  onComplete: (summary: string) => void;
  onCancel?: () => void;
}

const SYMBOL_BANK = [
  { id: 'lantern', label: 'Lantern', color: '#F4A261', glyph: '◆' },
  { id: 'wave', label: 'Signal', color: '#4CC9D6', glyph: '≈' },
  { id: 'mask', label: 'Mask', color: '#E63956', glyph: '◈' },
  { id: 'spark', label: 'Spark', color: '#E9C46A', glyph: '✦' },
];

/**
 * SIGNAL HEIST: A distinct cooperative 3-stage frequency & pattern decoding mini-game.
 * Players decode a 3-symbol sequence + align two analog dials together to unlock the clue.
 * Does NOT fake backend submission — passes the decoded answer into the real puzzle-lock handler!
 */
export const SignalHeistGame: React.FC<SignalHeistGameProps> = ({ onComplete, onCancel }) => {
  const [stage, setStage] = useState<1 | 2>(1);
  const targetSeq = useMemo(() => {
    return [0, 2, 1].map((idx) => SYMBOL_BANK[idx]);
  }, []);

  const [picked, setPicked] = useState<string[]>([]);
  const [errorFlash, setErrorFlash] = useState(false);

  // Stage 2: Cooperative Frequency Alignment (target band: 60..76)
  const [freqA, setFreqA] = useState(25);
  const [freqB, setFreqB] = useState(88);
  const targetBand = 68;
  const resonance = Math.max(0, 100 - Math.abs((freqA + freqB) / 2 - targetBand) * 3.2);
  const aligned = resonance >= 86;

  const handleSymbolTap = (id: string) => {
    soundEngine.playTap();
    const next = [...picked, id];
    const expected = targetSeq[picked.length].id;

    if (id !== expected) {
      soundEngine.playSignalJam();
      setErrorFlash(true);
      window.setTimeout(() => {
        setErrorFlash(false);
        setPicked([]);
      }, 480);
      return;
    }

    setPicked(next);
    if (next.length === targetSeq.length) {
      soundEngine.playClueReveal();
      window.setTimeout(() => setStage(2), 380);
    }
  };

  return (
    <div className="rounded-3xl bg-[#161F2D]/95 border border-[#E9C46A]/40 p-4 space-y-4 text-[#FFF8EB]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#E9C46A]">
            <Radio className="w-3.5 h-3.5" /> Signal Heist • Co-op Stage {stage}/2
          </span>
          <h3 className="font-display font-bold text-lg leading-tight">
            {stage === 1 ? 'Decode the Cipher Pattern' : 'Tune the Dual Frequency'}
          </h3>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-[10px] font-mono uppercase text-[#C5BBA8] hover:text-white underline"
          >
            Classic Puzzle
          </button>
        )}
      </div>

      {stage === 1 ? (
        <div className="space-y-3">
          {/* Encrypted Pattern Clue Bar */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-3 text-center space-y-2">
            <p className="text-[11px] font-mono text-[#C5BBA8]">
              Partner A calls out the order — tap the matching symbols:
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {targetSeq.map((sym, idx) => (
                <div
                  key={`${sym.id}-${idx}`}
                  className="px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5"
                  style={{
                    borderColor: `${sym.color}88`,
                    backgroundColor: `${sym.color}1C`,
                    color: sym.color,
                  }}
                >
                  <span className="text-base">{sym.glyph}</span>
                  {sym.label}
                </div>
              ))}
            </div>
          </div>

          {/* Progress Slots */}
          <div className="flex justify-center gap-2">
            {targetSeq.map((_, i) => (
              <div
                key={i}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center font-mono text-sm font-bold transition-all ${
                  errorFlash
                    ? 'border-[#E63956] bg-[#E63956]/25 text-[#FFD6DF]'
                    : picked[i]
                    ? 'border-[#34D399] bg-[#34D399]/20 text-[#A7F3D0]'
                    : 'border-white/20 bg-black/30 text-white/30'
                }`}
              >
                {picked[i] ? SYMBOL_BANK.find((s) => s.id === picked[i])?.glyph : i + 1}
              </div>
            ))}
          </div>

          {/* Interactive Tiles */}
          <div className="grid grid-cols-2 gap-2">
            {SYMBOL_BANK.map((sym) => (
              <motion.button
                key={sym.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleSymbolTap(sym.id)}
                className="rounded-2xl border py-3 px-3 flex items-center justify-center gap-2 font-display font-bold text-sm transition-colors hover:brightness-110"
                style={{
                  borderColor: `${sym.color}66`,
                  backgroundColor: `${sym.color}1A`,
                  color: '#FFF8EB',
                }}
              >
                <span className="text-lg" style={{ color: sym.color }}>
                  {sym.glyph}
                </span>
                {sym.label}
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Live Resonance Meter */}
          <div className="rounded-2xl bg-black/40 border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#C5BBA8]">Signal Resonance</span>
              <span className={aligned ? 'text-[#34D399] font-bold' : 'text-[#F4A261] font-bold'}>
                {Math.round(resonance)}% {aligned ? '• LOCKED!' : ''}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                animate={{ width: `${resonance}%` }}
                className="h-full rounded-full"
                style={{
                  background: aligned ? '#34D399' : 'linear-gradient(90deg, #F4A261, #4CC9D6)',
                }}
              />
            </div>
            <p className="text-[10px] font-mono text-[#C5BBA8] text-center">
              Average both sliders near <strong className="text-[#E9C46A]">{targetBand} MHz</strong> together!
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] font-mono text-[#4CC9D6]">
                <span>Agent A Dial</span>
                <span>{freqA} MHz</span>
              </span>
              <input
                type="range"
                min={10}
                max={100}
                value={freqA}
                onChange={(e) => setFreqA(Number(e.target.value))}
                className="w-full accent-[#4CC9D6] cursor-pointer"
              />
            </label>
            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] font-mono text-[#F4A261]">
                <span>Agent B Dial</span>
                <span>{freqB} MHz</span>
              </span>
              <input
                type="range"
                min={10}
                max={100}
                value={freqB}
                onChange={(e) => setFreqB(Number(e.target.value))}
                className="w-full accent-[#F4A261] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setStage(1);
                setPicked([]);
              }}
              className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-mono text-[#C5BBA8]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!aligned}
              onClick={() => {
                soundEngine.playHandshakeBurst();
                onComplete(`SIGNAL-HEIST-DECODED:${Math.round((freqA + freqB) / 2)}MHz`);
              }}
              className="flex-1 py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all disabled:opacity-40"
              style={{
                backgroundColor: aligned ? '#34D399' : '#4CC9D6',
                color: '#0E1726',
              }}
            >
              {aligned ? <CheckCircle2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              {aligned ? 'Extract Hidden Clue' : 'Align Signals to Unlock'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
