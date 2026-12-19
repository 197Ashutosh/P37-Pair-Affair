import type { MusicMood } from '../services/soundEngine';

export type DistrictId =
  | 'christmas'
  | 'hackathon'
  | 'college_fest'
  | 'night_market'
  | 'mystery'
  | 'plaza';

export interface DistrictDef {
  id: DistrictId;
  name: string;
  shortName: string;
  slogan: string;
  x: number;
  z: number;
  radius: number;
  accent: string;
  musicMood: MusicMood;
  spawnX: number;
  spawnZ: number;
}

export interface CityCollider {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

export type StationKind =
  | 'welcome'
  | 'bonfire'
  | 'clue_scroll'
  | 'lighthouse'
  | 'scanner'
  | 'stage'
  | 'chest'
  | 'stall';

export interface CityStationDef {
  id: string;
  kind: StationKind;
  district: DistrictId;
  x: number;
  z: number;
  label: string;
  prompt: string;
  radius: number;
}

export const DISTRICTS: DistrictDef[] = [
  {
    id: 'christmas',
    name: 'Christmas Winter Street',
    shortName: 'Christmas St',
    slogan: "IT'S GIVING CHRISTMAS ENERGY.",
    x: 0,
    z: 26,
    radius: 17,
    accent: '#E0534A',
    musicMood: 'christmas',
    spawnX: 0,
    spawnZ: 31,
  },
  {
    id: 'hackathon',
    name: 'Hackathon Campus',
    shortName: 'Hack Campus',
    slogan: 'HACKATHON MODE ACTIVATED.',
    x: 32,
    z: 2,
    radius: 17,
    accent: '#208B64',
    musicMood: 'hackathon',
    spawnX: 25,
    spawnZ: 6,
  },
  {
    id: 'college_fest',
    name: 'College Fest Street',
    shortName: 'Fest Street',
    slogan: 'MAIN STAGE ENERGY.',
    x: -32,
    z: 2,
    radius: 17,
    accent: '#EE7B30',
    musicMood: 'festival',
    spawnX: -27,
    spawnZ: 8,
  },
  {
    id: 'night_market',
    name: 'Winter Night Market',
    shortName: 'Night Market',
    slogan: 'COZY VIBES. LATE TALKS.',
    x: -25,
    z: -30,
    radius: 16,
    accent: '#E8B84B',
    musicMood: 'urban',
    spawnX: -20,
    spawnZ: -22,
  },
  {
    id: 'mystery',
    name: 'Mystery Quarter',
    shortName: 'Mystery Qtr',
    slogan: 'NOT EVERYONE HERE IS PLAYING FAIR.',
    x: 25,
    z: -30,
    radius: 16,
    accent: '#6E2233',
    musicMood: 'mystery',
    spawnX: 20,
    spawnZ: -22,
  },
  {
    id: 'plaza',
    name: 'Grand Reveal Plaza',
    shortName: 'Reveal Plaza',
    slogan: 'THE WHOLE CITY IS WATCHING.',
    x: 0,
    z: -24,
    radius: 16,
    accent: '#2FA6A8',
    musicMood: 'festival',
    spawnX: 0,
    spawnZ: -14,
  },
];

// AABB Colliders for solid urban buildings/stages so players bump smoothly around walls
export const CITY_COLLIDERS: CityCollider[] = [
  // Giant Christmas tree base
  { x: 0, z: 22, hw: 2.2, hd: 2.2 },
  // Christmas market chalets
  { x: -11, z: 24, hw: 2.6, hd: 2.0 },
  { x: 11, z: 24, hw: 2.6, hd: 2.0 },
  // Hackathon Campus modern glass tower
  { x: 38, z: -2, hw: 5.0, hd: 4.5 },
  { x: 30, z: 12, hw: 3.2, hd: 2.2 },
  // College Fest stage backing
  { x: -39, z: 0, hw: 2.8, hd: 6.2 },
  // Night market café block
  { x: -31, z: -34, hw: 4.2, hd: 3.0 },
  // Mystery Quarter alley brick blocks
  { x: 32, z: -34, hw: 3.8, hd: 3.2 },
  { x: 18, z: -36, hw: 2.6, hd: 2.2 },
  // Grand Reveal jumbotron wall
  { x: 0, z: -33, hw: 6.5, hd: 1.5 },
];

export const CITY_STATIONS: CityStationDef[] = [
  { id: 'st-tree', kind: 'welcome', district: 'christmas', x: 0, z: 26, label: 'Christmas Tree QR', prompt: 'Open QR Check-In', radius: 4.2 },
  { id: 'st-market-food', kind: 'stall', district: 'christmas', x: -8.5, z: 27, label: 'Cocoa & Churros', prompt: 'Grab Hot Cocoa', radius: 3.4 },
  { id: 'st-hack-hub', kind: 'lighthouse', district: 'hackathon', x: 31, z: 2.5, label: 'Matchmaking Hub', prompt: 'Check Match Clue', radius: 4.4 },
  { id: 'st-fest-stage', kind: 'bonfire', district: 'college_fest', x: -31, z: 2, label: 'Main Fest Stage', prompt: 'Hit The Dance Floor', radius: 5.0 },
  { id: 'st-night-bonfire', kind: 'bonfire', district: 'night_market', x: -24, z: -27, label: 'Rooftop Bonfire', prompt: 'Warm Up & Vibe', radius: 4.2 },
  { id: 'st-mystery-scroll', kind: 'clue_scroll', district: 'mystery', x: 24, z: -28, label: 'Hidden Clue Drop', prompt: 'Collect Evidence', radius: 3.6 },
  { id: 'st-mystery-board', kind: 'chest', district: 'mystery', x: 28, z: -26, label: 'Case File Board', prompt: 'Open Clue Vault', radius: 3.4 },
  { id: 'st-town-qr', kind: 'scanner', district: 'plaza', x: 0, z: 0, label: 'Central Crosswalk QR', prompt: 'Scan Partner QR / PIN', radius: 4.2 },
  { id: 'st-reveal-stage', kind: 'stage', district: 'plaza', x: 0, z: -26, label: 'Grand Reveal Plaza', prompt: 'Enter 20s Final Vote', radius: 5.2 },
];

export const CITY_BOUND = 48;
export const PLAYER_SPAWN = { x: 0, z: 31, y: 0 };

export function detectDistrict(x: number, z: number): DistrictDef {
  let best = DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(x - d.x, z - d.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

export function resolveCityCollisions(x: number, z: number, r = 0.6): { x: number; z: number } {
  let nx = Math.max(-CITY_BOUND, Math.min(CITY_BOUND, x));
  let nz = Math.max(-CITY_BOUND, Math.min(CITY_BOUND, z));

  for (const c of CITY_COLLIDERS) {
    const closestX = Math.max(c.x - c.hw, Math.min(nx, c.x + c.hw));
    const closestZ = Math.max(c.z - c.hd, Math.min(nz, c.z + c.hd));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = r - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        nx = c.x - c.hw - r;
      }
    }
  }
  return { x: nx, z: nz };
}
