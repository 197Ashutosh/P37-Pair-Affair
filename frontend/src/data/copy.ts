import type { EventCategoryId } from '../types/ui';

export const MATCHMAKING_LINES: Record<EventCategoryId, string[]> = {
  hackathon: [
    'Your future hackathon teammate has entered the chat.',
    'Wait. Their stack literally plugs every gap in yours.',
    'Co-founder energy detected across the room.',
    '404: Small talk not found. High-synergy build unlocked.',
  ],
  festival: [
    'WAIT. Your interests are suspiciously identical.',
    'Someone out there gets your exact playlist.',
    'Plot twist: your vibe has a twin near the lights.',
    'Main-character chemistry detected in the crowd.',
  ],
  social: [
    'Your main character just found their sidekick.',
    'Someone across the room shares your exact comfort show.',
    'Plot twist: they also hate boring icebreakers.',
    'Vibe check passed at suspiciously high accuracy.',
  ],
  custom: [
    'Some connections were clearly written in the stars.',
    'An unexpected wavelength just locked onto yours.',
    'Plot twist: your favorite person might be ten steps away.',
    'Graph solver says: do NOT leave without meeting them.',
  ],
};

export const ENDGAME_HEADLINES: Record<EventCategoryId, { win: string[]; lose: string[] }> = {
  hackathon: {
    win: [
      'You came for the code. Left with a co-founder.',
      "Your GitHub isn't the only thing getting connected.",
      '404: Social awkwardness not found.',
    ],
    lose: [
      'The Impostor shipped fake lore — still stole the demo.',
      'Bug in production? Nah, just a charismatic Impostor.',
    ],
  },
  festival: {
    win: [
      'Plot twist: your favourite person was in the same room.',
      'Your vibe found its missing playlist.',
      'Impostors caught before the last song dropped.',
    ],
    lose: [
      'The Impostor blended right into the fairy lights.',
      'Unmasked too late — plot twist of the night.',
    ],
  },
  social: {
    win: [
      'Your main character just found their sidekick.',
      'Best arc of the night — zero filler episodes.',
      'Credits rolled, friendships kept.',
    ],
    lose: [
      'Season 1 cliffhanger: the Impostor walked free.',
      'Certified anime betrayal — respect the bluff.',
    ],
  },
  custom: {
    win: [
      'Some connections were clearly written in the stars.',
      'Every clue lined up. The masks shattered.',
    ],
    lose: [
      'The mystery outplayed the room — until the rematch.',
    ],
  },
};

export const HANDSHAKE_HYPE_LINES = [
  'Feels like a friend from another lifetime.',
  'Two halves of the cipher — one unforgettable intro.',
  'Zero awkwardness. Pure movie-scene energy.',
  'Signal locked. This plot just got interesting.',
];

export function pickRandom<T>(arr: T[], seed?: number): T {
  if (seed !== undefined) return arr[Math.abs(seed) % arr.length];
  return arr[Math.floor(Math.random() * arr.length)];
}
