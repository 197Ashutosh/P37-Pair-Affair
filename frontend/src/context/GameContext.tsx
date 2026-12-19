import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { useToast } from '../components/ui/ToastProvider';
import { MATCHMAKING_LINES, pickRandom } from '../data/copy';
import { inferThemeFromEventText } from '../data/events';
import { useGameSocket } from '../hooks/useGameSocket';
import { isMockModeEnabled } from '../hooks/useMockMode';
import { mockStore, type ClueRecord } from '../services/mockStore';
import { soundEngine } from '../services/soundEngine';
import type { DeclassifiedResponse, PlayerRole, WsEvent } from '../types/game';
import type { AuthoritySession, AvatarConfig, EventCategoryId, ThemeId } from '../types/ui';

interface TribunalCandidate {
  player_id: string;
  codename: string;
  outfit_tag: string;
}

interface AutoHealNotice {
  healMs: number;
  message: string;
}

export interface GameState {
  roomCode: string;
  eventTheme: string;
  eventCategory: EventCategoryId;
  eventSubLabel: string;
  themeId: ThemeId;
  playerId: string;
  codename: string;
  outfitTag: string;
  avatar: AvatarConfig;
  token: string;
  joined: boolean;
  introPending: boolean;
  role: PlayerRole;
  round: number;
  halfCipher: string;
  targetHint: string;
  bluffTip: string;
  myPin: string;
  timerEndTs: number;
  tribunalEndTs: number;
  tribunalTimerSec: number;
  lobbyCount: number;
  lobbyCodenames: string[];
  signalJamMessage: string | null;
  autoHealNotice: AutoHealNotice | null;
  clues: ClueRecord[];
  suspectedIds: string[];
  tribunalCandidates: TribunalCandidate[];
  declassified: DeclassifiedResponse | null;
  handshakesCompleted: number;
  lastVotedIds: string[];
  customPrompts: string[];
}

interface GameContextValue {
  state: GameState;
  wsConnected: boolean;
  authoritySession: AuthoritySession | null;
  setRoomMeta: (roomCode: string, eventTheme?: string, category?: EventCategoryId, themeId?: ThemeId) => void;
  setEventSelection: (payload: {
    eventCategory: EventCategoryId;
    eventSubLabel: string;
    eventTheme: string;
    themeId: ThemeId;
  }) => void;
  setAvatar: (avatar: AvatarConfig) => void;
  setPlayerJoined: (payload: {
    roomCode: string;
    playerId: string;
    token: string;
    codename: string;
    outfitTag: string;
    avatar: AvatarConfig;
    lobbyCount: number;
    customPrompts?: string[];
  }) => void;
  markIntroSeen: () => void;
  setDemoRole: (role: PlayerRole) => void;
  addLocalClue: (clue: ClueRecord) => void;
  toggleClueFlag: (clueId: string) => void;
  toggleSuspect: (playerId: string) => void;
  incrementHandshake: () => void;
  recordVoteIds: (ids: string[]) => void;
  clearSignalJam: () => void;
  clearAutoHeal: () => void;
  setAuthoritySession: (session: AuthoritySession | null) => void;
  resetSession: () => void;
  syncFromMock: (code: string) => void;
}

const SESSION_KEY = 'pair_affair_session_v2';
const AUTH_KEY = 'pair_affair_authority_v1';

function loadSession(): Partial<GameState> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Partial<GameState>) : {};
  } catch {
    return {};
  }
}

