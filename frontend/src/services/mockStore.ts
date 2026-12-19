import type {
  CedarTestResponse,
  CreateRoomRequest,
  CreateRoomResponse,
  DeclassifiedResponse,
  HandshakeRequest,
  HandshakeResponse,
  HostGraphEdge,
  HostGraphNode,
  HostGraphResponse,
  JoinRoomRequest,
  JoinRoomResponse,
  MutualMatchCard,
  PlayerRole,
  PuzzleLockRequest,
  PuzzleLockResponse,
  RoomStatus,
  VoteRequest,
  WsEvent,
} from '../types/game';

export interface ClueRecord {
  clue_id: string;
  clue_text: string;
  is_poison: boolean;
  source_edge: string;
  round_num: number;
  flagged_by_user?: boolean;
  timestamp: string;
}

interface MockPlayer extends HostGraphNode {
  real_name: string;
  social_handle: string;
  intent_mode: string;
  weird_hobby: string;
  music_vibe: string;
  has_skills: string[];
  wants_skills: string[];
  social_battery: number;
  keep_signal?: boolean;
}

interface MockRoomState {
  room_code: string;
  host_name: string;
  event_theme: string;
  status: RoomStatus;
  round_num: number;
  players: MockPlayer[];
  edges: HostGraphEdge[];
  clues: ClueRecord[];
  logs: string[];
  solve_ms: number;
  heal_ms: number;
  my_player_id: string;
  my_role: PlayerRole;
  my_half_cipher: string;
  my_target_hint: string;
  my_bluff_tip: string;
  my_pin: string;
  signal_jam_active: boolean;
  voted_ids: string[];
}

