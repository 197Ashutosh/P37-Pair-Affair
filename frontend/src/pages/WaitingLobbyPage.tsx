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
import { IslandWorld3D, type WorldPeerPlayer } from '../game/IslandWorld3D';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

/** Live 3D Harbour Waiting Lobby — your adorable 3D avatar waves at real peers! */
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
    soundEngine.startAmbient(theme.ambientMood);
  }, [roomCode, setRoomMeta, syncFromMock, theme.ambientMood]);

  // Real connected peers standing on the island harbour/town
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
        subtext: 'Roles assigned! Entering the island hunt.',
        tone: 'match',
      });
      navigate(`/briefing/${roomCode}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Need at least 2 real players.', {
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
              notify(pickRandom(MATCHMAKING_LINES[state.eventCategory]), {
                subtext: 'Welcome to Arrival Harbor!',
                tone: 'match',
              });
            }}
          />
        )}
      </AnimatePresence>

      {/* LIVE 3D ARRIVAL HARBOR */}
      <IslandWorld3D
        mode="lobby"
        themeId={state.themeId}
        myCodename={state.codename}
        myAvatar={state.avatar}
        peers={peers}
      />

      {/* Minimal Top HUD */}
      <div className="fixed top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
        <div className="game-hud-pill rounded-2xl px-3 py-1.5 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#52C44D] animate-pulse" />
          <span className="font-display font-bold text-sm text-[#2D241E]">
            Arrival Harbor &bull; {roomCode}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="game-hud-pill rounded-2xl px-3 py-1.5 font-mono text-xs font-bold inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1FAF73]" /> {state.lobbyCount}
          </div>
          <AudioControlPill />
        </div>
      </div>

      {/* Bottom Floating Play Buttons */}
      <div className="fixed inset-x-0 bottom-5 z-20 px-4 flex flex-col items-center gap-2.5">
        <p className="game-hud-pill rounded-full px-4 py-1 text-xs font-display font-bold text-[#2D241E]">
          Waiting for host to start the 20-minute mystery!
        </p>

        <div className="flex items-center gap-2.5 w-full max-w-sm">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="game-btn px-4 py-3.5 rounded-2xl bg-[#FFFCF4] text-[#2D241E] text-sm inline-flex items-center gap-1.5"
          >
            <QrCode className="w-5 h-5 text-[#F04E5E]" /> My QR
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleLaunch}
            className="game-btn flex-1 py-3.5 rounded-2xl bg-[#52C44D] text-white text-lg uppercase inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Play className="w-5 h-5 fill-white" /> {busy ? 'Matching...' : 'START HUNT!'}
          </button>
        </div>
      </div>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="Harbor QR Station"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />
    </div>
  );
};
