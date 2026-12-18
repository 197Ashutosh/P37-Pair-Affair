import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, KeyRound, QrCode, RadioTower, ShieldAlert, Sparkles, Theater, Zap } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { GingerbreadProp, PosterDivider } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ActiveHuntPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setDemoRole, syncFromMock } = useGame();
  const { mockMode } = useMockMode();

  const [now, setNow] = useState(Date.now());
  const [jamBusy, setJamBusy] = useState(false);

  useEffect(() => {
    syncFromMock(roomCode);
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [roomCode, syncFromMock]);

  const isImpostor = state.role === 'IMPOSTOR';
  const remaining = formatCountdown(state.timerEndTs - now);

  const handleSignalJam = async () => {
    setJamBusy(true);
    try {
      await api.signalJam(roomCode);
    } finally {
      setJamBusy(false);
    }
  };

  return (
    <FestiveShell scene="mission">
      <div className="space-y-4 pt-1">
        {/* Top Role + 20:00 Countdown Strip */}
        <div className="flex items-stretch gap-2.5">
          <div
            className={`flex-1 poster-outline rounded-2xl p-3 flex items-center justify-between ${
              isImpostor ? 'bg-festive-red text-white' : 'bg-sky-blue text-ink'
            }`}
          >
            <div>
              <span className="text-[10px] font-mono font-bold uppercase opacity-85 block">
                ROUND {state.round} • YOUR ROLE
              </span>
              <span className="font-display font-extrabold text-lg">
                {isImpostor ? 'HIDDEN IMPOSTOR' : 'FIELD AGENT'}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-white text-ink border-2 border-ink font-mono font-bold text-xs">
              PIN: {state.myPin}
            </span>
          </div>

          <div className="bg-sunshine-yellow poster-outline rounded-2xl px-4 py-2.5 flex flex-col items-center justify-center shrink-0">
            <span className="text-[10px] font-mono font-bold uppercase flex items-center gap-1">
              <Clock className="w-3 h-3" /> HUNT
            </span>
            <span className="font-mono font-bold text-xl leading-tight">{remaining}</span>
          </div>
        </div>

        {/* Half-Password + AI Outfit & Vibe Clue Card */}
        <TiltCard3D maxTilt={5}>
          <div className="bg-white poster-outline-lg rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-christmas-green text-white border-2 border-ink font-mono font-bold text-xs">
                <KeyRound className="w-3.5 h-3.5" /> HALF-PASSWORD CIPHER
              </span>
              <GingerbreadProp size={40} />
            </div>

            <div className="bg-cream border-[2.5px] border-ink rounded-2xl p-4 text-center">
              <p className="text-[11px] font-mono font-bold uppercase text-deep-burgundy mb-1">
                Match this half with your partner IRL
              </p>
              <p className="font-mono font-bold text-3xl sm:text-4xl tracking-widest text-ink">
                {state.halfCipher}
              </p>
            </div>

            <div className="bg-sky-blue/25 border-2 border-ink rounded-2xl p-4 space-y-1.5">
              <p className="text-xs font-display font-extrabold uppercase flex items-center gap-1.5 text-deep-burgundy">
                <Sparkles className="w-4 h-4 text-festive-red" /> AI Outfit &amp; Vibe Clue
              </p>
              <p className="text-sm sm:text-base font-semibold leading-snug">{state.targetHint}</p>
            </div>

            <ChunkyButton
              type="button"
              variant="green"
              size="lg"
              className="w-full"
              onClick={() => navigate(`/handshake/EDGE-${state.myPin}`)}
            >
              <QrCode className="w-5 h-5" />
              FOUND THEM — SCAN QR / PIN
            </ChunkyButton>
          </div>
        </TiltCard3D>

        {/* Impostor-Only Sabotage & AI Bluff Drawer */}
        {isImpostor && (
          <TiltCard3D maxTilt={4}>
            <section className="bg-festive-red text-white poster-outline-lg rounded-[26px] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sunshine-yellow text-ink border-2 border-ink font-display font-extrabold text-xs">
                  <Theater className="w-4 h-4" /> STRANDS AI BLUFF TIP
                </span>
                <span className="text-[11px] font-mono font-bold uppercase">IMPOSTOR ONLY</span>
              </div>

              <p className="text-sm font-semibold bg-deep-burgundy/65 border-2 border-ink rounded-2xl p-3.5 text-cream">
                {state.bluffTip}
              </p>

              <ChunkyButton
                type="button"
                variant="yellow"
                size="md"
                className="w-full"
                onClick={handleSignalJam}
                disabled={jamBusy}
              >
                <RadioTower className="w-4 h-4" />
                {jamBusy ? 'Jamming...' : 'TRIGGER 60s SIGNAL JAM'}
              </ChunkyButton>
            </section>
          </TiltCard3D>
        )}

        {/* Mock Mode Demo Helper Strip */}
        {mockMode && (
          <>
            <PosterDivider label="DEMO TEST TOOLS" />
            <div className="bg-white poster-outline rounded-2xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-deep-burgundy">
                  Test Agent vs Impostor + Auto-Heal:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <ChunkyButton
                    type="button"
                    size="sm"
                    variant={state.role === 'AGENT' ? 'blue' : 'white'}
                    onClick={() => setDemoRole('AGENT')}
                  >
                    Agent View
                  </ChunkyButton>
                  <ChunkyButton
                    type="button"
                    size="sm"
                    variant={state.role === 'IMPOSTOR' ? 'red' : 'white'}
                    onClick={() => setDemoRole('IMPOSTOR')}
                  >
                    Impostor View
                  </ChunkyButton>
                  <ChunkyButton
                    type="button"
                    size="sm"
                    variant="yellow"
                    onClick={() => void api.dropPlayer(roomCode)}
                  >
                    <Zap className="w-3.5 h-3.5" /> Test Auto-Heal
                  </ChunkyButton>
                  <ChunkyButton
                    type="button"
                    size="sm"
                    variant="burgundy"
                    onClick={() => void api.signalJam(roomCode)}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Jam FX
                  </ChunkyButton>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </FestiveShell>
  );
};
