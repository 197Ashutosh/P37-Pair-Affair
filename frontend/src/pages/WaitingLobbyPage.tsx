import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Play, QrCode, Users } from 'lucide-react';
import { AudioControlPill } from '../components/audio/AudioControlPill';
import { buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { BollywoodIntro } from '../components/fx/BollywoodIntro';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { MATCHMAKING_LINES, pickRandom } from '../data/copy';
import { getTheme } from '../data/themes';
import { CityWorld3D, type WorldPeerPlayer } from '../game/CityWorld3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

export const WaitingLobbyPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setRoomMeta, markIntroSeen, syncFromMock } = useGame();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [liveCount, setLiveCount] = useState<number>(state.lobbyCount);
  const [liveNames, setLiveNames] = useState<string[]>(state.lobbyCodenames);

  const worldLabel =
    state.eventCategory === 'hackathon'
      ? 'Tech & Build Campus'
      : state.eventCategory === 'social'
      ? 'Social Club Arena'
      : state.eventCategory === 'custom'
      ? state.eventSubLabel || 'Custom Venue'
      : 'Festival Lights Street';

  useEffect(() => {
    setRoomMeta(roomCode);
    syncFromMock(roomCode);
    soundEngine.startAmbient(
      state.eventCategory === 'hackathon'
        ? 'hackathon'
        : state.eventCategory === 'social'
        ? 'festival'
        : state.eventCategory === 'custom'
        ? 'urban'
        : 'christmas'
    );
  }, [roomCode, state.eventCategory, setRoomMeta, syncFromMock]);

  useEffect(() => {
    setLiveCount(state.lobbyCount);
    setLiveNames(state.lobbyCodenames);
  }, [state.lobbyCount, state.lobbyCodenames]);

  useEffect(() => {
    let active = true;
    const syncLive = async () => {
      try {
        const g = await api.getHostGraph(roomCode);
        if (!active) return;
        const activeNodes = g.nodes.filter((n) => n.status === 'ACTIVE');
        if (activeNodes.length > 0) {
          setLiveCount(activeNodes.length);
          setLiveNames(activeNodes.map((n) => n.codename));
        }
      } catch {
        // Keep last known lobby state when offline
      }
    };
    void syncLive();
    const timer = window.setInterval(() => void syncLive(), 3500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [roomCode]);

  const peers: WorldPeerPlayer[] = useMemo(() => {
    return liveNames
      .filter((name) => name !== state.codename)
      .map((name, i) => ({
        id: `peer_${i}_${name}`,
        codename: name,
        avatar: buildAvatarFromSeed(name),
        status: 'ACTIVE',
      }));
  }, [liveNames, state.codename]);

  const handleLaunch = async () => {
    soundEngine.unlock();
    setBusy(true);
    try {
      await api.launchMission(roomCode, 1);
      soundEngine.playMatch();
      notify(pickRandom(MATCHMAKING_LINES[state.eventCategory]), {
        subtext: 'Roles locked. City districts are live!',
        tone: 'match',
      });
      navigate(`/briefing/${roomCode}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Need at least 2 real players to launch.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      <AnimatePresence>
        {state.introPending && (
          <BollywoodIntro
            codename={state.codename}
            eventLabel={state.eventSubLabel || state.eventTheme}
            theme={theme}
            onComplete={() => {
              markIntroSeen();
              notify(`${worldLabel.toUpperCase()} IS LIVE.`, {
                subtext: `${state.eventSubLabel || state.eventTheme} — real players checking in live.`,
                tone: 'match',
              });
            }}
          />
        )}
      </AnimatePresence>

      {/* LIVE CHRISTMAS WINTER STREET LOBBY */}
      <CityWorld3D
        mode="lobby"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
        peers={peers}
        screenHeadline="CHECK IN LIVE"
      />

      <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between gap-2">
        <div className="glass-floating rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[#FAF3E8]">
          <span className="w-2 h-2 rounded-full bg-[#22D3EE] animate-pulse" />
          <span className="font-display font-bold text-xs">
            {worldLabel} &bull; {roomCode}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="urban-pill rounded-full px-3 py-1.5 font-mono text-xs font-bold inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#E8B84B]" /> {liveCount}
          </div>
          <AudioControlPill />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-6 z-20 px-4 flex flex-col items-center gap-2.5 floating-ui-gentle">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FAF3E8] drop-shadow">
          Mingle IRL while players arrive &bull; {liveCount} connected
        </p>

        <div className="flex items-center gap-2.5 w-full max-w-sm">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="urban-pill px-4 py-3.5 rounded-2xl text-xs font-display font-bold uppercase inline-flex items-center gap-1.5"
          >
            <QrCode className="w-4 h-4 text-[#E8B84B]" /> My QR
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!state.joined && !state.playerId) {
                navigate(`/join/${roomCode}`);
                return;
              }
              void handleLaunch();
            }}
            className="urban-cta flex-1 py-3.5 rounded-2xl bg-[#E0534A] text-white text-sm uppercase inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-white" />{' '}
            {!state.joined && !state.playerId
              ? 'Join Room First'
              : busy
              ? 'Matching...'
              : 'Launch City Game'}
          </button>
        </div>
      </div>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="Venue QR Pass"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />
    </div>
  );
};