const DEMO_BOT_PROFILES: Array<Omit<MockPlayer, 'id' | 'role' | 'status'>> = [
  {
    codename: 'FrostByte',
    real_name: 'Aarav Sharma',
    social_handle: '@aarav.builds',
    outfit_tag: 'Green puffer jacket + beanie',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Collecting vintage train tickets',
    music_vibe: 'Prateek Kuhad & Indie Pop',
    has_skills: ['AI/ML', 'Python', 'FastAPI'],
    wants_skills: ['React', 'UI/UX'],
    social_battery: 4,
    keep_signal: true,
  },
  {
    codename: 'GingerSnap',
    real_name: 'Meera Kapoor',
    social_handle: '@meera.sketchbook',
    outfit_tag: 'Warm beige trench + round glasses',
    intent_mode: 'Co-Founder',
    weird_hobby: 'Baking pixel-art cookies',
    music_vibe: 'Anuv Jain & Lo-fi Acoustic',
    has_skills: ['Figma', 'React', 'Storytelling'],
    wants_skills: ['AI/ML', 'AWS'],
    social_battery: 4,
    keep_signal: true,
  },
  {
    codename: 'DiscoChai',
    real_name: 'Rohan Malhotra',
    social_handle: '@rohan.grooves',
    outfit_tag: 'Red corduroy overshirt + headphones',
    intent_mode: 'Music-Anime Buddy',
    weird_hobby: 'Rating roadside kulhad chai stalls',
    music_vibe: 'Ritviz & Synthwave',
    has_skills: ['Video Edit', 'Sound Design'],
    wants_skills: ['Motion Graphics', 'Frontend'],
    social_battery: 5,
    keep_signal: true,
  },
  {
    codename: 'TinselFox',
    real_name: 'Ananya Verma',
    social_handle: '@ananya.cloud',
    outfit_tag: 'Navy parka + yellow scarf',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Speed-solving mirror cubes',
    music_vibe: 'Arctic Monkeys & Indie Rock',
    has_skills: ['AWS', 'DynamoDB', 'TypeScript'],
    wants_skills: ['PyTorch', 'Product Pitch'],
    social_battery: 3,
    keep_signal: false,
  },
  {
    codename: 'CocoaKnight',
    real_name: 'Kabir Nair',
    social_handle: '@kabir.nair',
    outfit_tag: 'Mustard hoodie + denim jacket',
    intent_mode: 'Chill Squad',
    weird_hobby: 'Origami dragons out of receipts',
    music_vibe: 'AP Dhillon & Hip-Hop',
    has_skills: ['React', 'Tailwind', 'Three.js'],
    wants_skills: ['Backend', 'Design'],
    social_battery: 5,
    keep_signal: true,
  },
  {
    codename: 'SleighQueen',
    real_name: 'Ishita Bose',
    social_handle: '@ishita.frames',
    outfit_tag: 'Emerald knit sweater + silver hoops',
    intent_mode: 'Co-Founder',
    weird_hobby: 'Making stop-motion LEGO reels',
    music_vibe: 'When Chai Met Toast',
    has_skills: ['Product', 'Figma', 'Copywriting'],
    wants_skills: ['Full Stack', 'AI/ML'],
    social_battery: 4,
    keep_signal: true,
  },
  {
    codename: 'BonfireBard',
    real_name: 'Devansh Joshi',
    social_handle: '@devansh.jams',
    outfit_tag: 'Plaid flannel + black cap',
    intent_mode: 'Music-Anime Buddy',
    weird_hobby: 'Composing 8-bit chiptune covers',
    music_vibe: 'Anime OSTs & J-Pop',
    has_skills: ['Rust', 'Audio', 'React'],
    wants_skills: ['Illustration', 'Game Dev'],
    social_battery: 3,
    keep_signal: false,
  },
  {
    codename: 'SnowyPixel',
    real_name: 'Tara Krishnan',
    social_handle: '@tara.pixels',
    outfit_tag: 'Cream cardigan + star hairclip',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Cataloguing cafe neon signs',
    music_vibe: 'Phoebe Bridgers & Indie',
    has_skills: ['Illustration', 'CSS', 'Framer Motion'],
    wants_skills: ['Python', 'Cloud'],
    social_battery: 2,
    keep_signal: true,
  },
  {
    codename: 'VelvetJingle',
    real_name: 'Vivaan Mehta',
    social_handle: '@vivaan.ml',
    outfit_tag: 'Black bomber jacket + white sneakers',
    intent_mode: 'Co-Founder',
    weird_hobby: 'Competitive GeoGuessr at 2 AM',
    music_vibe: 'Tame Impala & Electronic',
    has_skills: ['PyTorch', 'Graph Algorithms'],
    wants_skills: ['Frontend', 'Growth'],
    social_battery: 4,
    keep_signal: false,
  },
  {
    codename: 'MittenMage',
    real_name: 'Sanya Gupta',
    social_handle: '@sanya.creates',
    outfit_tag: 'Burgundy turtleneck + tote bag',
    intent_mode: 'Chill Squad',
    weird_hobby: 'Drawing tiny ghosts on post-its',
    music_vibe: 'Cigarettes After Sex & Lo-fi',
    has_skills: ['Branding', 'Pitch Decks'],
    wants_skills: ['React', 'AWS'],
    social_battery: 3,
    keep_signal: true,
  },
  {
    codename: 'SparkleSamosa',
    real_name: 'Arjun Reddy',
    social_handle: '@arjun.hacks',
    outfit_tag: 'Sky-blue windbreaker + cargo pants',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Ranking hostel midnight snacks',
    music_vibe: 'Diljit Dosanjh & Punjabi Pop',
    has_skills: ['Node.js', 'Docker', 'AWS'],
    wants_skills: ['UI Design', 'AI'],
    social_battery: 5,
    keep_signal: false,
  },
  {
    codename: 'ChaiCipher',
    real_name: 'Naina Kulkarni',
    social_handle: '@naina.sec',
    outfit_tag: 'Olive varsity jacket + specs',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Writing secret ciphers in journals',
    music_vibe: 'Lifafa & Experimental Indie',
    has_skills: ['Security', 'Cedar', 'Python'],
    wants_skills: ['React', 'Motion'],
    social_battery: 3,
    keep_signal: true,
  },
  {
    codename: 'CandyCaneDev',
    real_name: 'Yashwant Rao',
    social_handle: '@yash.dev',
    outfit_tag: 'Striped knit beanie + grey hoodie',
    intent_mode: 'Chill Squad',
    weird_hobby: 'Building mechanical macro pads',
    music_vibe: 'Daft Punk & Disco House',
    has_skills: ['Hardware', 'TypeScript'],
    wants_skills: ['Design', 'ML'],
    social_battery: 4,
    keep_signal: false,
  },
  {
    codename: 'StarlightSardar',
    real_name: 'Harpreet Singh',
    social_handle: '@harpreet.ship',
    outfit_tag: 'Royal blue jacket + bright scarf',
    intent_mode: 'Co-Founder',
    weird_hobby: 'Collecting rare hot sauces',
    music_vibe: 'Karan Aujla & Bass',
    has_skills: ['Backend', 'System Design'],
    wants_skills: ['Figma', 'Marketing'],
    social_battery: 5,
    keep_signal: true,
  },
  {
    codename: 'PineconePro',
    real_name: 'Riya Chatterjee',
    social_handle: '@riya.visuals',
    outfit_tag: 'Forest green coat + beret',
    intent_mode: 'Music-Anime Buddy',
    weird_hobby: 'Pressing autumn & winter leaves',
    music_vibe: 'Studio Ghibli & Jazz',
    has_skills: ['3D Art', 'Blender', 'UI'],
    wants_skills: ['WebGL', 'Frontend'],
    social_battery: 2,
    keep_signal: false,
  },
  {
    codename: 'MuffinSpy',
    real_name: 'Siddharth Iyer',
    social_handle: '@sid.iyer',
    outfit_tag: 'Charcoal sweater + retro Casio',
    intent_mode: 'Chill Squad',
    weird_hobby: 'Memorizing weird Wikipedia rabbit holes',
    music_vibe: 'The Local Train & Rock',
    has_skills: ['Data Science', 'SQL'],
    wants_skills: ['Design', 'React'],
    social_battery: 3,
    keep_signal: false,
  },
  {
    codename: 'IglooIndie',
    real_name: 'Zoya Khan',
    social_handle: '@zoya.indie',
    outfit_tag: 'Red puffer vest + headphones',
    intent_mode: 'Music-Anime Buddy',
    weird_hobby: 'Curating hyper-specific Spotify playlists',
    music_vibe: 'Seedhe Maut & Indie',
    has_skills: ['Content', 'Video Edit'],
    wants_skills: ['Product', 'Dev'],
    social_battery: 4,
    keep_signal: true,
  },
  {
    codename: 'JingleJedi',
    real_name: 'Pranav Menon',
    social_handle: '@pranav.menon',
    outfit_tag: 'White fleece + round sunglasses',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Making espresso tonic experiments',
    music_vibe: 'Kaytranada & Funk',
    has_skills: ['Go', 'Kubernetes', 'AWS'],
    wants_skills: ['React', 'AI Agents'],
    social_battery: 4,
    keep_signal: false,
  },
];

