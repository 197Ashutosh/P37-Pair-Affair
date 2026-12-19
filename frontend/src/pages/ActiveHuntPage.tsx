import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  Compass,
  Eye,
  FileWarning,
  KeyRound,
  QrCode,
  RadioTower,
  Shield,
  Sparkles,
  Theater,
  X,
} from 'lucide-react';
import { AgentAvatar } from '../components/avatar/AgentAvatar';
import { SocialHQMap, type HQPlayerDot } from '../components/hq/SocialHQMap';
import { FestiveShell } from '../components/layout/FestiveShell';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ActiveHuntPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setDemoRole, toggleSuspect, syncFromMock } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<'mission' | 'hq' | 'suspects'>('mission');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [sabotageOpen, setSabotageOpen] = useState(false);
  const [jamBusy, setJamBusy] = useState(false);

  const isImpostor = state.role === 'IMPOSTOR';

  useEffect(() => {
    syncFromMock(roomCode);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [roomCode, syncFromMock]);

  const hqPlayers: HQPlayerDot[] = useMemo(() => {
    const names = state.lobbyCodenames.length ? state.lobbyCodenames : [state.codename];
    return names.map((name, idx) => ({
      id: name === state.codename ? state.playerId || 'player_you' : `p_${idx}_${name}`,
      codename: name,
      outfit_tag: name === state.codename ? state.outfitTag : '',
      isMe: name === state.codename,
      role: name === state.codename ? state.role : undefined,
      status: 'ACTIVE',
    }));
  }, [state.lobbyCodenames, state.codename, state.playerId, state.outfitTag, state.role]);

  const remaining = formatTimer(state.timerEndTs - now);

  const handleSignalJam = async () => {
    soundEngine.unlock();
    setJamBusy(true);
    try {
      await api.signalJam(roomCode);
      setSabotageOpen(false);
      notify('Signal Jam deployed across the room (60s)!', {
        tone: 'alert',
        durationMs: 6500,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not trigger Signal Jam.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setJamBusy(false);
    }
  };

  return (
    <FestiveShell scene="mission" moodOverride={isImpostor ? 'impostor' : 'agent'}>
      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
        {/* Role-Differentiated Header Strip */}
        <div
          className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 shrink-0"
          style={{
            background: isImpostor
              ? 'linear-gradient(120deg, #320C18, #1A070F)'
              : theme.surface,
            border: `1.5px solid ${isImpostor ? '#E63956' : theme.primary}`,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AgentAvatar config={state.avatar} size={40} isImpostor={isImpostor} highlight={!isImpostor} />
            <div className="min-w-0">
              <span
                className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-[0.16em]"
                style={{ color: isImpostor ? '#FF6B8A' : theme.primary }}
              >
                {isImpostor ? <Theater className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                {isImpostor ? 'Hidden Impostor' : 'Field Agent'}
              </span>
              <p className="font-display font-bold text-sm truncate">{state.codename}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[9px] font-mono uppercase flex items-center justify-end gap-1" style={{ color: theme.accent }}>
              <Clock className="w-3 h-3" /> Session
            </span>
            <p className="font-mono font-bold text-lg leading-none">{remaining}</p>
          </div>
        </div>

        {/* Mode Switcher Tabs: Mission Card | 2.5D HQ | Suspects */}
        <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl shrink-0 border border-white/10">
          {[
            { id: 'mission' as const, label: isImpostor ? 'Cover & Bluff' : 'My Match' },
            { id: 'hq' as const, label: 'Explore HQ' },
            { id: 'suspects' as const, label: `Suspects (${state.suspectedIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setView(tab.id);
              }}
              className="py-1.5 rounded-lg text-[10px] font-display font-bold uppercase tracking-wider transition-all"
              style={{
                backgroundColor: view === tab.id ? (isImpostor ? '#E63956' : theme.primary) : 'transparent',
                color: view === tab.id ? (isImpostor ? '#FFF' : '#0E1726') : theme.inkMuted,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Panel */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
          <AnimatePresence mode="wait">
            {view === 'mission' && (
              <motion.div
                key="mission"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-2.5 pb-2"
              >
                {/* Cipher & Target Hint Card */}
                <div
                  className="rounded-3xl p-4 space-y-3"
                  style={{
                    backgroundColor: isImpostor ? '#220A13' : theme.surface,
                    border: `1px solid ${isImpostor ? '#E6395688' : theme.border}`,
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                    <span className="inline-flex items-center gap-1" style={{ color: isImpostor ? '#FF6B8A' : theme.primary }}>
                      <KeyRound className="w-3.5 h-3.5" /> Secret Half-Cipher
                    </span>
                    <span className="text-[#E9C46A] font-bold">PIN: {state.myPin}</span>
                  </div>

                  <div className="rounded-2xl bg-black/45 border border-white/10 py-3 px-4 text-center">
                    <p className="font-mono font-extrabold text-3xl tracking-[0.2em] text-[#FFF8EB]">
                      {state.halfCipher}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1" style={{ color: theme.accent }}>
                      <Sparkles className="w-3 h-3" /> {isImpostor ? 'Decoy Cover Target' : 'Anonymous Match Clue'}
                    </span>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#F8F1E5]">
                      {state.targetHint}
                    </p>
                  </div>

                  {/* Distinct Impostor Advantage Box */}
                  {isImpostor ? (
                    <div className="rounded-2xl bg-[#38101C] border border-[#E63956]/60 p-3 space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase text-[#FF85A1] inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> AI Bluff Whisper (Impostor Only)
                      </span>
                      <p className="text-xs text-[#FFE4E6] leading-snug">{state.bluffTip}</p>
                      <button
                        type="button"
                        onClick={() => setSabotageOpen(true)}
                        className="w-full py-2 rounded-xl bg-[#E63956] text-white font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                      >
                        <RadioTower className="w-3.5 h-3.5" /> Sabotage Controls
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] font-mono px-1" style={{ color: theme.inkMuted }}>
                      <span className="inline-flex items-center gap-1">
                        <FileWarning className="w-3.5 h-3.5 text-[#F4A261]" /> {state.clues.length} clues collected
                      </span>
                      <span>{state.handshakesCompleted} handshakes</span>
                    </div>
                  )}
                </div>

                {/* Primary IRL Handshake Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setScannerOpen(true);
                  }}
                  className="w-full py-3.5 rounded-2xl font-display font-bold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform shrink-0"
                  style={{
                    backgroundColor: isImpostor ? '#E63956' : theme.secondary,
                    color: isImpostor ? '#FFF' : '#0E1726',
                  }}
                >
                  <QrCode className="w-4 h-4" /> Found Them &mdash; Open QR / PIN
                </button>
              </motion.div>
            )}

            {view === 'hq' && (
              <motion.div
                key="hq"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-2.5"
              >
                <SocialHQMap
                  players={hqPlayers}
                  theme={theme}
                  showImpostors={isImpostor}
                  compact
                  onSelectZone={(zone) => {
                    soundEngine.playTap();
                    if (zone === 'scanner' || zone === 'portal') setScannerOpen(true);
                    else if (zone === 'clues') navigate(`/clues/${roomCode}`);
                    else if (zone === 'stage') navigate(`/tribunal/${roomCode}`);
                    else notify('Mingle near the lounge — match clues update live!', { tone: 'info' });
                  }}
                />
                <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#C5BBA8]">
                    <Compass className="w-4 h-4 text-[#4CC9D6]" /> Tap rooms to jump right in
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/clues/${roomCode}`)}
                    className="font-mono font-bold text-[#F4A261] hover:underline"
                  >
                    Clue Board &rarr;
                  </button>
                </div>
              </motion.div>
            )}

            {view === 'suspects' && (
              <motion.div
                key="suspects"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-2"
              >
                <p className="text-[11px] font-mono px-1" style={{ color: theme.inkMuted }}>
                  Privately flag anyone giving Impostor energy before the 20s tribunal:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {state.tribunalCandidates.slice(0, 10).map((cand) => {
                    const marked = state.suspectedIds.includes(cand.player_id);
                    return (
                      <button
                        key={cand.player_id}
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          toggleSuspect(cand.player_id);
                        }}
                        className="rounded-2xl p-2.5 text-left border transition-all"
                        style={{
                          backgroundColor: marked ? 'rgba(230,57,86,0.22)' : theme.surface,
                          borderColor: marked ? '#E63956' : 'rgba(255,255,255,0.12)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display font-bold text-xs truncate">{cand.codename}</span>
                          {marked && <AlertTriangle className="w-3.5 h-3.5 text-[#E63956] shrink-0" />}
                        </div>
                        <p className="text-[10px] font-mono text-[#C5BBA8] truncate mt-0.5">{cand.outfit_tag}</p>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mock-only quick role toggle (never visible in live production!) */}
        {mockMode && (
          <div className="rounded-xl bg-black/35 border border-white/10 px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono shrink-0">
            <span className="text-[#C5BBA8]">Dev Preview</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setDemoRole('AGENT')}
                className={`px-2 py-0.5 rounded font-bold ${!isImpostor ? 'bg-[#4CC9D6] text-[#0E1726]' : 'bg-white/10 text-white/60'}`}
              >
                Agent
              </button>
              <button
                type="button"
                onClick={() => setDemoRole('IMPOSTOR')}
                className={`px-2 py-0.5 rounded font-bold ${isImpostor ? 'bg-[#E63956] text-white' : 'bg-white/10 text-white/60'}`}
              >
                Impostor
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Persistent QR Scanner */}
      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="Verify Match IRL"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />

      {/* Impostor Sabotage Drawer */}
      <AnimatePresence>
        {sabotageOpen && isImpostor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSabotageOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center p-3"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#270C15] border border-[#E63956] p-4 space-y-3 text-white"
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-[#FF6B8A] inline-flex items-center gap-1.5">
                  <Theater className="w-4 h-4" /> Impostor Sabotage Kit
                </span>
                <button type="button" onClick={() => setSabotageOpen(false)} aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs font-mono text-[#FFD6DF] bg-black/35 rounded-xl p-3">
                Jamming freezes phones with a 60s siren overlay so you can slip into a fresh group. You can also plant a Poison Clue inside your next QR handshake!
              </p>
              <button
                type="button"
                disabled={jamBusy}
                onClick={handleSignalJam}
                className="w-full py-3 rounded-xl bg-[#E63956] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2"
              >
                <RadioTower className="w-4 h-4" /> {jamBusy ? 'Jamming...' : 'Trigger 60s Signal Jam'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </FestiveShell>
  );
};
