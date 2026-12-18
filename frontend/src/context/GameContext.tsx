import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useGameSocket } from '../hooks/useGameSocket';
import { isMockModeEnabled } from '../hooks/useMockMode';
import { mockStore, type ClueRecord } from '../services/mockStore';
import type { DeclassifiedResponse, PlayerRole, WsEvent } from '../types/game';

interface TribunalCandidate {
  player_id: string;
  codename: string;
  outfit_tag: string;
}

interface AutoHealNotice {
  healMs: number;
  message: string;
}

interface GameState {
  roomCode: string;
  eventTheme: string;
  playerId: string;
  codename: string;
  token: string;
  role: PlayerRole;
  round: number;
  halfCipher: string;
  targetHint: string;
  bluffTip: string;
  myPin: string;
  timerEndTs: number;
  lobbyCount: number;
  lobbyCodenames: string[];
  signalJamMessage: string | null;
  autoHealNotice: AutoHealNotice | null;
  clues: ClueRecord[];
  tribunalCandidates: TribunalCandidate[];
  tribunalTimerSec: number;
  declassified: DeclassifiedResponse | null;
}

interface GameContextValue {
  state: GameState;
  wsConnected: boolean;
  setRoomMeta: (roomCode: string, eventTheme?: string) => void;
  setPlayerJoined: (payload: {
    roomCode: string;
    playerId: string;
    token: string;
    codename: string;
    lobbyCount: number;
  }) => void;
  setDemoRole: (role: PlayerRole) => void;
  addLocalClue: (clue: ClueRecord) => void;
  toggleClueFlag: (clueId: string) => void;
  clearSignalJam: () => void;
  clearAutoHeal: () => void;
  syncFromMock: (code: string) => void;
}

const SESSION_KEY = 'pair_affair_session_v1';

