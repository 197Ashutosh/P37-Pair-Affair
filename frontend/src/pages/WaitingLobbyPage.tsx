import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Play, QrCode, Radio, Sparkles, Users } from 'lucide-react';
import { BollywoodIntro } from '../components/fx/BollywoodIntro';
import { SocialHQMap, type HQPlayerDot } from '../components/hq/SocialHQMap';
import { FestiveShell } from '../components/layout/FestiveShell';
import { PersistentQRScanner } from '../components/scanner/PersistentQRScanner';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { MATCHMAKING_LINES, pickRandom } from '../data/copy';
import { getTheme } from '../data/themes';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';
import { soundEngine } from '../services/soundEngine';

export const WaitingLobbyPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setRoomMeta, markIntroSeen, syncFromMock } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRoomMeta(roomCode);
    syncFromMock(roomCode);
    soundEngine.startAmbient(theme.ambientMood);
    return () => {
      // Keep audio gentle; cleaned up on leaving game
    };
  }, [roomCode, setRoomMeta, syncFromMock, theme.ambientMood]);

  // Real connected players displayed as expressive mini-me avatars inside the 2.5D HQ
  const hqPlayers: HQPlayerDot[] = useMemo(() => {
    const names = state.lobbyCodenames.length ? state.lobbyCodenames : [state.codename];
    return names.map((name, idx) => ({
      id: name === state.codename ? state.playerId || 'player_you' : `peer_${idx}_${name}`,
      codename: name,
      outfit_tag: name === state.codename ? state.outfitTag : '',
      isMe: name === state.codename,
      status: 'ACTIVE',
    }));
  }, [state.lobbyCodenames, state.codename, state.playerId, state.outfitTag]);

  // Animated tentative matchmaking links between connected avatars
  const liveEdges = useMemo(() => {
    const pairs: Array<{ source: string; target: string; status: 'ASSIGNED' }> = [];
    for (let i = 0; i + 1 < hqPlayers.length; i += 2) {
      pairs.push({ source: hqPlayers[i].id, target: hqPlayers[i + 1].id, status: 'ASSIGNED' });
    }
    return pairs;
  }, [hqPlayers]);

  const handleLaunchGame = async () => {
    soundEngine.unlock();
    setBusy(true);
    try {
      await api.launchMission(roomCode, 1);
      soundEngine.playMatch();
      notify(pickRandom(MATCHMAKING_LINES[state.eventCategory]), {
        subtext: 'Roles assigned! Brace for your reveal.',
        tone: 'match',
        durationMs: 6500,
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
    <>
      <AnimatePresence>
        {state.introPending && (
          <BollywoodIntro
            codename={state.codename}
            eventLabel={state.eventSubLabel || state.eventTheme}
            theme={theme}
            onComplete={() => {
              markIntroSeen();
              notify(pickRandom(MATCHMAKING_LINES[state.eventCategory]), {
                subtext: 'Waiting HQ live — keep your QR ready!',
                tone: 'match',
                durationMs: 6500,
              });
            }}
          />
        )}
      </AnimatePresence>

      <FestiveShell scene="lobby" showNav={false}>
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          {/* Status Strip */}
          <div
            className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0"
            style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.success }}>
                <Radio className="w-3 h-3 animate-pulse" /> {theme.label}
              </span>
              <h1 className="font-display font-bold text-base truncate" style={{ color: theme.ink }}>
                {state.lobbyCount} Real {state.lobbyCount === 1 ? 'Agent' : 'Agents'} in HQ
              </h1>
            </div>
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-mono text-xs font-bold shrink-0"
              style={{ backgroundColor: `${theme.primary}20`, color: theme.primary }}
            >
              <Users className="w-3.5 h-3.5" /> {state.lobbyCount}
            </div>
          </div>

          {/* 2.5D Isometric Social HQ with Living Mini-Me Avatars & Animated Connections */}
          <div className="flex-1 min-h-0 flex flex-col justify-center">
            <SocialHQMap
              players={hqPlayers}
              edges={liveEdges}
              theme={theme}
              onSelectZone={(zone) => {
                soundEngine.playTap();
                if (zone === 'portal' || zone === 'scanner') setScannerOpen(true);
                else if (zone === 'clues') notify('Clue Board unlocks once the hunt begins!', { tone: 'clue' });
                else if (zone === 'lounge') notify('Warm up by the bonfire while AI pairs the room.', { tone: 'info' });
                else notify('The reveal stage activates after the 20s final vote.', { tone: 'info' });
              }}
              onSelectPlayer={(p) => {
                soundEngine.playTap();
                notify(p.isMe ? `That's you — Agent ${p.codename}!` : `${p.codename} is exploring HQ.`, {
                  subtext: p.outfit_tag || 'Role sealed until launch.',
                  tone: 'info',
                });
              }}
            />
          </div>

          {/* Persistent Scanner + Real-Player Launch Controls */}
          <div
            className="rounded-2xl p-3 space-y-2 shrink-0"
            style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <div className="flex items-center justify-between text-[10px] font-mono" style={{ color: theme.inkMuted }}>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" style={{ color: theme.accent }} />
                {mockMode ? 'Mock Mode Preview' : 'Live Production • Real Players Only'}
              </span>
              <span className="uppercase">PIN {state.myPin}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setScannerOpen(true);
                }}
                className="py-2.5 rounded-xl bg-white/10 border border-white/20 hover:border-[#F4A261]/60 font-display font-bold text-xs inline-flex items-center justify-center gap-1.5"
                style={{ color: theme.ink }}
              >
                <QrCode className="w-4 h-4 text-[#F4A261]" /> Scanner / My QR
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleLaunchGame}
                className="py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                style={{ backgroundColor: theme.secondary, color: '#0E1726' }}
              >
                <Play className="w-4 h-4" /> {busy ? 'Matching...' : 'Launch Hunt'}
              </button>
            </div>
          </div>
        </div>
      </FestiveShell>

      <PersistentQRScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        myQrPayload={`PAIR-AFFAIR:${roomCode}:${state.playerId || 'guest'}:${state.myPin}`}
        myPin={state.myPin}
        title="HQ Scanning Station"
        onSubmitCode={(val) => {
          setScannerOpen(false);
          navigate(`/handshake/EDGE-${val.slice(-4)}`);
        }}
      />
    </>
  );
};