function loadAuthority(): AuthoritySession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthoritySession) : null;
  } catch {
    return null;
  }
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notify } = useToast();
  const initialSession = loadSession();
  const initialCode = (initialSession.roomCode || 'WINTER').toUpperCase();
  const mockSnap = isMockModeEnabled() ? mockStore.getRoomSnapshot(initialCode) : null;
  const initialThemeName = initialSession.eventTheme || mockSnap?.event_theme || 'Christmas & NYE Winter Party';

  const [authoritySession, setAuthoritySessionState] = useState<AuthoritySession | null>(loadAuthority);

  const [state, setState] = useState<GameState>({
    roomCode: initialCode,
    eventTheme: initialThemeName,
    eventCategory: initialSession.eventCategory || 'festival',
    eventSubLabel: initialSession.eventSubLabel || 'Christmas Mixer',
    themeId: initialSession.themeId || inferThemeFromEventText(initialThemeName),
    playerId: initialSession.playerId || mockSnap?.my_player_id || '',
    codename: initialSession.codename || 'WinterSpark',
    outfitTag: initialSession.outfitTag || 'Warm beige jacket + headphones',
    avatar:
      initialSession.avatar ||
      buildAvatarFromSeed(initialSession.codename || 'WinterSpark', initialSession.outfitTag || 'jacket headphones'),
    token: initialSession.token || '',
    joined: Boolean(initialSession.joined && initialSession.playerId),
    introPending: Boolean(initialSession.introPending),
    role: initialSession.role || mockSnap?.my_role || 'AGENT',
    round: initialSession.round || mockSnap?.round_num || 1,
    halfCipher: initialSession.halfCipher || mockSnap?.my_half_cipher || 'FROST-9K',
    targetHint:
      initialSession.targetHint ||
      mockSnap?.my_target_hint ||
      'Spot someone in a warm beige trench + round glasses who bakes pixel-art cookies.',
    bluffTip:
      initialSession.bluffTip ||
      mockSnap?.my_bluff_tip ||
      'Claim you already solved the Clue Board cipher and ask who owns a yellow scarf.',
    myPin: initialSession.myPin || mockSnap?.my_pin || '4829',
    timerEndTs: initialSession.timerEndTs || Date.now() + 20 * 60 * 1000,
    tribunalEndTs: initialSession.tribunalEndTs || Date.now() + 20 * 1000,
    tribunalTimerSec: 20, // Strict 20-second final tribunal
    lobbyCount: mockSnap?.players.length || 1,
    lobbyCodenames: mockSnap?.players.map((p) => p.codename) || [],
    signalJamMessage: null,
    autoHealNotice: null,
    clues: mockSnap?.clues || [],
    suspectedIds: initialSession.suspectedIds || [],
    tribunalCandidates:
      mockSnap?.players
        .filter((p) => p.id !== (initialSession.playerId || 'player_you'))
        .slice(0, 12)
        .map((p) => ({ player_id: p.id, codename: p.codename, outfit_tag: p.outfit_tag })) || [],
    declassified: initialSession.declassified || null,
    handshakesCompleted: initialSession.handshakesCompleted || 0,
    lastVotedIds: initialSession.lastVotedIds || [],
    customPrompts: initialSession.customPrompts || [],
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          roomCode: state.roomCode,
          eventTheme: state.eventTheme,
          eventCategory: state.eventCategory,
          eventSubLabel: state.eventSubLabel,
          themeId: state.themeId,
          playerId: state.playerId,
          codename: state.codename,
          outfitTag: state.outfitTag,
          avatar: state.avatar,
          token: state.token,
          joined: state.joined,
          introPending: state.introPending,
          role: state.role,
          round: state.round,
          halfCipher: state.halfCipher,
          targetHint: state.targetHint,
          bluffTip: state.bluffTip,
          myPin: state.myPin,
          timerEndTs: state.timerEndTs,
          tribunalEndTs: state.tribunalEndTs,
          suspectedIds: state.suspectedIds,
          handshakesCompleted: state.handshakesCompleted,
          lastVotedIds: state.lastVotedIds,
          customPrompts: state.customPrompts,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const setAuthoritySession = useCallback((session: AuthoritySession | null) => {
    setAuthoritySessionState(session);
    try {
      if (session) sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
      else sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  }, []);

  const lastHandshakeToastRef = React.useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const eventCategoryRef = React.useRef<EventCategoryId>(state.eventCategory);
  eventCategoryRef.current = state.eventCategory;

  const handleWsEvent = useCallback(
    (event: WsEvent) => {
      switch (event.type) {
        case 'LOBBY_UPDATE':
          setState((prev) => ({
            ...prev,
            lobbyCount: event.payload.count,
            lobbyCodenames: event.payload.codenames,
          }));
          break;
        case 'MISSION_LAUNCHED': {
          soundEngine.playMatch();
          const rawEndTs = event.payload.timer_end_ts;
          const normalizedEndTs =
            typeof rawEndTs === 'number' && rawEndTs > 0
              ? rawEndTs < 1e12
                ? rawEndTs * 1000
                : rawEndTs
              : Date.now() + 20 * 60 * 1000;
          const maybePin = (event.payload as { pin_4digit?: string }).pin_4digit;
          setState((prev) => ({
            ...prev,
            role: event.payload.role,
            round: event.payload.round,
            halfCipher: event.payload.half_cipher,
            myPin: maybePin || prev.myPin,
            targetHint: event.payload.target_hint,
            bluffTip: event.payload.bluff_tip || prev.bluffTip,
            timerEndTs: normalizedEndTs,
          }));
          notify(pickRandom(MATCHMAKING_LINES[eventCategoryRef.current]), {
            subtext: `Match locked — ${event.payload.round === 1 ? '20-min hunt active!' : 'Graph updated!'}`,
            tone: 'match',
            durationMs: 6000,
          });
          break;
        }
        case 'HANDSHAKE_SYNC': {
          const key = event.payload.edge_id;
          const now = Date.now();
          if (lastHandshakeToastRef.current.key === key && now - lastHandshakeToastRef.current.ts < 2500) {
            break;
          }
          lastHandshakeToastRef.current = { key, ts: now };
          soundEngine.playHandshakeBurst();
          notify('Signal Synced! Challenge unlocked.', {
            subtext: `Edge ${event.payload.edge_id} verified live`,
            tone: 'clue',
            durationMs: 5500,
          });
          break;
        }
        case 'SIGNAL_JAMMED':
          soundEngine.playSignalJam();
          setState((prev) => ({
            ...prev,
            signalJamMessage: event.payload.active ? event.payload.message : null,
          }));
          break;
        case 'GRAPH_HEALED':
          soundEngine.playAutoHeal();
          notify(`Auto-Healed in ${event.payload.heal_ms}ms!`, {
            subtext: 'Your target left — a fresh match has been wired straight to you.',
            tone: 'heal',
            durationMs: 7000,
          });
          setState((prev) => ({
            ...prev,
            halfCipher: event.payload.new_half_cipher,
            targetHint: event.payload.new_target_hint,
            autoHealNotice: {
              healMs: event.payload.heal_ms,
              message: `New match assigned in ${event.payload.heal_ms}ms!`,
            },
          }));
          break;
        case 'TRIBUNAL_START':
          soundEngine.playImpostorReveal();
          notify('Final Tribunal: 20 seconds to vote!', {
            subtext: 'Lock your suspects before masks shatter.',
            tone: 'alert',
            durationMs: 6500,
          });
          setState((prev) => ({
            ...prev,
            tribunalTimerSec: 20,
            tribunalEndTs: Date.now() + 20 * 1000,
            tribunalCandidates: event.payload.candidates,
          }));
          break;
        case 'GAME_DECLASSIFIED':
          soundEngine.playCelebration();
          setState((prev) => ({
            ...prev,
            declassified: event.payload,
          }));
          break;
        default:
          break;
      }
    },
    [notify]
  );

  const { connected: wsConnected } = useGameSocket({
    roomCode: state.roomCode,
    playerId: state.playerId || 'guest',
    onEvent: handleWsEvent,
  });

  const setRoomMeta = useCallback(
    (roomCode: string, eventTheme?: string, category?: EventCategoryId, themeId?: ThemeId) => {
      const clean = roomCode.toUpperCase();
      const snap = isMockModeEnabled() ? mockStore.getRoomSnapshot(clean) : null;
      setState((prev) => {
        const nextThemeName = eventTheme || snap?.event_theme || prev.eventTheme;
        return {
          ...prev,
          roomCode: clean,
          eventTheme: nextThemeName,
          eventCategory: category || prev.eventCategory,
          themeId: themeId || prev.themeId || inferThemeFromEventText(nextThemeName),
          lobbyCount: snap ? snap.players.length : prev.lobbyCount,
          lobbyCodenames: snap ? snap.players.map((p) => p.codename) : prev.lobbyCodenames,
          clues: snap ? snap.clues : prev.clues,
        };
      });
    },
    []
  );

  const setEventSelection = useCallback(
    (payload: { eventCategory: EventCategoryId; eventSubLabel: string; eventTheme: string; themeId: ThemeId }) => {
      setState((prev) => ({
        ...prev,
        ...payload,
      }));
    },
    []
  );

  const setAvatar = useCallback((avatar: AvatarConfig) => {
    setState((prev) => ({ ...prev, avatar }));
  }, []);

  const setPlayerJoined = useCallback(
    (payload: {
      roomCode: string;
      playerId: string;
      token: string;
      codename: string;
      outfitTag: string;
      avatar: AvatarConfig;
      lobbyCount: number;
      customPrompts?: string[];
    }) => {
      const clean = payload.roomCode.toUpperCase();
      const snap = isMockModeEnabled() ? mockStore.getRoomSnapshot(clean) : null;
      setState((prev) => ({
        ...prev,
        roomCode: clean,
        playerId: payload.playerId,
        token: payload.token,
        codename: payload.codename,
        outfitTag: payload.outfitTag,
        avatar: payload.avatar,
        joined: true,
        introPending: true,
        lobbyCount: payload.lobbyCount,
        lobbyCodenames: snap ? snap.players.map((p) => p.codename) : prev.lobbyCodenames,
        customPrompts: payload.customPrompts || prev.customPrompts,
      }));
    },
    []
  );

  const markIntroSeen = useCallback(() => {
    setState((prev) => ({ ...prev, introPending: false }));
  }, []);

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

  const toggleSuspect = useCallback((playerId: string) => {
    setState((prev) => ({
      ...prev,
      suspectedIds: prev.suspectedIds.includes(playerId)
        ? prev.suspectedIds.filter((id) => id !== playerId)
        : [...prev.suspectedIds, playerId],
    }));
  }, []);

  const incrementHandshake = useCallback(() => {
    setState((prev) => ({ ...prev, handshakesCompleted: prev.handshakesCompleted + 1 }));
  }, []);

  const recordVoteIds = useCallback((ids: string[]) => {
    setState((prev) => ({ ...prev, lastVotedIds: ids }));
  }, []);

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

  const resetSession = useCallback(() => {
    soundEngine.stopAmbient();
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setState((prev) => ({
      ...prev,
      joined: false,
      playerId: '',
      token: '',
      introPending: false,
      suspectedIds: [],
      handshakesCompleted: 0,
      lastVotedIds: [],
      declassified: null,
    }));
  }, []);

  return (
    <GameContext.Provider
      value={{
        state,
        wsConnected,
        authoritySession,
        setRoomMeta,
        setEventSelection,
        setAvatar,
        setPlayerJoined,
        markIntroSeen,
        setDemoRole,
        addLocalClue,
        toggleClueFlag,
        toggleSuspect,
        incrementHandshake,
        recordVoteIds,
        clearSignalJam,
        clearAutoHeal,
        setAuthoritySession,
        resetSession,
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
