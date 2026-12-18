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

  async seedBots(code: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.seedBots(code);
    return requestJson(`/rooms/${encodeURIComponent(code)}/seed-bots`, {
      method: 'POST',
    });
  },

  async launchMission(code: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.launchMission(code);
    return requestJson(`/rooms/${encodeURIComponent(code)}/launch`, {
      method: 'POST',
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

  async dropPlayer(code: string, playerId?: string): Promise<unknown> {
    if (isMockModeEnabled()) return mockStore.dropPlayer(code);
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
};