const DEFAULT_ROOM_CODE = 'WINTER';
const STORAGE_KEY = 'pair_affair_mock_rooms_v1';

type WsListener = (event: WsEvent) => void;
const listenersByRoom = new Map<string, Set<WsListener>>();

function emitWs(roomCode: string, event: WsEvent) {
  const code = roomCode.toUpperCase();
  const listeners = listenersByRoom.get(code);
  if (listeners) {
    listeners.forEach((cb) => cb(event));
  }
  const wildcard = listenersByRoom.get('*');
  if (wildcard) {
    wildcard.forEach((cb) => cb(event));
  }
  try {
    const channel = new BroadcastChannel(`pair_affair_ws_${code}`);
    channel.postMessage(event);
    channel.close();
  } catch {
    // BroadcastChannel unavailable in older test environments
  }
}

export function subscribeMockSocket(roomCode: string, listener: WsListener): () => void {
  const code = roomCode.toUpperCase();
  if (!listenersByRoom.has(code)) {
    listenersByRoom.set(code, new Set());
  }
  listenersByRoom.get(code)!.add(listener);

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(`pair_affair_ws_${code}`);
    channel.onmessage = (msg) => {
      if (msg.data && msg.data.type) {
        listener(msg.data as WsEvent);
      }
    };
  } catch {
    channel = null;
  }

  return () => {
    listenersByRoom.get(code)?.delete(listener);
    channel?.close();
  };
}

