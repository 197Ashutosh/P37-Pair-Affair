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

  useEffect(() => {
    setRoomMeta(roomCode);
    syncFromMock(roomCode);
    soundEngine.startAmbient('christmas');
  }, [roomCode, setRoomMeta, syncFromMock]);

  const peers: WorldPeerPlayer[] = useMemo(() => {
    return state.lobbyCodenames
      .filter((name) => name !== state.codename)
      .map((name, i) => ({
        id: `peer_${i}_${name}`,
        codename: name,
        avatar: buildAvatarFromSeed(name),
        status: 'ACTIVE',
      }));
  }, [state.lobbyCodenames, state.codename]);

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
              notify("IT'S GIVING CHRISTMAS ENERGY.", {
                subtext: 'Christmas Winter Street — real players checking in live.',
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
        <div className="urban-pill rounded-full px-3.5 py-1.5 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#208B64] animate-pulse" />
          <span className="font-display font-bold text-xs">
            Christmas Winter Street &bull; {roomCode}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="urban-pill rounded-full px-3 py-1.5 font-mono text-xs font-bold inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#E8B84B]" /> {state.lobbyCount}
          </div>
          <AudioControlPill />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-6 z-20 px-4 flex flex-col items-center gap-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FAF3E8] drop-shadow">
          Mingle IRL while players arrive &bull; {state.lobbyCount} connected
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
            onClick={handleLaunch}
            className="urban-cta flex-1 py-3.5 rounded-2xl bg-[#E0534A] text-white text-sm uppercase inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-white" /> {busy ? 'Matching...' : 'Launch City Game'}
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
