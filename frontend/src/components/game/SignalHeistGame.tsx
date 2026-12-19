import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Radio, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../services/soundEngine';

interface SignalHeistGameProps {
  onComplete: (summary: string) => void;
  onCancel?: () => void;
}

const SYMBOL_BANK = [
  { id: 'lantern', label: 'Lantern', color: '#FF9A3C', glyph: '◆' },
  { id: 'wave', label: 'Wave', color: '#2EC4C6', glyph: '≈' },
  { id: 'mask', label: 'Mask', color: '#F04E5E', glyph: '◈' },
  { id: 'spark', label: 'Star', color: '#FFD166', glyph: '★' },
];

export const SignalHeistGame: React.FC<SignalHeistGameProps> = ({ onComplete, onCancel }) => {
  const [stage, setStage] = useState<1 | 2>(1);
  const targetSeq = useMemo(() => [0, 2, 1].map((idx) => SYMBOL_BANK[idx]), []);
  const [picked, setPicked] = useState<string[]>([]);
  const [errorFlash, setErrorFlash] = useState(false);

  const [freqA, setFreqA] = useState(25);
  const [freqB, setFreqB] = useState(88);
  const targetBand = 68;
  const resonance = Math.max(0, 100 - Math.abs((freqA + freqB) / 2 - targetBand) * 3.2);
  const aligned = resonance >= 86;

  const handleSymbolTap = (id: string) => {
    soundEngine.playTap();
    const next = [...picked, id];
    if (id !== targetSeq[picked.length].id) {
      soundEngine.playSignalJam();
      setErrorFlash(true);
      window.setTimeout(() => {
        setErrorFlash(false);
        setPicked([]);
      }, 420);
      return;
    }
    setPicked(next);
    if (next.length === targetSeq.length) {
      soundEngine.playClueReveal();
      window.setTimeout(() => setStage(2), 340);
    }
  };

  return (
    <div className="game-panel rounded-3xl p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-[#FF9A3C]">
            <Radio className="w-3.5 h-3.5" /> Signal Heist &bull; Stage {stage}/2
          </span>
          <h3 className="font-display font-bold text-lg text-[#2D241E]">
            {stage === 1 ? 'Tap the Pattern Together!' : 'Tune Both Dials Together!'}
          </h3>
        </div>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-[11px] font-bold text-[#7A4B2A] underline">
            Classic
          </button>
        )}
      </div>

      {stage === 1 ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3 text-center space-y-2">
            <div className="flex items-center justify-center gap-2">
              {targetSeq.map((sym, idx) => (
                <div
                  key={`${sym.id}-${idx}`}
                  className="px-2.5 py-1 rounded-xl border-2 border-[#4A2C18] text-xs font-display font-bold flex items-center gap-1"
                  style={{ backgroundColor: sym.color, color: '#2D241E' }}
                >
                  <span>{sym.glyph}</span> {sym.label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center gap-2">
            {targetSeq.map((_, i) => (
              <div
                key={i}
                className={`w-10 h-10 rounded-xl border-[2.5px] flex items-center justify-center font-bold ${
                  errorFlash
                    ? 'border-[#F04E5E] bg-[#FFF0F1]'
                    : picked[i]
                    ? 'border-[#1FAF73] bg-[#E6FAF0]'
                    : 'border-[#C9A87C] bg-white'
                }`}
              >
                {picked[i] ? SYMBOL_BANK.find((s) => s.id === picked[i])?.glyph : i + 1}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SYMBOL_BANK.map((sym) => (
              <button
                key={sym.id}
                type="button"
                onClick={() => handleSymbolTap(sym.id)}
                className="game-btn rounded-2xl py-3 text-sm text-[#2D241E] inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: sym.color }}
              >
                <span>{sym.glyph}</span> {sym.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>Signal Match</span>
              <span className={aligned ? 'text-[#1FAF73]' : 'text-[#FF6B5A]'}>{Math.round(resonance)}%</span>
            </div>
            <div className="h-3 rounded-full bg-white border-2 border-[#4A2C18] overflow-hidden">
              <motion.div
                animate={{ width: `${resonance}%` }}
                className="h-full"
                style={{ backgroundColor: aligned ? '#52C44D' : '#FF9A3C' }}
              />
            </div>
            <p className="text-[11px] font-bold text-center text-[#6E5542]">
              Line up average near <strong>{targetBand} MHz</strong>!
            </p>
          </div>

          <label className="block space-y-1 text-xs font-bold">
            <span className="flex justify-between"><span>Dial A</span><span>{freqA} MHz</span></span>
            <input type="range" min={10} max={100} value={freqA} onChange={(e) => setFreqA(Number(e.target.value))} className="w-full accent-[#2EC4C6]" />
          </label>
          <label className="block space-y-1 text-xs font-bold">
            <span className="flex justify-between"><span>Dial B</span><span>{freqB} MHz</span></span>
            <input type="range" min={10} max={100} value={freqB} onChange={(e) => setFreqB(Number(e.target.value))} className="w-full accent-[#FF6B5A]" />
          </label>

          <div className="flex gap-2">
            <button type="button" onClick={() => { setStage(1); setPicked([]); }} className="game-btn px-3 py-2.5 rounded-xl bg-white" aria-label="Reset">
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!aligned}
              onClick={() => {
                soundEngine.playHandshakeBurst();
                onComplete(`SIGNAL-HEIST-DECODED:${Math.round((freqA + freqB) / 2)}MHz`);
              }}
              className={`game-btn flex-1 py-2.5 rounded-xl text-xs uppercase inline-flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                aligned ? 'bg-[#52C44D] text-white' : 'bg-[#FFD166]'
              }`}
            >
              {aligned ? <CheckCircle2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              {aligned ? 'Unlock Hidden Clue!' : 'Align Both Dials'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
