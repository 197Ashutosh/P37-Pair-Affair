export type ChaosEventId =
  | 'blackout'
  | 'broadcast'
  | 'distortion'
  | 'impostor_alert'
  | 'festival_surprise'
  | 'secret_connection';

export interface ChaosEvent {
  id: ChaosEventId;
  headline: string;
  subline: string;
  durationMs: number;
  screenMessage: string;
  accent: string;
}

export const CHAOS_EVENTS: ChaosEvent[] = [
  {
    id: 'blackout',
    headline: 'CITY BLACKOUT',
    subline: 'Power dropped across the avenues. Emergency amber lights on — stay alert!',
    durationMs: 9000,
    screenMessage: 'POWER GRID OFFLINE',
    accent: '#E8B84B',
  },
  {
    id: 'broadcast',
    headline: 'MYSTERY BROADCAST',
    subline: '"Someone near the Christmas Market isn’t holding their real cipher."',
    durationMs: 8000,
    screenMessage: 'CHECK YOUR ALIBI',
    accent: '#E0534A',
  },
  {
    id: 'festival_surprise',
    headline: 'FESTIVAL SURPRISE',
    subline: 'Fireworks over Grand Reveal Plaza! Say hi to someone standing near you.',
    durationMs: 8000,
    screenMessage: 'FIREWORKS LIVE!',
    accent: '#EE7B30',
  },
  {
    id: 'impostor_alert',
    headline: 'IMPOSTOR ALERT',
    subline: 'Suspicious ping spotted inside Mystery Quarter. Compare notes IRL!',
    durationMs: 7500,
    screenMessage: 'SUSPICIOUS ACTIVITY',
    accent: '#E0534A',
  },
  {
    id: 'secret_connection',
    headline: 'UNEXPECTED PAIR ALERT',
    subline: 'Two strangers in this venue share a suspiciously identical playlist.',
    durationMs: 7000,
    screenMessage: 'VIBE MATCH NEARBY',
    accent: '#208B64',
  },
  {
    id: 'distortion',
    headline: 'SIGNAL DISTORTION',
    subline: 'Minor interference around the stage screen — double-check clues IRL.',
    durationMs: 6500,
    screenMessage: 'SIGNAL SCRAMBLED',
    accent: '#2FA6A8',
  },
];