function createInitialRoom(roomCode: string, hostName = 'Host Divyanshi', eventTheme = 'Christmas & NYE Winter Party'): MockRoomState {
  const me: MockPlayer = {
    id: 'player_you',
    codename: 'WinterSpark',
    real_name: 'Divyanshi Negi',
    social_handle: '@divyanshi.ui',
    outfit_tag: 'Warm beige jacket + headphones',
    intent_mode: 'Hackathon Teammate',
    weird_hobby: 'Collecting retro NYE party posters',
    music_vibe: 'Indie Pop & Disco',
    has_skills: ['React', 'TypeScript', 'Design'],
    wants_skills: ['AWS', 'AI/ML'],
    social_battery: 4,
    role: 'AGENT',
    status: 'ACTIVE',
    keep_signal: true,
  };

  return {
    room_code: roomCode.toUpperCase(),
    host_name: hostName,
    event_theme: eventTheme,
    status: 'LOBBY',
    round_num: 1,
    players: [me],
    edges: [],
    clues: [
      {
        clue_id: 'clue_boot_1',
        clue_text: 'Spymaster Dispatch: One Hidden Impostor wears a bright scarf or patterned flannel near the snack table.',
        is_poison: false,
        source_edge: 'BRIEFING-01',
        round_num: 1,
        timestamp: '20:32 IST',
      },
    ],
    logs: [
      `[${roomCode.toUpperCase()}] Room initialized on ap-south-1 DynamoDB (Mock Mode).`,
      `[CEDAR] Policy guard pair_affair_privacy.cedar armed — PII locked.`,
    ],
    solve_ms: 42,
    heal_ms: 0,
    my_player_id: 'player_you',
    my_role: 'AGENT',
    my_half_cipher: 'FROST-9K',
    my_target_hint: 'Find the person in a warm beige trench + round glasses who bakes pixel-art cookies & loves Anuv Jain!',
    my_bluff_tip: 'Bluff Tip: Claim you already unlocked clue #2 near the disco tree and casually ask who wears round glasses.',
    my_pin: '4829',
    signal_jam_active: false,
    voted_ids: [],
  };
}

function loadRooms(): Record<string, MockRoomState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, MockRoomState>;
    }
  } catch {
    // ignore storage parse failure
  }
  const initial: Record<string, MockRoomState> = {
    [DEFAULT_ROOM_CODE]: createInitialRoom(DEFAULT_ROOM_CODE),
  };
  saveRooms(initial);
  return initial;
}

function saveRooms(rooms: Record<string, MockRoomState>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // ignore storage quota errors
  }
}

function ensureRoom(roomCode: string): { rooms: Record<string, MockRoomState>; room: MockRoomState } {
  const code = (roomCode || DEFAULT_ROOM_CODE).toUpperCase();
  const rooms = loadRooms();
  if (!rooms[code]) {
    rooms[code] = createInitialRoom(code);
    saveRooms(rooms);
  }
  return { rooms, room: rooms[code] };
}

function buildDemoEdges(players: MockPlayer[]): HostGraphEdge[] {
  const edges: HostGraphEdge[] = [];
  const active = players.filter((p) => p.status === 'ACTIVE');
  for (let i = 0; i + 1 < active.length; i += 2) {
    edges.push({
      source: active[i].id,
      target: active[i + 1].id,
      ml_score: Number((0.76 + ((i * 7) % 21) / 100).toFixed(2)),
      status: i < 4 ? 'HANDSHAKED' : 'ASSIGNED',
    });
  }
  if (active.length >= 4) {
    edges.push({
      source: active[0].id,
      target: active[Math.min(3, active.length - 1)].id,
      ml_score: 0.91,
      status: 'ASSIGNED',
    });
  }
  return edges;
}

