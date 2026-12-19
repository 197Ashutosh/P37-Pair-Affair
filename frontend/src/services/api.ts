import { isMockModeEnabled } from '../hooks/useMockMode';
import type {
  CedarTestResponse,
  CreateRoomRequest,
  CreateRoomResponse,
  DeclassifiedResponse,
  HandshakeRequest,
  HandshakeResponse,
  HostGraphResponse,
  JoinRoomRequest,
  JoinRoomResponse,
  PuzzleLockRequest,
  PuzzleLockResponse,
  VoteRequest,
} from '../types/game';
import { mockStore } from './mockStore';

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000').replace(
  /\/+$/,
  ''
);

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `API error ${res.status} on ${path}`);
  }
  return (await res.json()) as T;
}

export interface AuthorityAuthResponse {
  authenticated: boolean;
  authority_name: string;
  token: string;
  mode: 'server' | 'demo-preview';
  message?: string;
}

export const api = {
  async health(): Promise<{ status: string }> {
    if (isMockModeEnabled()) return { status: 'ok' };
    return requestJson<{ status: string }>('/health');
  },

  async createRoom(body: CreateRoomRequest): Promise<CreateRoomResponse> {
    if (isMockModeEnabled()) return mockStore.createRoom(body);
    return requestJson<CreateRoomResponse>('/rooms', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async joinRoom(code: string, body: JoinRoomRequest): Promise<JoinRoomResponse> {
    if (isMockModeEnabled()) return mockStore.joinRoom(code, body);
    return requestJson<JoinRoomResponse>(`/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  /** Isolated mock-only fixture helper. Live production uses real human players only. */
  async seedBots(code: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.seedBots(code);
    throw new Error('Seed bots is disabled in live production mode. Only real players may join.');
  },

  async launchMission(code: string, roundNum = 1): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.launchMission(code);
    return requestJson(`/rooms/${encodeURIComponent(code)}/launch`, {
      method: 'POST',
      body: JSON.stringify({ round_num: roundNum }),
    });
  },

  async handshake(code: string, body: HandshakeRequest): Promise<HandshakeResponse> {
    if (isMockModeEnabled()) return mockStore.handshake(code, body);
    return requestJson<HandshakeResponse>(`/rooms/${encodeURIComponent(code)}/handshake`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async puzzleLock(code: string, body: PuzzleLockRequest): Promise<PuzzleLockResponse> {
    if (isMockModeEnabled()) return mockStore.puzzleLock(code, body);
    return requestJson<PuzzleLockResponse>(`/rooms/${encodeURIComponent(code)}/puzzle-lock`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async signalJam(code: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.signalJam(code);
    return requestJson(`/rooms/${encodeURIComponent(code)}/signal-jam`, {
      method: 'POST',
    });
  },

  /** Also serves as backend revocation trigger (marks player DROPPED and triggers Auto-Heal). */
  async dropPlayer(code: string, playerId?: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.dropPlayer(code, playerId);
    return requestJson(`/rooms/${encodeURIComponent(code)}/drop-player`, {
      method: 'POST',
      body: JSON.stringify(playerId ? { player_id: playerId } : {}),
    });
  },

  async cedarTest(code: string): Promise<CedarTestResponse> {
    if (isMockModeEnabled()) return mockStore.cedarTest(code);
    return requestJson<CedarTestResponse>(`/rooms/${encodeURIComponent(code)}/cedar-test`, {
      method: 'POST',
    });
  },

  async submitVote(code: string, body: VoteRequest): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.submitVote(code, body);
    return requestJson(`/rooms/${encodeURIComponent(code)}/vote`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async getDeclassified(code: string, playerId: string): Promise<DeclassifiedResponse> {
    if (isMockModeEnabled()) return mockStore.getDeclassified(code, playerId);
    return requestJson<DeclassifiedResponse>(
      `/rooms/${encodeURIComponent(code)}/declassified/${encodeURIComponent(playerId)}`
    );
  },

  async getHostGraph(code: string): Promise<HostGraphResponse> {
    if (isMockModeEnabled()) return mockStore.getHostGraph(code);
    return requestJson<HostGraphResponse>(`/rooms/${encodeURIComponent(code)}/host-graph`);
  },

  /**
   * Server-side Authority Authentication.
   * Security guarantee: The authority access code is NEVER embedded or verified inside frontend code.
   * Live backend must implement POST /authority/login returning { authenticated, authority_name, token }.
   */
  async authorityLogin(authorityName: string, accessCode: string, roomCode: string): Promise<AuthorityAuthResponse> {
    if (isMockModeEnabled()) {
      if (!accessCode.trim() || accessCode.trim().length < 4) {
        throw new Error('Enter your server-issued authority access code.');
      }
      return {
        authenticated: true,
        authority_name: authorityName.trim() || 'Room Authority',
        token: `mock-auth-${roomCode}-${Date.now()}`,
        mode: 'demo-preview',
        message: 'Mock Mode preview active — live code verification requires backend POST /authority/login.',
      };
    }

    try {
      const res = await requestJson<{ authenticated: boolean; authority_name?: string; token?: string; message?: string }>(
        '/authority/login',
        {
          method: 'POST',
          body: JSON.stringify({
            authority_name: authorityName.trim(),
            access_code: accessCode.trim(),
            room_code: roomCode.toUpperCase(),
          }),
        }
      );
      if (!res.authenticated || !res.token) {
        throw new Error(res.message || 'Authority access code rejected by server.');
      }
      return {
        authenticated: true,
        authority_name: res.authority_name || authorityName.trim() || 'Authority',
        token: res.token,
        mode: 'server',
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authority verification unavailable.';
      if (msg.includes('404')) {
        throw new Error(
          'Backend endpoint POST /authority/login is not deployed yet. Add server-side authority code validation on FastAPI before enabling live authority logins.'
        );
      }
      throw new Error(msg);
    }
  },
};
