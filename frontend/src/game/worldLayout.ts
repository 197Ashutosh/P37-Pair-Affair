/**
 * Single source of truth for the colourful 3D Winter Festival Island Archipelago.
 * Used identically for mesh placement, ground height queries, bridge walking,
 * solid building collisions, and interactive RPG quest zones.
 */

export interface IslandDef {
  id: 'arrival' | 'town' | 'bonfire' | 'mystery' | 'lighthouse' | 'stage';
  name: string;
  x: number;
  z: number;
  radius: number;
  topY: number;
  grassColor: number;
  cliffColor: number;
  sandColor: number;
}

export interface BridgeDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  y1: number;
  y2: number;
  archHeight: number;
}

export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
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

export interface QuestStationDef {
  id: string;
  kind: StationKind;
  island: IslandDef['id'];
  x: number;
  z: number;
  label: string;
  prompt: string;
  radius: number;
}

export const ISLANDS: IslandDef[] = [
  {
    id: 'arrival',
    name: 'Arrival Harbor',
    x: 0,
    z: 27,
    radius: 10.5,
    topY: 0.6,
    grassColor: 0x67cc56,
    cliffColor: 0xc29368,
    sandColor: 0xffe09c,
  },
  {
    id: 'town',
    name: 'Festival Town',
    x: 0,
    z: 0,
    radius: 14.5,
    topY: 0.8,
    grassColor: 0x5cc452,
    cliffColor: 0xb98a60,
    sandColor: 0xffdea0,
  },
  {
    id: 'bonfire',
    name: 'Bonfire Plaza',
    x: -24,
    z: 4,
    radius: 10.2,
    topY: 0.75,
    grassColor: 0x70cf5d,
    cliffColor: 0xb6855c,
    sandColor: 0xffda8a,
  },
  {
    id: 'mystery',
    name: 'Mystery Island',
    x: 24,
    z: 3,
    radius: 10.5,
    topY: 0.85,
    grassColor: 0x45b86f,
    cliffColor: 0x9b8272,
    sandColor: 0xf7dda6,
  },
  {
    id: 'lighthouse',
    name: 'Matchmaking Lighthouse',
    x: 18,
    z: -24,
    radius: 9.2,
    topY: 1.05,
    grassColor: 0x58c760,
    cliffColor: 0xaf8868,
    sandColor: 0xffe3a6,
  },
  {
    id: 'stage',
    name: 'Grand Reveal Stage',
    x: -14,
    z: -24,
    radius: 10.5,
    topY: 0.95,
    grassColor: 0x6bd46a,
    cliffColor: 0xbd8d63,
    sandColor: 0xffe2a0,
  },
];

export const BRIDGES: BridgeDef[] = [
  // Arrival -> Festival Town
  { id: 'b-arrival-town', x1: 0, z1: 18, x2: 0, z2: 12.5, width: 4.2, y1: 0.65, y2: 0.82, archHeight: 0.45 },
  // Town -> Bonfire Plaza
  { id: 'b-town-bonfire', x1: -12.5, z1: 2, x2: -15.5, z2: 3, width: 4.0, y1: 0.82, y2: 0.78, archHeight: 0.5 },
  // Town -> Mystery Island
  { id: 'b-town-mystery', x1: 12.5, z1: 1.5, x2: 15.5, z2: 2.2, width: 4.0, y1: 0.82, y2: 0.86, archHeight: 0.5 },
  // Town -> Matchmaking Lighthouse
  { id: 'b-town-lighthouse', x1: 7.5, z1: -10.5, x2: 13.5, z2: -17.5, width: 3.8, y1: 0.82, y2: 1.05, archHeight: 0.6 },
  // Town -> Grand Reveal Stage
  { id: 'b-town-stage', x1: -6.5, z1: -10.5, x2: -10.5, z2: -16.5, width: 4.0, y1: 0.82, y2: 0.95, archHeight: 0.6 },
  // Lighthouse -> Stage
  { id: 'b-lighthouse-stage', x1: 9.5, z1: -24, x2: -4.5, z2: -24, width: 3.4, y1: 1.02, y2: 0.95, archHeight: 0.55 },
];

export const OBSTACLES: ObstacleCollider[] = [
  // Festival Town colorful cottages
  { x: -6.5, z: -5.5, radius: 2.5 },
  { x: 6.5, z: -5.0, radius: 2.5 },
  { x: -6.5, z: 6.2, radius: 2.3 },
  { x: 6.8, z: 6.0, radius: 2.2 },
  // Windmill tower
  { x: 0, z: -7.5, radius: 1.8 },
  // Bonfire pit
  { x: -24, z: 4, radius: 1.9 },
  // Lighthouse tower
  { x: 18, z: -24, radius: 2.5 },
  // Mystery stone pedestal
  { x: 25.5, z: -1.5, radius: 1.7 },
  // Reveal stage arch pillars
  { x: -18.5, z: -27, radius: 1.1 },
  { x: -9.5, z: -27, radius: 1.1 },
];

