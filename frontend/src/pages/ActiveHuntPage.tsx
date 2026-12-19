import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Clock,
  Compass,
  FileWarning,
  Music2,
  QrCode,
  RadioTower,
  ScrollText,
  Shield,
  Sparkles,
  Theater,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { AudioControlPill } from '../components/audio/AudioControlPill';
import { buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { VirtualJoystick } from '../components/game/VirtualJoystick';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { IslandWorld3D, type WorldPeerPlayer } from '../game/IslandWorld3D';
import type { QuestStationDef } from '../game/worldLayout';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * FULL PLAYABLE 3D RPG SOCIAL ADVENTURE!
 * Walk across all 6 colourful islands, jump, dance, collect Clue Scrolls,
 * visit the Matchmaking Lighthouse, scan real players' QR codes, and unmask Impostors!
 */
export const ActiveHuntPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, addLocalClue, setDemoRole, syncFromMock } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();

  const isImpostor = state.role === 'IMPOSTOR';
  const [now, setNow] = useState(Date.now());
  const [nearbyStation, setNearbyStation] = useState<QuestStationDef | null>(null);
  const [nearbyPeer, setNearbyPeer] = useState<WorldPeerPlayer | null>(null);
  const [collectedScrolls, setCollectedScrolls] = useState<string[]>([]);
  const [visitedLighthouse, setVisitedLighthouse] = useState(false);
  const [dancedBonfire, setDancedBonfire] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [jamBusy, setJamBusy] = useState(false);

  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpRef = useRef(0);
  const emoteRef = useRef<{ type: 'wave' | 'dance' | 'celebrate'; seq: number }>({ type: 'wave', seq: 0 });

  useEffect(() => {
    syncFromMock(roomCode);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [roomCode, syncFromMock]);

  const peers: WorldPeerPlayer[] = useMemo(() => {
    return state.lobbyCodenames
      .filter((name) => name !== state.codename)
      .slice(0, 12)
      .map((name, i) => ({
        id: `peer_${i}_${name}`,
        codename: name,
        avatar: buildAvatarFromSeed(name),
        status: 'ACTIVE',
      }));
  }, [state.lobbyCodenames, state.codename]);

  const triggerEmote = (type: 'wave' | 'dance' | 'celebrate') => {
    soundEngine.unlock();
    if (type === 'dance') soundEngine.playDance();
    else soundEngine.playWave();
    emoteRef.current = { type, seq: emoteRef.current.seq + 1 };
  };

  const handleInteract = () => {
    soundEngine.unlock();
    if (nearbyPeer) {
      soundEngine.playScan();
      setScannerOpen(true);
      return;
    }
    if (!nearbyStation) return;

    switch (nearbyStation.kind) {
      case 'clue_scroll':
        soundEngine.playCollect();
        setCollectedScrolls((prev) => [...prev, nearbyStation.id]);
        addLocalClue({
          clue_id: `scroll_${Date.now()}`,
          clue_text: `Mystery Island Scroll: ${state.targetHint}`,
          is_poison: false,
          source_edge: 'MYSTERY-ISLE',
          round_num: 1,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        notify('Clue Scroll Collected! Check your Quest Journal.', { tone: 'clue' });
        setNearbyStation(null);
        break;
      case 'bonfire':
        setDancedBonfire(true);
        triggerEmote('dance');
        notify('Quest updated: Bonfire Dance Party!', { tone: 'match' });
        break;
      case 'lighthouse':
        setVisitedLighthouse(true);
        soundEngine.playClueReveal();
        notify(`Cipher: ${state.halfCipher}`, { subtext: state.targetHint, tone: 'match', durationMs: 7000 });
        break;
      case 'scanner':
      case 'welcome':
        setScannerOpen(true);
        break;
      case 'chest':
        navigate(`/clues/${roomCode}`);
        break;
      case 'stage':
        navigate(`/tribunal/${roomCode}`);
        break;
      case 'stall':
        soundEngine.playCollect();
        triggerEmote('celebrate');
        notify('Grabbed warm winter cocoa! +100 Cozy Vibes.', { tone: 'info' });
        break;
    }
  };

  const handleSignalJam = async () => {
    soundEngine.unlock();
    setJamBusy(true);
    try {
      await api.signalJam(roomCode);
      notify('Signal Jam unleashed for 60s!', { tone: 'alert' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Jam failed.', { tone: 'error', persistent: true });
    } finally {
      setJamBusy(false);
    }
  };

  // Keyboard E interaction
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e' && (nearbyStation || nearbyPeer)) {
        handleInteract();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const quests = [
    { label: 'Visit Matchmaking Lighthouse', done: visitedLighthouse },
    { label: 'Collect Clue Scroll (Mystery Isle)', done: collectedScrolls.length > 0 },
    { label: 'Dance at Bonfire Plaza', done: dancedBonfire },
    { label: 'Complete QR Handshake', done: state.handshakesCompleted > 0 },
  ];
  const questsDone = quests.filter((q) => q.done).length;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      {/* FULL-SCREEN EXPLORABLE 3D ISLAND ARCHIPELAGO */}
      <IslandWorld3D
        mode="explore"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
        myRole={state.role}
        peers={peers}
        collectedScrolls={collectedScrolls}
        joystickInputRef={joystickRef}
        jumpTriggerRef={jumpRef}
        emoteTriggerRef={emoteRef}
        onNearbyStationChange={setNearbyStation}
        onNearbyPeerChange={setNearbyPeer}
      />

      {/* TOP-LEFT: Player Identity HUD Pill */}
      <div className="fixed top-3 left-3 z-20 flex items-center gap-2">
        <div
          className="game-hud-pill rounded-2xl px-3 py-1.5 flex items-center gap-2"
          style={{ borderColor: isImpostor ? '#D9384F' : '#593822' }}
        >
          <span
            className="w-8 h-8 rounded-xl border-2 border-[#4A2C18] flex items-center justify-center text-white"
            style={{ backgroundColor: isImpostor ? '#F04E5E' : '#1FAF73' }}
          >
            {isImpostor ? <Theater className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
          </span>
          <div className="leading-tight">
            <p className="font-display font-bold text-xs text-[#2D241E]">{state.codename}</p>
            <p className="font-mono text-[9px] font-bold uppercase" style={{ color: isImpostor ? '#F04E5E' : '#1FAF73' }}>
              {isImpostor ? 'Impostor' : 'Agent'} &bull; {state.halfCipher}
            </p>
          </div>
        </div>
      </div>

      {/* TOP-RIGHT: Player Count, 20:00 Timer, Audio, Host */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5">
        <div className="game-hud-pill rounded-2xl px-2.5 py-1.5 font-mono text-xs font-bold inline-flex items-center gap-1">
          <Users className="w-3.5 h-3.5 text-[#1FAF73]" /> {state.lobbyCount}
        </div>
        <div className="game-hud-pill rounded-2xl px-2.5 py-1.5 font-mono text-xs font-bold inline-flex items-center gap-1 bg-[#FFF3D4]">
          <Clock className="w-3.5 h-3.5 text-[#FF9A3C]" /> {formatTimer(state.timerEndTs - now)}
        </div>
        <AudioControlPill />
      </div>

      {/* LEFT-MIDDLE: Compact Quest Tracker Button */}
      <div className="fixed top-16 left-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            setJournalOpen(true);
          }}
          className="game-btn px-3 py-1.5 rounded-xl bg-[#FFD166] text-[#2D241E] text-[11px] inline-flex items-center gap-1.5"
        >
          <ScrollText className="w-3.5 h-3.5" /> Quests ({questsDone}/{quests.length})
        </button>
        <button
          type="button"
          onClick={() => navigate(`/clues/${roomCode}`)}
          className="game-btn px-3 py-1.5 rounded-xl bg-[#FFFCF4] text-[#2D241E] text-[11px] inline-flex items-center gap-1.5"
        >
          <FileWarning className="w-3.5 h-3.5 text-[#FF9A3C]" /> Clues ({state.clues.length})
        </button>
        <button
          type="button"
          onClick={() => navigate(`/tribunal/${roomCode}`)}
          className="game-btn px-3 py-1.5 rounded-xl bg-[#F04E5E] text-white text-[11px] inline-flex items-center gap-1.5"
        >
          <Vote className="w-3.5 h-3.5" /> 20s Vote
        </button>

        {isImpostor && (
          <button
            type="button"
            disabled={jamBusy}
            onClick={handleSignalJam}
            className="game-btn px-3 py-1.5 rounded-xl bg-[#4A1221] text-[#FFD6DF] text-[11px] inline-flex items-center gap-1.5"
          >
            <RadioTower className="w-3.5 h-3.5" /> Signal Jam
          </button>
        )}

        {mockMode && (
          <button
            type="button"
            onClick={() => setDemoRole(isImpostor ? 'AGENT' : 'IMPOSTOR')}
            className="px-2.5 py-1 rounded-lg bg-[#FFFCF4]/90 border border-[#593822] text-[9px] font-mono font-bold"
          >
            Flip Role ({isImpostor ? 'Imp' : 'Agt'})
          </button>
        )}
      </div>

      {/* CENTER-BOTTOM CONTEXTUAL INTERACTION PROMPT */}
      <AnimatePresence>
        {(nearbyStation || nearbyPeer) && (
          <motion.button
            type="button"
            initial={{ y: 20, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0 }}
            onClick={handleInteract}
            className="game-btn fixed bottom-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-full bg-[#52C44D] text-white text-sm uppercase inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {nearbyPeer ? `Meet ${nearbyPeer.codename} (QR)` : nearbyStation!.prompt}
          </motion.button>
        )}
      </AnimatePresence>

      {/* BOTTOM-LEFT: Mobile Virtual Joystick + Desktop Hint */}
      <div className="fixed bottom-4 left-4 z-20 flex flex-col items-start gap-1">
        <VirtualJoystick inputRef={joystickRef} size={100} />
        <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#FFFCF4]/85 border border-[#593822] text-[9px] font-mono font-bold text-[#4A2C18]">
          WASD / Drag Camera / Space Jump
        </span>
      </div>

      {/* BOTTOM-RIGHT: Chunky Arcade Action Buttons */}
      <div className="fixed bottom-5 right-4 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => triggerEmote('dance')}
            aria-label="Dance"
            className="game-btn w-12 h-12 rounded-2xl bg-[#FF9A3C] text-[#2D241E] flex items-center justify-center"
          >
            <Music2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            aria-label="Scan QR"
            className="game-btn w-12 h-12 rounded-2xl bg-[#2EC4C6] text-[#2D241E] flex items-center justify-center"
          >
            <QrCode className="w-5 h-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            jumpRef.current += 1;
          }}
          className="game-btn px-5 py-3.5 rounded-2xl bg-[#FFD166] text-[#2D241E] text-sm uppercase inline-flex items-center gap-1.5"
        >
          <ArrowUp className="w-5 h-5" /> Jump
        </button>
      </div>

      {/* Slide-out RPG Quest Journal Drawer */}
      <AnimatePresence>
        {journalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setJournalOpen(false)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="game-panel rounded-3xl p-5 w-full max-w-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl flex items-center gap-2">
                  <Compass className="w-5 h-5 text-[#1FAF73]" /> Quest Journal
                </h2>
                <button
                  type="button"
                  onClick={() => setJournalOpen(false)}
                  className="p-1 rounded-lg bg-[#FFF3D4] border-2 border-[#593822]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#FFF3D4] border-2 border-[#C9A87C] p-3 space-y-1">
                <span className="text-[10px] font-mono font-bold uppercase text-[#F04E5E]">
                  {isImpostor ? 'AI Bluff Whisper' : 'Your Match Clue'}
                </span>
                <p className="text-xs font-bold leading-snug text-[#2D241E]">
                  {isImpostor ? state.bluffTip : state.targetHint}
                </p>
              </div>

              <div className="space-y-1.5">
                {quests.map((q) => (
                  <div
                    key={q.label}
                    className={`px-3 py-2 rounded-xl border-2 text-xs font-bold flex items-center justify-between ${
                      q.done ? 'bg-[#E6FAF0] border-[#1FAF73] text-[#157850]' : 'bg-white border-[#D4B48C]'
                    }`}
                  >
                    <span>{q.label}</span>
                    <span>{q.done ? '✓' : '○'}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="Scan Partner QR / PIN"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />
    </div>
  );
};
