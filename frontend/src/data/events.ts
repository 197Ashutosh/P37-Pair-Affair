import type { EventCategory, ThemeId } from '../types/ui';

export const EVENT_CATEGORIES: EventCategory[] = [
  {
    id: 'hackathon',
    title: 'Hackathon & Tech Events',
    shortTitle: 'Tech & Build',
    description: 'Find your co-founder, missing backend wizard, or pitch-deck rival in disguise.',
    accent: '#2EC4B6',
    defaultTheme: 'hackathon',
    options: [
      { id: 'hackathon', label: 'Hackathons', themeId: 'hackathon', emoji: '⚡', tagline: 'Ship fast, find teammates' },
      { id: 'coding', label: 'Coding Competitions', themeId: 'hackathon', emoji: '⌨️', tagline: 'Algorithmic alliances' },
      { id: 'conference', label: 'Tech Conferences', themeId: 'hackathon', emoji: '🎙️', tagline: 'Skip awkward hallway chats' },
      { id: 'meetup', label: 'Developer Meetups', themeId: 'hackathon', emoji: '☕', tagline: 'Code & espresso chemistry' },
      { id: 'startup', label: 'Startup Events', themeId: 'hackathon', emoji: '🚀', tagline: 'Co-founder radar active' },
      { id: 'networking', label: 'Networking Mixers', themeId: 'hackathon', emoji: '🔗', tagline: 'Zero stiff small talk' },
      { id: 'techfest', label: 'College Tech Fests', themeId: 'hackathon', emoji: '🛠️', tagline: 'Squad up before kickoff' },
    ],
  },
  {
    id: 'festival',
    title: 'Festivals & Celebrations',
    shortTitle: 'Festivals',
    description: 'Fairy lights, bonfires, countdowns, and plot-twist friendships across the crowd.',
    accent: '#F4A261',
    defaultTheme: 'winter',
    options: [
      { id: 'christmas', label: 'Christmas Mixer', themeId: 'winter', emoji: '🎄', tagline: 'Warm lights & winter intrigue' },
      { id: 'newyear', label: 'New Year Eve', themeId: 'newyear', emoji: '🎆', tagline: 'Midnight countdown mystery' },
      { id: 'lohri', label: 'Lohri Bonfire', themeId: 'lohri', emoji: '🔥', tagline: 'Embers, rhythm & secrets' },
      { id: 'sankranti', label: 'Makar Sankranti', themeId: 'lohri', emoji: '🪁', tagline: 'Golden skies & terrace vibes' },
      { id: 'winterfest', label: 'Winter Festivals', themeId: 'winter', emoji: '❄️', tagline: 'Snowfall headquarters' },
      { id: 'collegefest', label: 'College & Cultural Fests', themeId: 'newyear', emoji: '🎭', tagline: 'Campus legends collide' },
      { id: 'farewell', label: 'Farewell & Freshers', themeId: 'winter', emoji: '🥂', tagline: 'Stories worth remembering' },
    ],
  },
  {
    id: 'social',
    title: 'Social & Entertainment',
    shortTitle: 'Social & Pop',
    description: 'Anime arcs, shared playlists, midnight movie debates, and main-character energy.',
    accent: '#FF6B6B',
    defaultTheme: 'anime',
    options: [
      { id: 'anime', label: 'Anime Conventions', themeId: 'anime', emoji: '🗡️', tagline: 'Find your deuteragonist' },
      { id: 'manga', label: 'Manga Communities', themeId: 'anime', emoji: '📚', tagline: 'Debate the best plot twist' },
      { id: 'music', label: 'Music Events', themeId: 'social', emoji: '🎧', tagline: 'Playlist soul-links' },
      { id: 'movies', label: 'Movie Nights', themeId: 'social', emoji: '🎬', tagline: 'Cinema & mystery buffs' },
      { id: 'gaming', label: 'Gaming Events', themeId: 'anime', emoji: '🎮', tagline: 'Co-op lobby IRL' },
      { id: 'dance', label: 'Dance & Fashion', themeId: 'social', emoji: '💃', tagline: 'Main-stage energy' },
      { id: 'houseparty', label: 'House Parties', themeId: 'social', emoji: '🪩', tagline: 'Plot twists by the snacks' },
    ],
  },
  {
    id: 'custom',
    title: 'Custom Event',
    shortTitle: 'Custom',
    description: 'Write your own gathering vibe — we adapt the mystery world & matching prompts.',
    accent: '#E9C46A',
    defaultTheme: 'custom',
    options: [
      { id: 'custom-event', label: 'Describe Your Own', themeId: 'custom', emoji: '✨', tagline: 'Tailored worlds & chaos' },
    ],
  },
];

export function inferThemeFromEventText(text: string): ThemeId {
  const lower = (text || '').toLowerCase();
  if (lower.includes('lohri') || lower.includes('sankranti') || lower.includes('bonfire') || lower.includes('diwali')) {
    return 'lohri';
  }
  if (lower.includes('new year') || lower.includes('nye') || lower.includes('midnight') || lower.includes('countdown')) {
    return 'newyear';
  }
  if (lower.includes('anime') || lower.includes('manga') || lower.includes('cosplay') || lower.includes('gaming')) {
    return 'anime';
  }
  if (lower.includes('hack') || lower.includes('code') || lower.includes('tech') || lower.includes('startup') || lower.includes('dev')) {
    return 'hackathon';
  }
  if (lower.includes('music') || lower.includes('dance') || lower.includes('movie') || lower.includes('fashion') || lower.includes('house')) {
    return 'social';
  }
  if (lower.includes('christmas') || lower.includes('winter') || lower.includes('snow') || lower.includes('santa')) {
    return 'winter';
  }
  return 'custom';
}

export const TECH_SKILLS = [
  'React', 'TypeScript', 'Python', 'FastAPI', 'AI/ML', 'PyTorch',
  'AWS', 'DynamoDB', 'Node.js', 'Next.js', 'Figma', 'UI/UX',
  'Flutter', 'Rust', 'Go', 'SQL', 'Docker', 'Storytelling',
  'Product Pitch', 'Hardware / IoT',
];

export const COLLAB_TYPES = [
  'Hackathon Teammate',
  'Co-Founder Hunt',
  'Open Source Buddy',
  'Mentorship & Learning',
  'Startup Brainstorming',
  'Side-Project Partner',
];

export const FESTIVAL_INTERESTS = [
  'Indie Pop', 'Bollywood Classics', 'Anime OSTs', 'Hip-Hop / DHH',
  'Studio Ghibli', 'Attack on Titan', 'Jujutsu Kaisen', 'One Piece',
  'Mystery Thrillers', 'Late-Night Drives', 'Photography', 'Street Food Hunts',
  'Stand-Up Comedy', 'Board Games', 'Dance Floors', 'Karaoke Chaos',
  'Thrift Fashion', 'Poetry & Journaling',
];

export const CREATIVE_STARTER_PROMPTS = [
  'I can talk about anime for 6 hours straight.',
  'Looking for someone who loves midnight conversations.',
  'I make terrible jokes but elite playlists.',
  'Need someone who can build a startup with me.',
  'I love solving mysteries and spotting plot holes.',
  'Will defend my chai ranking with my life.',
];