export const QUEST_STATIONS: QuestStationDef[] = [
  {
    id: 'st-welcome',
    kind: 'welcome',
    island: 'arrival',
    x: 0,
    z: 24,
    label: 'Arrival Arch',
    prompt: 'Check In / QR Pass',
    radius: 3.4,
  },
  {
    id: 'st-bonfire',
    kind: 'bonfire',
    island: 'bonfire',
    x: -24,
    z: 4,
    label: 'Bonfire Plaza',
    prompt: 'Dance & Warm Up!',
    radius: 4.5,
  },
  {
    id: 'st-scroll-1',
    kind: 'clue_scroll',
    island: 'mystery',
    x: 24,
    z: 5.5,
    label: 'Clue Scroll',
    prompt: 'Collect Clue Scroll',
    radius: 2.9,
  },
  {
    id: 'st-chest',
    kind: 'chest',
    island: 'mystery',
    x: 28,
    z: -1.2,
    label: 'Mystery Chest',
    prompt: 'Open Clue Board',
    radius: 3.1,
  },
  {
    id: 'st-lighthouse',
    kind: 'lighthouse',
    island: 'lighthouse',
    x: 15.2,
    z: -21,
    label: 'Matchmaking Beacon',
    prompt: 'View Match Clue',
    radius: 3.8,
  },
  {
    id: 'st-scanner',
    kind: 'scanner',
    island: 'town',
    x: 0,
    z: 2.2,
    label: 'Town QR Fountain',
    prompt: 'Scan Partner QR / PIN',
    radius: 3.5,
  },
  {
    id: 'st-stall',
    kind: 'stall',
    island: 'town',
    x: 4.6,
    z: 1.2,
    label: 'Cocoa Market Stall',
    prompt: 'Grab Winter Cocoa!',
    radius: 2.6,
  },
  {
    id: 'st-stage',
    kind: 'stage',
    island: 'stage',
    x: -14,
    z: -23.5,
    label: 'Grand Reveal Stage',
    prompt: 'Enter 20s Final Vote',
    radius: 4.4,
  },
];

export const WATER_Y = -0.35;
export const PLAYER_SPAWN = { x: 0, z: 28.5, y: 0.65 };

/**
 * Computes exact walkable ground height (Y) at world (x, z) across islands and arched bridges.
 * Returns null if the point is over deep water (player can't walk out past shorelines!).
 */
export function getGroundHeight(x: number, z: number): number | null {
  let bestY: number | null = null;

  // Check islands
  for (const isl of ISLANDS) {
    const dx = x - isl.x;
    const dz = z - isl.z;
    const d = Math.hypot(dx, dz);
    if (d <= isl.radius - 0.35) {
      // Gentle convex hill feel toward the middle
      const t = Math.max(0, 1 - d / isl.radius);
      const y = isl.topY + Math.pow(t, 1.4) * 0.28;
      if (bestY === null || y > bestY) bestY = y;
    }
  }

  // Check bridges (projected onto line segment)
  for (const b of BRIDGES) {
    const vx = b.x2 - b.x1;
    const vz = b.z2 - b.z1;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 0.001) continue;
    const t = Math.max(0, Math.min(1, ((x - b.x1) * vx + (z - b.z1) * vz) / lenSq));
    const px = b.x1 + vx * t;
    const pz = b.z1 + vz * t;
    const dist = Math.hypot(x - px, z - pz);
    if (dist <= b.width * 0.54) {
      const y = b.y1 + (b.y2 - b.y1) * t + Math.sin(t * Math.PI) * b.archHeight;
      if (bestY === null || y > bestY) bestY = y;
    }
  }

  return bestY;
}

/**
 * Pushes a moving player gently out of solid buildings/trees/lighthouse obstacles.
 */
export function resolveObstacles(x: number, z: number, playerRadius = 0.65): { x: number; z: number } {
  let nx = x;
  let nz = z;
  for (const obs of OBSTACLES) {
    const dx = nx - obs.x;
    const dz = nz - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + playerRadius;
    if (dist < minDist) {
      const ux = dist > 0.001 ? dx / dist : 1;
      const uz = dist > 0.001 ? dz / dist : 0;
      nx = obs.x + ux * minDist;
      nz = obs.z + uz * minDist;
    }
  }
  return { x: nx, z: nz };
}