function loadSession(): Partial<GameState> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Partial<GameState>) : {};
  } catch {
    return {};
  }
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSession = loadSession();
  const initialCode = (initialSession.roomCode || 'WINTER').toUpperCase();
  const mockSnap = isMockModeEnabled() ? mockStore.getRoomSnapshot(initialCode) : null;

  const [state, setState] = useState<GameState>({
    roomCode: initialCode,
    eventTheme: initialSession.eventTheme || mockSnap?.event_theme || 'Christmas & NYE Winter Party',
    playerId: initialSession.playerId || mockSnap?.my_player_id || 'player_you',
    codename: initialSession.codename || 'WinterSpark',
    token: initialSession.token || '',
    role: initialSession.role || mockSnap?.my_role || 'AGENT',
    round: initialSession.round || mockSnap?.round_num || 1,
    halfCipher: initialSession.halfCipher || mockSnap?.my_half_cipher || 'FROST-9K',
    targetHint:
      initialSession.targetHint ||
      mockSnap?.my_target_hint ||
      'Find the person in a warm beige trench + round glasses who bakes pixel-art cookies!',
    bluffTip:
      initialSession.bluffTip ||
      mockSnap?.my_bluff_tip ||
      'Claim you already unlocked clue #2 near the disco tree and casually blend in.',
    myPin: initialSession.myPin || mockSnap?.my_pin || '4829',
    timerEndTs: initialSession.timerEndTs || Date.now() + 20 * 60 * 1000,
    lobbyCount: mockSnap?.players.length || 7,
    lobbyCodenames: mockSnap?.players.map((p) => p.codename) || ['WinterSpark', 'FrostByte', 'GingerSnap'],
    signalJamMessage: null,
    autoHealNotice: null,
    clues: mockSnap?.clues || [],
    tribunalCandidates:
      mockSnap?.players
        .filter((p) => p.id !== (initialSession.playerId || 'player_you'))
        .slice(0, 12)
        .map((p) => ({ player_id: p.id, codename: p.codename, outfit_tag: p.outfit_tag })) || [],
    tribunalTimerSec: 60,
    declassified: null,
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          roomCode: state.roomCode,
          eventTheme: state.eventTheme,
          playerId: state.playerId,
          codename: state.codename,
          token: state.token,
          role: state.role,
          round: state.round,
          halfCipher: state.halfCipher,
          targetHint: state.targetHint,
          bluffTip: state.bluffTip,
          myPin: state.myPin,
          timerEndTs: state.timerEndTs,
        })
      );
    } catch {
      // ignore session storage errors
    }
  }, [state]);

  const handleWsEvent = useCallback((event: WsEvent) => {
    switch (event.type) {
      case 'LOBBY_UPDATE':
        setState((prev) => ({
          ...prev,
          lobbyCount: event.payload.count,
          lobbyCodenames: event.payload.codenames,
        }));
        break;
      case 'MISSION_LAUNCHED':
        setState((prev) => ({
          ...prev,
          role: event.payload.role,
          round: event.payload.round,
          halfCipher: event.payload.half_cipher,
          targetHint: event.payload.target_hint,
          bluffTip: event.payload.bluff_tip || prev.bluffTip,
          timerEndTs: event.payload.timer_end_ts,
        }));
        break;
      case 'SIGNAL_JAMMED':
        setState((prev) => ({
          ...prev,
          signalJamMessage: event.payload.active ? event.payload.message : null,
        }));
        break;
      case 'GRAPH_HEALED':
        setState((prev) => ({
          ...prev,
          halfCipher: event.payload.new_half_cipher,
          targetHint: event.payload.new_target_hint,
          autoHealNotice: {
            healMs: event.payload.heal_ms,
            message: `Auto-Healed in ${event.payload.heal_ms}ms — new target assigned!`,
          },
        }));
        break;
      case 'TRIBUNAL_START':
        setState((prev) => ({
          ...prev,
          tribunalTimerSec: event.payload.timer_sec,
          tribunalCandidates: event.payload.candidates,
        }));
        break;
      case 'GAME_DECLASSIFIED':
        setState((prev) => ({
          ...prev,
          declassified: event.payload,
        }));
        break;
      default:
        break;
    }
  }, []);

  const { connected: wsConnected } = useGameSocket({
    roomCode: state.roomCode,
    playerId: state.playerId,
    onEvent: handleWsEvent,
  });

  const setRoomMeta = useCallback((roomCode: string, eventTheme?: string) => {
    const clean = roomCode.toUpperCase();
    const snap = isMockModeEnabled() ? mockStore.getRoomSnapshot(clean) : null;
    setState((prev) => ({
      ...prev,
      roomCode: clean,
      eventTheme: eventTheme || snap?.event_theme || prev.eventTheme,
      lobbyCount: snap ? snap.players.length : prev.lobbyCount,
      lobbyCodenames: snap ? snap.players.map((p) => p.codename) : prev.lobbyCodenames,
      clues: snap ? snap.clues : prev.clues,
    }));
  }, []);

  const setPlayerJoined = useCallback(
    (payload: {
      roomCode: string;
      playerId: string;
      token: string;
      codename: string;
      lobbyCount: number;
    }) => {
      const clean = payload.roomCode.toUpperCase();
      const snap = isMockModeEnabled() ? mockStore.getRoomSnapshot(clean) : null;
      setState((prev) => ({
        ...prev,
        roomCode: clean,
        playerId: payload.playerId,
        token: payload.token,
        codename: payload.codename,
        lobbyCount: payload.lobbyCount,
        lobbyCodenames: snap ? snap.players.map((p) => p.codename) : prev.lobbyCodenames,
      }));
    },
    []
  );

  const setDemoRole = useCallback(
    (role: PlayerRole) => {
      if (isMockModeEnabled()) {
        mockStore.setDemoRole(state.roomCode, role);
      }
      setState((prev) => ({ ...prev, role }));
    },
    [state.roomCode]
  );

  const addLocalClue = useCallback((clue: ClueRecord) => {
    setState((prev) => ({
      ...prev,
      clues: [clue, ...prev.clues.filter((c) => c.clue_id !== clue.clue_id)],
    }));
  }, []);

  const toggleClueFlag = useCallback(
    (clueId: string) => {
      if (isMockModeEnabled()) {
        const updated = mockStore.toggleClueFlag(state.roomCode, clueId);
        setState((prev) => ({ ...prev, clues: updated }));
        return;
      }
      setState((prev) => ({
        ...prev,
        clues: prev.clues.map((c) =>
          c.clue_id === clueId ? { ...c, flagged_by_user: !c.flagged_by_user } : c
        ),
      }));
    },
    [state.roomCode]
  );

  const syncFromMock = useCallback((code: string) => {
    if (!isMockModeEnabled()) return;
    const snap = mockStore.getRoomSnapshot(code);
    setState((prev) => ({
      ...prev,
      roomCode: snap.room_code,
      eventTheme: snap.event_theme,
      role: snap.my_role,
      halfCipher: snap.my_half_cipher,
      targetHint: snap.my_target_hint,
      bluffTip: snap.my_bluff_tip,
      lobbyCount: snap.players.length,
      lobbyCodenames: snap.players.map((p) => p.codename),
      clues: snap.clues,
      tribunalCandidates: snap.players
        .filter((p) => p.id !== snap.my_player_id)
        .slice(0, 12)
        .map((p) => ({ player_id: p.id, codename: p.codename, outfit_tag: p.outfit_tag })),
    }));
  }, []);

  const clearSignalJam = useCallback(() => {
    setState((prev) => ({ ...prev, signalJamMessage: null }));
  }, []);

  const clearAutoHeal = useCallback(() => {
    setState((prev) => ({ ...prev, autoHealNotice: null }));
  }, []);

  return (
    <GameContext.Provider
      value={{
        state,
        wsConnected,
        setRoomMeta,
        setPlayerJoined,
        setDemoRole,
        addLocalClue,
        toggleClueFlag,
        clearSignalJam,
        clearAutoHeal,
        syncFromMock,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