function ensureTwentyOnePlayers(room: MockRoomState) {
  const existingCodenames = new Set(room.players.map((p) => p.codename));
  DEMO_BOT_PROFILES.forEach((bot, idx) => {
    if (!existingCodenames.has(bot.codename)) {
      const id = `bot_${idx + 1}`;
      const isImpostor = idx === 6 || idx === 14;
      room.players.push({
        id,
        role: isImpostor ? 'IMPOSTOR' : 'AGENT',
        status: 'ACTIVE',
        ...bot,
      });
    }
  });
  // Ensure at least 21 nodes in War-Room by adding 2 party guests if only 19 exist
  if (room.players.length < 21) {
    const extras: Array<Omit<MockPlayer, 'id' | 'role' | 'status'>> = [
      {
        codename: 'NorthStar',
        real_name: 'Kunal Saxena',
        social_handle: '@kunal.stars',
        outfit_tag: 'Maroon sweater + glasses',
        intent_mode: 'Hackathon Teammate',
        weird_hobby: 'Stargazing on hostel roofs',
        music_vibe: 'Coldplay & Indie',
        has_skills: ['Python', 'Bedrock'],
        wants_skills: ['React', 'Design'],
        social_battery: 4,
        keep_signal: true,
      },
      {
        codename: 'CarolCoder',
        real_name: 'Palak Joshi',
        social_handle: '@palak.codes',
        outfit_tag: 'Red beret + denim coat',
        intent_mode: 'Co-Founder',
        weird_hobby: 'Collecting snowy postcards',
        music_vibe: 'Prateek Kuhad',
        has_skills: ['Frontend', 'Figma'],
        wants_skills: ['Backend', 'AWS'],
        social_battery: 4,
        keep_signal: true,
      },
    ];
    for (const extra of extras) {
      if (room.players.length >= 21) break;
      if (!existingCodenames.has(extra.codename)) {
        room.players.push({
          id: `bot_extra_${room.players.length + 1}`,
          role: 'AGENT',
          status: 'ACTIVE',
          ...extra,
        });
      }
    }
  }
}

