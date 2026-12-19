import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Clock,
  FileWarning,
  MapPin,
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
  Zap,
} from 'lucide-react';
import { AudioControlPill } from '../components/audio/AudioControlPill';
import { buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { VirtualJoystick } from '../components/game/VirtualJoystick';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { CHAOS_EVENTS, type ChaosEvent } from '../game/chaosEvents';
import { DISTRICTS, type CityStationDef, type DistrictDef } from '../game/cityLayout';
import { CityWorld3D, type WorldPeerPlayer } from '../game/CityWorld3D';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * PAIR AFFAIR 2.0 — URBAN GEN-Z RPG COMPANION
 * Live 6-district city + floating world-space typography + district fast-travel
 * + physical-first QR handshake + unexpected Chaos Events + continuous soundtrack!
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
  const [activeDistrict, setActiveDistrict] = useState<DistrictDef>(DISTRICTS[0]);
  const [districtBanner, setDistrictBanner] = useState<DistrictDef | null>(DISTRICTS[0]);
  const [activeChaos, setActiveChaos] = useState<ChaosEvent | null>(null);
  const [nearbyStation, setNearbyStation] = useState<CityStationDef | null>(null);
  const [nearbyPeer, setNearbyPeer] = useState<WorldPeerPlayer | null>(null);
  const [collectedScrolls, setCollectedScrolls] = useState<string[]>([]);
  const [journalOpen, setJournalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [jamBusy, setJamBusy] = useState(false);

  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jumpRef = useRef(0);
  const emoteRef = useRef<{ type: 'wave' | 'dance' | 'celebrate'; seq: number }>({ type: 'wave', seq: 0 });
  const teleportRef = useRef<{ x: number; z: number; seq: number }>({ x: 0, z: 31, seq: 0 });
  const chaosIndexRef = useRef(0);

  useEffect(() => {
    syncFromMock(roomCode);
    soundEngine.startAmbient('christmas');
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [roomCode, syncFromMock]);

  // Dismiss district floating slogan after 3.2s
  useEffect(() => {
    if (!districtBanner) return;
    const t = window.setTimeout(() => setDistrictBanner(null), 3200);
    return () => window.clearTimeout(t);
  }, [districtBanner]);

  // Controlled Chaos Event Scheduler (never interrupts QR scanner!)
  const triggerChaos = (event?: ChaosEvent) => {
    const picked = event || CHAOS_EVENTS[chaosIndexRef.current % CHAOS_EVENTS.length];
    chaosIndexRef.current += 1;
    setActiveChaos(picked);
    if (picked.id === 'blackout') soundEngine.playBlackout();
    else if (picked.id === 'festival_surprise') soundEngine.playCelebration();
    else soundEngine.playBroadcast();

    window.setTimeout(() => {
      setActiveChaos((cur) => (cur?.id === picked.id ? null : cur));
    }, picked.durationMs);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!scannerOpen && !journalOpen) {
        triggerChaos();
      }
    }, 65_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerOpen, journalOpen]);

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

  const fastTravel = (d: DistrictDef) => {
    soundEngine.unlock();
    soundEngine.playTap();
    soundEngine.startAmbient(d.musicMood);
    setActiveDistrict(d);
    setDistrictBanner(d);
    teleportRef.current = { x: d.spawnX, z: d.spawnZ, seq: teleportRef.current.seq + 1 };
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
          clue_text: `Mystery Quarter Drop: ${state.targetHint}`,
          is_poison: false,
          source_edge: 'MYSTERY-QTR',
          round_num: 1,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        notify('Evidence collected from Mystery Quarter!', { tone: 'clue' });
        setNearbyStation(null);
        break;
      case 'bonfire':
        soundEngine.playDance();
        emoteRef.current = { type: 'dance', seq: emoteRef.current.seq + 1 };
        notify('Main stage energy unlocked!', { tone: 'match' });
        break;
      case 'lighthouse':
        soundEngine.playClueReveal();
        notify(`Cipher: ${state.halfCipher}`, { subtext: state.targetHint, tone: 'match', durationMs: 6500 });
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
        emoteRef.current = { type: 'celebrate', seq: emoteRef.current.seq + 1 };
        notify('Hot cocoa grabbed! Keep mingling IRL.', { tone: 'info' });
        break;
    }
  };

  const handleSignalJam = async () => {
    soundEngine.unlock();
    setJamBusy(true);
    try {
      await api.signalJam(roomCode);
      notify('Signal Jam deployed (60s)!', { tone: 'alert' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Jam failed.', { tone: 'error', persistent: true });
    } finally {
      setJamBusy(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e' && (nearbyStation || nearbyPeer)) handleInteract();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      {/* FULL-SCREEN LIVING 6-DISTRICT URBAN CITY */}
      <CityWorld3D
        mode="explore"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
        myRole={state.role}
        peers={peers}
        collectedScrolls={collectedScrolls}
        activeChaos={activeChaos}
        screenHeadline={isImpostor ? 'BLUFF & SURVIVE' : state.halfCipher}
        joystickInputRef={joystickRef}
        jumpTriggerRef={jumpRef}
        emoteTriggerRef={emoteRef}
        teleportRef={teleportRef}
        onDistrictChange={(d) => {
          setActiveDistrict(d);
          setDistrictBanner(d);
        }}
        onNearbyStationChange={setNearbyStation}
        onNearbyPeerChange={setNearbyPeer}
      />

      {/* TOP-LEFT: Floating Identity Typography */}
      <div className="fixed top-3 left-3 z-20 flex items-center gap-2">
        <div
          className="urban-pill rounded-full px-3 py-1.5 flex items-center gap-2"
          style={{ borderColor: isImpostor ? '#E0534A' : 'rgba(250,243,232,0.28)' }}
        >
          {isImpostor ? (
            <Theater className="w-4 h-4 text-[#FF7A8A]" />
          ) : (
            <Shield className="w-4 h-4 text-[#208B64]" />
          )}
          <span className="font-display font-bold text-xs">{state.codename}</span>
          <span className="text-[10px] font-mono font-bold text-[#E8B84B]">{state.halfCipher}</span>
        </div>
      </div>

      {/* TOP-RIGHT: Live Count + 20:00 Timer + Audio Mixer */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5">
        <div className="urban-pill rounded-full px-2.5 py-1.5 font-mono text-[11px] font-bold inline-flex items-center gap-1">
          <Users className="w-3 h-3 text-[#2FA6A8]" /> {state.lobbyCount}
        </div>
        <div className="urban-pill rounded-full px-2.5 py-1.5 font-mono text-[11px] font-bold inline-flex items-center gap-1">
          <Clock className="w-3 h-3 text-[#E8B84B]" /> {formatTimer(state.timerEndTs - now)}
        </div>
        <AudioControlPill />
      </div>

      {/* DISTRICT FAST-TRAVEL STRIP (physical-first: explore instantly without forced walking!) */}
      <div className="fixed top-14 left-3 right-3 z-20 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {DISTRICTS.map((d) => {
          const active = activeDistrict.id === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => fastTravel(d)}
              className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-display font-bold uppercase tracking-wider border transition-all inline-flex items-center gap-1 ${
                active
                  ? 'bg-[#E8B84B] text-[#1D1816] border-[#FAF3E8]/50'
                  : 'bg-[#1D1B19]/70 text-[#FAF3E8] border-white/15 backdrop-blur-md hover:border-white/40'
              }`}
            >
              <MapPin className="w-2.5 h-2.5" /> {d.shortName}
            </button>
          );
        })}
      </div>

      {/* FLOATING WORLD-SPACE DISTRICT ENTRY TYPOGRAPHY (no boxy popup!) */}
      <AnimatePresence>
        {districtBanner && !activeChaos && (
          <motion.div
            key={districtBanner.id}
            initial={{ opacity: 0, y: 12, letterSpacing: '0.18em' }}
            animate={{ opacity: 1, y: 0, letterSpacing: '0.08em' }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-[22vh] inset-x-0 z-10 pointer-events-none text-center px-20"
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#E8B84B] drop-shadow">
              {districtBanner.name}
            </p>
            <h2 className="urban-title text-xl sm:text-3xl text-[#FAF3E8] leading-tight mt-0.5">
              {districtBanner.slogan}
            </h2>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LIVE CHAOS EVENT FLOATING ANNOUNCEMENT */}
      <AnimatePresence>
        {activeChaos && (
          <motion.div
            key={activeChaos.id}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed top-[19vh] inset-x-4 z-20 pointer-events-none text-center max-w-md mx-auto"
          >
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#1D1816]"
              style={{ backgroundColor: activeChaos.accent }}
            >
              <Zap className="w-3 h-3" /> Live Chaos Event
            </span>
            <h2 className="urban-title text-3xl sm:text-4xl text-[#FAF3E8] mt-1">
              {activeChaos.headline}
            </h2>
            <p className="font-display font-semibold text-xs sm:text-sm text-[#FAF3E8]/95 drop-shadow mt-1">
              {activeChaos.subline}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT SIDE COMPACT ACTION ICONS */}
      <div className="fixed left-3 top-[102px] z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setJournalOpen(true)}
          className="urban-pill px-3 py-1.5 rounded-full text-[10px] font-display font-bold uppercase inline-flex items-center gap-1.5 hover:border-[#E8B84B]"
        >
          <ScrollText className="w-3.5 h-3.5 text-[#E8B84B]" /> Mission
        </button>
        <button
          type="button"
          onClick={() => navigate(`/clues/${roomCode}`)}
          className="urban-pill px-3 py-1.5 rounded-full text-[10px] font-display font-bold uppercase inline-flex items-center gap-1.5 hover:border-[#EE7B30]"
        >
          <FileWarning className="w-3.5 h-3.5 text-[#EE7B30]" /> Clues ({state.clues.length})
        </button>
        <button
          type="button"
          onClick={() => navigate(`/tribunal/${roomCode}`)}
          className="urban-pill px-3 py-1.5 rounded-full text-[10px] font-display font-bold uppercase inline-flex items-center gap-1.5 bg-[#E0534A]/90 border-white/25"
        >
          <Vote className="w-3.5 h-3.5" /> 20s Vote
        </button>

        {isImpostor && (
          <button
            type="button"
            disabled={jamBusy}
            onClick={handleSignalJam}
            className="urban-pill px-3 py-1.5 rounded-full text-[10px] font-display font-bold uppercase inline-flex items-center gap-1.5 bg-[#6E2233]/90 border-[#E0534A]"
          >
            <RadioTower className="w-3.5 h-3.5" /> Signal Jam
          </button>
        )}

        {mockMode && (
          <div className="flex flex-col gap-1 pt-1">
            <button
              type="button"
              onClick={() => triggerChaos()}
              className="urban-pill px-2.5 py-1 rounded-full text-[9px] font-mono uppercase text-[#E8B84B]"
            >
              ⚡ Chaos Event
            </button>
            <button
              type="button"
              onClick={() => setDemoRole(isImpostor ? 'AGENT' : 'IMPOSTOR')}
              className="urban-pill px-2.5 py-1 rounded-full text-[9px] font-mono uppercase"
            >
              Role: {isImpostor ? 'Imp' : 'Agt'}
            </button>
          </div>
        )}
      </div>

      {/* CONTEXTUAL INTERACT PROMPT */}
      <AnimatePresence>
        {(nearbyStation || nearbyPeer) && (
          <motion.button
            type="button"
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            onClick={handleInteract}
            className="urban-cta fixed bottom-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-full bg-[#208B64] text-white text-xs uppercase inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {nearbyPeer ? `Scan ${nearbyPeer.codename} IRL` : nearbyStation!.prompt}
          </motion.button>
        )}
      </AnimatePresence>

      {/* BOTTOM-LEFT: Mobile Joystick */}
      <div className="fixed bottom-4 left-4 z-20 flex flex-col items-start gap-1">
        <VirtualJoystick inputRef={joystickRef} size={94} />
        <span className="hidden sm:inline font-mono text-[9px] uppercase tracking-wider text-[#FAF3E8]/80 drop-shadow">
          WASD &bull; Drag &bull; Space
        </span>
      </div>

      {/* BOTTOM-RIGHT: Sleek Urban Action Controls (QR Primary!) */}
      <div className="fixed bottom-5 right-4 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playDance();
              emoteRef.current = { type: 'dance', seq: emoteRef.current.seq + 1 };
            }}
            aria-label="Dance"
            className="urban-pill w-11 h-11 rounded-full flex items-center justify-center hover:border-[#EE7B30]"
          >
            <Music2 className="w-4 h-4 text-[#EE7B30]" />
          </button>
          <button
            type="button"
            onClick={() => { soundEngine.unlock(); jumpRef.current += 1; }}
            aria-label="Jump"
            className="urban-pill w-11 h-11 rounded-full flex items-center justify-center hover:border-[#E8B84B]"
          >
            <ArrowUp className="w-4 h-4 text-[#E8B84B]" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="urban-cta px-5 py-3 rounded-2xl bg-[#E0534A] text-white text-xs uppercase inline-flex items-center gap-2"
        >
          <QrCode className="w-4 h-4" /> Scan Partner QR
        </button>
      </div>

      {/* Slide-in Mission Objective Drawer */}
      <AnimatePresence>
        {journalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setJournalOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="urban-sheet rounded-3xl p-5 w-full max-w-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl">
                  {isImpostor ? 'Impostor Dossier' : 'Your Real-World Mission'}
                </h2>
                <button type="button" onClick={() => setJournalOpen(false)} className="p-1 rounded-full hover:bg-black/5">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#F1E6D2] p-3.5 space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[#E0534A]">
                  {isImpostor ? 'AI Bluff Whisper' : 'Anonymous Partner Hint'}
                </span>
                <p className="text-sm font-semibold leading-snug">
                  {isImpostor ? state.bluffTip : state.targetHint}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-[#6E5542]">
                <span>Half-Cipher: <strong>{state.halfCipher}</strong></span>
                <span>PIN: <strong>{state.myPin}</strong></span>
              </div>

              <button
                type="button"
                onClick={() => { setJournalOpen(false); setScannerOpen(true); }}
                className="urban-cta w-full py-3 rounded-2xl bg-[#208B64] text-white text-xs uppercase"
              >
                Open QR Scanner
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="IRL Partner Verification"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />
    </div>
  );
};
