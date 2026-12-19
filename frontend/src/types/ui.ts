export type EventCategoryId = 'hackathon' | 'festival' | 'social' | 'custom';

export type ThemeId =
  | 'winter'
  | 'newyear'
  | 'lohri'
  | 'hackathon'
  | 'anime'
  | 'social'
  | 'custom';

export type AvatarOutfit =
  | 'puffer'
  | 'trench'
  | 'hoodie'
  | 'varsity'
  | 'sweater'
  | 'cape';

export type AvatarHair = 'short' | 'wavy' | 'spiky' | 'bun' | 'bob' | 'curly';

export type AvatarAccessory =
  | 'none'
  | 'beanie'
  | 'headphones'
  | 'scarf'
  | 'beret'
  | 'glasses';

export type AvatarMood = 'calm' | 'happy' | 'curious' | 'suspicious' | 'impostor' | 'celebrate';

export interface AvatarConfig {
  skin: string;
  hairColor: string;
  hairStyle: AvatarHair;
  outfit: AvatarOutfit;
  outfitColor: string;
  accentColor: string;
  accessory: AvatarAccessory;
  glasses: boolean;
  mood?: AvatarMood;
}

export interface EventSubOption {
  id: string;
  label: string;
  themeId: ThemeId;
  emoji: string;
  tagline: string;
}

export interface EventCategory {
  id: EventCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  accent: string;
  defaultTheme: ThemeId;
  options: EventSubOption[];
}

export interface ThemeSpec {
  id: ThemeId;
  label: string;
  atmosphereLabel: string;
  bgBase: string;
  bgTop: string;
  bgBottom: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  primary: string;
  secondary: string;
  accent: string;
  danger: string;
  success: string;
  border: string;
  motif: 'snow' | 'fireworks' | 'embers' | 'blueprints' | 'halftone' | 'vinyl' | 'aurora';
  ambientMood: 'winter' | 'festive' | 'tech' | 'mystery';
}

export interface NotificationItem {
  id: string;
  message: string;
  subtext?: string;
  tone: 'match' | 'clue' | 'alert' | 'heal' | 'info' | 'error';
  persistent?: boolean;
  createdAt: number;
}

export interface AuthoritySession {
  authenticated: boolean;
  authorityName: string;
  roomCode: string;
  token: string;
  mode: 'server' | 'demo-preview';
  loggedInAt: number;
}
