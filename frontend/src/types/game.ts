export type RoomStatus = 'LOBBY' | 'ROUND1' | 'ROUND2' | 'VOTE' | 'ENDED';
export type PlayerRole = 'AGENT' | 'IMPOSTOR';
export type PlayerStatus = 'ACTIVE' | 'DROPPED';
export type EdgeStatus = 'ASSIGNED' | 'HANDSHAKED' | 'HEALED';

export interface CreateRoomRequest {
  host_name: string;
  event_theme: string;
}

export interface CreateRoomResponse {
  room_code: string;
  qr_url: string;
}

export interface JoinRoomRequest {
  codename: string;
  real_name: string;
  social_handle: string;
  outfit_tag: string;
  intent_mode: string;
  weird_hobby: string;
  music_vibe: string;
  has_skills: string[];
  wants_skills: string[];
  social_battery: number;
}

export interface JoinRoomResponse {
  player_id: string;
  token: string;
  lobby_count: number;
}

export interface HandshakeRequest {
  player_id: string;
  partner_pin_or_qr: string;
}

export interface HandshakeResponse {
  edge_id: string;
  puzzle_prompt: string;
  timer_sec: number;
  is_impostor_action_allowed: boolean;
}

export interface PuzzleLockRequest {
  edge_id: string;
  player_id: string;
  answer: string;
  keep_signal: boolean;
  plant_poison: boolean;
}

export interface PuzzleLockResponse {
  unlocked_clue: string;
  mutual_lock_hidden: boolean;
}

export interface CedarTestResponse {
  decision: 'ALLOW' | 'DENY';
  policy_id: string;
  reason: string;
}

export interface VoteRequest {
  voter_id: string;
  accused_ids: string[];
}

export interface MutualMatchCard {
  player_id: string;
  codename: string;
  real_name: string;
  social_handle: string;
  outfit_tag: string;
  synergy_pct: number;
  shared_vibe?: string;
}

export interface DeclassifiedResponse {
  impostors: Array<{ player_id: string; codename: string; outfit_tag: string }>;
  agents_won: boolean;
  my_mutual_matches: MutualMatchCard[];
}

export interface HostGraphNode {
  id: string;
  codename: string;
  role: PlayerRole;
  status: PlayerStatus;
  outfit_tag: string;
}

export interface HostGraphEdge {
  source: string;
  target: string;
  ml_score: number;
  status: EdgeStatus;
}

export interface HostGraphResponse {
  nodes: HostGraphNode[];
  edges: HostGraphEdge[];
  metrics: {
    solve_ms: number;
    heal_ms: number;
  };
  logs: string[];
}

export type WsEvent =
  | { type: 'LOBBY_UPDATE'; payload: { count: number; codenames: string[] } }
  | {
      type: 'MISSION_LAUNCHED';
      payload: {
        role: PlayerRole;
        round: number;
        half_cipher: string;
        target_hint: string;
        bluff_tip?: string;
        timer_end_ts: number;
      };
    }
  | {
      type: 'HANDSHAKE_SYNC';
      payload: {
        edge_id: string;
        status: 'PAIRED';
        puzzle_prompt: string;
        timer_sec: number;
      };
    }
  | {
      type: 'SIGNAL_JAMMED';
      payload: {
        active: boolean;
        duration_sec: number;
        message: string;
      };
    }
  | {
      type: 'GRAPH_HEALED';
      payload: {
        reason: 'TARGET_DROPPED';
        heal_ms: number;
        new_half_cipher: string;
        new_target_hint: string;
      };
    }
  | {
      type: 'TRIBUNAL_START';
      payload: {
        timer_sec: number;
        candidates: Array<{ player_id: string; codename: string; outfit_tag: string }>;
      };
    }
  | {
      type: 'GAME_DECLASSIFIED';
      payload: DeclassifiedResponse;
    };