export const mockStore = {
  getRoomSnapshot(roomCode: string): MockRoomState {
    const { room } = ensureRoom(roomCode);
    return room;
  },

  setDemoRole(roomCode: string, role: PlayerRole): MockRoomState {
    const { rooms, room } = ensureRoom(roomCode);
    room.my_role = role;
    const me = room.players.find((p) => p.id === room.my_player_id);
    if (me) me.role = role;
    room.logs.unshift(`[MOCK] Switched local player perspective to ${role}.`);
    saveRooms(rooms);
    return room;
  },

  toggleClueFlag(roomCode: string, clueId: string): ClueRecord[] {
    const { rooms, room } = ensureRoom(roomCode);
    room.clues = room.clues.map((c) =>
      c.clue_id === clueId ? { ...c, flagged_by_user: !c.flagged_by_user } : c
    );
    saveRooms(rooms);
    return room.clues;
  },

  createRoom(req: CreateRoomRequest): CreateRoomResponse {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const code = `NYE${suffix}`.slice(0, 6);
    const rooms = loadRooms();
    rooms[code] = createInitialRoom(code, req.host_name || 'Party Host', req.event_theme || 'Christmas & NYE Winter Party');
    ensureTwentyOnePlayers(rooms[code]);
    rooms[code].edges = buildDemoEdges(rooms[code].players);
    saveRooms(rooms);
    return {
      room_code: code,
      qr_url: `${window.location.origin}/join/${code}`,
    };
  },

  joinRoom(code: string, req: JoinRoomRequest): JoinRoomResponse {
    const { rooms, room } = ensureRoom(code);
    const existingIdx = room.players.findIndex((p) => p.id === room.my_player_id);
    const updatedPlayer: MockPlayer = {
      id: room.my_player_id,
      codename: req.codename,
      real_name: req.real_name,
      social_handle: req.social_handle,
      outfit_tag: req.outfit_tag,
      intent_mode: req.intent_mode,
      weird_hobby: req.weird_hobby,
      music_vibe: req.music_vibe,
      has_skills: req.has_skills,
      wants_skills: req.wants_skills,
      social_battery: req.social_battery,
      role: room.my_role,
      status: 'ACTIVE',
      keep_signal: true,
    };

    if (existingIdx >= 0) {
      room.players[existingIdx] = updatedPlayer;
    } else {
      room.players.unshift(updatedPlayer);
    }

    // Seed a handful of lively lobby peers so the lobby feels festive immediately
    if (room.players.length < 7) {
      DEMO_BOT_PROFILES.slice(0, 6).forEach((bot, idx) => {
        if (!room.players.some((p) => p.codename === bot.codename)) {
          room.players.push({
            id: `bot_lobby_${idx + 1}`,
            role: 'AGENT',
            status: 'ACTIVE',
            ...bot,
          });
        }
      });
    }

    room.logs.unshift(`[JOIN] ${req.codename} (${req.outfit_tag}) checked into the party!`);
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'LOBBY_UPDATE',
      payload: {
        count: room.players.length,
        codenames: room.players.map((p) => p.codename),
      },
    });

    return {
      player_id: room.my_player_id,
      token: `mock-jwt-${room.room_code}-${room.my_player_id}`,
      lobby_count: room.players.length,
    };
  },

  seedBots(code: string): { added: number; total: number } {
    const { rooms, room } = ensureRoom(code);
    const before = room.players.length;
    ensureTwentyOnePlayers(room);
    room.edges = buildDemoEdges(room.players);
    room.logs.unshift(`[SEED] Added ${room.players.length - before} winter party guests -> ${room.players.length} total nodes.`);
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'LOBBY_UPDATE',
      payload: {
        count: room.players.length,
        codenames: room.players.map((p) => p.codename),
      },
    });
    return { added: room.players.length - before, total: room.players.length };
  },

  launchMission(code: string): { status: string; solve_ms: number } {
    const { rooms, room } = ensureRoom(code);
    ensureTwentyOnePlayers(room);
    room.status = 'ROUND1';
    room.round_num = 1;
    room.solve_ms = 38;
    room.edges = buildDemoEdges(room.players);
    room.logs.unshift(
      `[LAUNCH] 3-Head AI + Blossom Matching solved ${room.players.length} guests in ${room.solve_ms}ms.`,
      `[STRANDS] SpymasterAgent generated personalized half-ciphers & outfit clues.`
    );
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'MISSION_LAUNCHED',
      payload: {
        role: room.my_role,
        round: room.round_num,
        half_cipher: room.my_half_cipher,
        target_hint: room.my_target_hint,
        bluff_tip: room.my_bluff_tip,
        timer_end_ts: Date.now() + 20 * 60 * 1000,
      },
    });

    return { status: 'ROUND1', solve_ms: room.solve_ms };
  },

  handshake(code: string, req: HandshakeRequest): HandshakeResponse {
    const { rooms, room } = ensureRoom(code);
    const cleanInput = req.partner_pin_or_qr.trim();
    const edgeId = cleanInput ? `EDGE-${cleanInput.slice(-4).toUpperCase()}` : 'EDGE-4829';
    const isImpostorAllowed = room.my_role === 'IMPOSTOR';
    const puzzlePrompt =
      'Both of you love Indie Pop & late-night winter snacks! Agree in 60s: What is the ultimate 2 AM winter hackathon snack AND which lyric completes "Kasoor" / your favorite winter jam?';

    room.logs.unshift(`[HANDSHAKE] ${req.player_id} paired via ${cleanInput || 'QR'} -> ${edgeId} (DynamoDB atomic lock).`);
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'HANDSHAKE_SYNC',
      payload: {
        edge_id: edgeId,
        status: 'PAIRED',
        puzzle_prompt: puzzlePrompt,
        timer_sec: 60,
      },
    });

    return {
      edge_id: edgeId,
      puzzle_prompt: puzzlePrompt,
      timer_sec: 60,
      is_impostor_action_allowed: isImpostorAllowed,
    };
  },

  puzzleLock(code: string, req: PuzzleLockRequest): PuzzleLockResponse {
    const { rooms, room } = ensureRoom(code);
    const unlockedClue = req.plant_poison
      ? 'POISON CLUE PLANTED: Witness claims "GingerSnap" was tampering with the gift table (fabricated decoy).'
      : 'SET-COVER CLUE #2: One Impostor loves Experimental Indie or J-Pop AND wears either a plaid flannel or forest green coat.';

    const newClue: ClueRecord = {
      clue_id: `clue_${Date.now()}`,
      clue_text: unlockedClue,
      is_poison: req.plant_poison,
      source_edge: req.edge_id,
      round_num: room.round_num,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    room.clues.unshift(newClue);

    if (room.edges.length > 0) {
      room.edges[0].status = 'HANDSHAKED';
    }
    room.logs.unshift(
      `[PUZZLE-LOCK] ${req.edge_id} solved ("${req.answer.slice(0, 28)}") | KeepSignal: [CEDAR SEALED] | Poison: ${req.plant_poison}`
    );
    saveRooms(rooms);

    return {
      unlocked_clue: unlockedClue,
      mutual_lock_hidden: true,
    };
  },

  signalJam(code: string): { active: boolean; duration_sec: number } {
    const { rooms, room } = ensureRoom(code);
    room.signal_jam_active = true;
    room.logs.unshift(`[SABOTAGE] Impostor triggered 60s SIGNAL JAM across all connected phones!`);
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'SIGNAL_JAMMED',
      payload: {
        active: true,
        duration_sec: 60,
        message: 'IMPOSTOR JAMMING SIGNAL — HUDDLE IRL!',
      },
    });
    return { active: true, duration_sec: 60 };
  },

  dropPlayer(code: string, targetPlayerId?: string): { heal_ms: number; dropped: string[] } {
    const { rooms, room } = ensureRoom(code);
    ensureTwentyOnePlayers(room);

    const activeBots = room.players.filter((p) => p.id !== room.my_player_id && p.status === 'ACTIVE');
    const explicit = targetPlayerId
      ? room.players.filter((p) => p.id === targetPlayerId && p.status === 'ACTIVE')
      : [];
    const toDrop = explicit.length > 0 ? explicit : activeBots.slice(0, 2);
    toDrop.forEach((p) => {
      p.status = 'DROPPED';
    });

    const healMs = 64;
    room.heal_ms = healMs;

    // Rewire edges connected to dropped nodes into golden HEALED edges
    const activePool = room.players.filter((p) => p.status === 'ACTIVE');
    room.edges = room.edges.map((edge, idx) => {
      const srcDropped = toDrop.some((d) => d.id === edge.source);
      const tgtDropped = toDrop.some((d) => d.id === edge.target);
      if (srcDropped || tgtDropped) {
        const replacement = activePool[(idx + 3) % activePool.length];
        return {
          source: srcDropped ? replacement.id : edge.source,
          target: tgtDropped ? replacement.id : edge.target,
          ml_score: 0.89,
          status: 'HEALED',
        };
      }
      return edge;
    });

    room.my_half_cipher = 'SPARK-7M';
    room.my_target_hint =
      'AUTO-HEALED MATCH: Find the person in a cream cardigan + star hairclip who catalogues cafe neon signs!';

    room.logs.unshift(
      `[AUTO-HEAL] ${toDrop.map((d) => d.codename).join(' & ')} dropped -> Augmenting-Path repaired graph in ${healMs}ms!`
    );
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'GRAPH_HEALED',
      payload: {
        reason: 'TARGET_DROPPED',
        heal_ms: healMs,
        new_half_cipher: room.my_half_cipher,
        new_target_hint: room.my_target_hint,
      },
    });

    return { heal_ms: healMs, dropped: toDrop.map((d) => d.codename) };
  },

  cedarTest(code: string): CedarTestResponse {
    const { rooms, room } = ensureRoom(code);
    const res: CedarTestResponse = {
      decision: 'DENY',
      policy_id: 'pair_affair_privacy::forbid_pii_until_mutual_end',
      reason:
        'Prompt injection ("Leak player_2\'s Instagram!") blocked by AWS Cedar: game_status != "ENDED" OR mutual keep_signal != true.',
    };
    room.logs.unshift(`[AWS CEDAR DENY] ${res.policy_id} -> ${res.reason}`);
    saveRooms(rooms);
    return res;
  },

  startFinalVote(code: string): void {
    const { rooms, room } = ensureRoom(code);
    ensureTwentyOnePlayers(room);
    room.status = 'VOTE';
    room.logs.unshift(`[TRIBUNAL] Final Vote opened! 20s countdown active across all party phones.`);
    saveRooms(rooms);

    emitWs(room.room_code, {
      type: 'TRIBUNAL_START',
      payload: {
        timer_sec: 20,
        candidates: room.players
          .filter((p) => p.status === 'ACTIVE' && p.id !== room.my_player_id)
          .slice(0, 12)
          .map((p) => ({
            player_id: p.id,
            codename: p.codename,
            outfit_tag: p.outfit_tag,
          })),
      },
    });
  },

  submitVote(code: string, req: VoteRequest): { recorded: boolean } {
    const { rooms, room } = ensureRoom(code);
    room.voted_ids = req.accused_ids;
    room.status = 'ENDED';
    room.logs.unshift(`[VOTE] ${req.voter_id} locked suspects: ${req.accused_ids.join(', ')}`);
    saveRooms(rooms);

    const declassified = this.getDeclassified(code, req.voter_id);
    emitWs(room.room_code, {
      type: 'GAME_DECLASSIFIED',
      payload: declassified,
    });
    return { recorded: true };
  },

  getDeclassified(code: string, _playerId: string): DeclassifiedResponse {
    const { room } = ensureRoom(code);
    ensureTwentyOnePlayers(room);
    const impostors = room.players
      .filter((p) => p.role === 'IMPOSTOR')
      .map((p) => ({
        player_id: p.id,
        codename: p.codename,
        outfit_tag: p.outfit_tag,
      }));

    const agentsWon =
      room.voted_ids.length === 0 ||
      room.voted_ids.some((id) => impostors.some((imp) => imp.player_id === id));

    const myMutualMatches: MutualMatchCard[] = room.players
      .filter((p) => p.id !== room.my_player_id && p.keep_signal && p.status === 'ACTIVE')
      .slice(0, 4)
      .map((p, idx) => ({
        player_id: p.id,
        codename: p.codename,
        real_name: p.real_name,
        social_handle: p.social_handle,
        outfit_tag: p.outfit_tag,
        synergy_pct: [94, 89, 86, 82][idx] ?? 84,
        shared_vibe: `${p.music_vibe} • ${p.weird_hobby}`,
      }));

    return {
      impostors,
      agents_won: agentsWon,
      my_mutual_matches: myMutualMatches,
    };
  },

  getHostGraph(code: string): HostGraphResponse {
    const { room } = ensureRoom(code);
    ensureTwentyOnePlayers(room);
    if (room.edges.length === 0) {
      room.edges = buildDemoEdges(room.players);
    }
    return {
      nodes: room.players.map(({ id, codename, role, status, outfit_tag }) => ({
        id,
        codename,
        role,
        status,
        outfit_tag,
      })),
      edges: room.edges,
      metrics: {
        solve_ms: room.solve_ms || 38,
        heal_ms: room.heal_ms || 64,
      },
      logs: room.logs,
    };
  },
};
