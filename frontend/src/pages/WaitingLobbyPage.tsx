import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot, Play, Radio, Users } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { GingerbreadProp, SnowmanProp } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';

const STICKER_COLORS = [
  'bg-sunshine-yellow text-ink',
  'bg-sky-blue text-ink',
  'bg-christmas-green text-white',
  'bg-festive-red text-white',
  'bg-white text-ink',
];

export const WaitingLobbyPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setRoomMeta, syncFromMock } = useGame();
  const { mockMode } = useMockMode();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRoomMeta(roomCode);
    syncFromMock(roomCode);
  }, [roomCode, setRoomMeta, syncFromMock]);

  const handleSeedBots = async () => {
    setBusy(true);
    try {
      await api.seedBots(roomCode);
      syncFromMock(roomCode);
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchNow = async () => {
    setBusy(true);
    try {
      await api.launchMission(roomCode);
      navigate(`/briefing/${roomCode}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FestiveShell scene="lobby" showNav={false}>
      <div className="space-y-4 pt-2">
        {/* Live Party Count Hero */}
        <TiltCard3D maxTilt={5}>
          <div className="bg-white poster-outline-lg rounded-[28px] p-5 text-center relative overflow-hidden">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-christmas-green text-white border-2 border-ink text-xs font-mono font-bold mb-3">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              LOBBY LIVE • {state.eventTheme}
            </div>

            {/* Festive Radar Ring */}
            <div className="relative mx-auto my-2 w-40 h-40 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.22, 1], opacity: [0.55, 0.15, 0.55] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-sky-blue/40 border-2 border-ink"
              />
              <motion.div
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-28 h-28 rounded-full bg-sunshine-yellow border-[3px] border-ink shadow-poster flex flex-col items-center justify-center"
              >
                <Users className="w-6 h-6 mb-0.5" />
                <span className="font-display font-extrabold text-3xl leading-none">
                  {state.lobbyCount}
                </span>
                <span className="text-[10px] font-mono font-bold uppercase mt-0.5">AGENTS</span>
              </motion.div>
            </div>

            <h1 className="font-display font-extrabold text-2xl mt-2">
              {state.lobbyCount} Agents Connected
            </h1>
            <p className="text-xs sm:text-sm font-medium text-ink/75 mt-1">
              Grab cocoa &amp; mingle! Waiting for the Host to launch the 3-Head AI Matchmaker.
            </p>
          </div>
        </TiltCard3D>

        {/* Floating Party Guest Codenames Board */}
        <section className="bg-cream-deep poster-outline rounded-[24px] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-sm uppercase tracking-wide">
              Guests in the Room
            </h2>
            <span className="text-xs font-mono font-bold text-deep-burgundy">
              You: {state.codename}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {state.lobbyCodenames.map((name, idx) => (
              <motion.span
                key={`${name}-${idx}`}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: Math.min(idx * 0.03, 0.4) }}
                className={`px-3 py-1.5 rounded-full border-2 border-ink shadow-poster-sm font-display font-extrabold text-xs ${
                  STICKER_COLORS[idx % STICKER_COLORS.length]
                } ${idx % 3 === 0 ? '-rotate-1' : idx % 3 === 1 ? 'rotate-1' : ''}`}
              >
                {name === state.codename ? `★ ${name} (You)` : name}
              </motion.span>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t-2 border-ink/10">
            <div className="flex items-center gap-2">
              <GingerbreadProp size={38} />
              <SnowmanProp size={40} />
              <span className="text-xs font-semibold text-ink/75">
                Tap party mascots while you wait!
              </span>
            </div>
          </div>
        </section>

        {/* Quick Demo / Host Controls */}
        <section className="bg-white poster-outline rounded-[24px] p-4 space-y-2.5">
          <p className="text-xs font-mono font-bold uppercase text-deep-burgundy">
            {mockMode ? 'Mock Mode Party Controls' : 'Party Shortcuts'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ChunkyButton type="button" variant="blue" size="md" onClick={handleSeedBots} disabled={busy}>
              <Bot className="w-4 h-4" /> Seed 18 Party Bots
            </ChunkyButton>
            <ChunkyButton type="button" variant="red" size="md" onClick={handleLaunchNow} disabled={busy}>
              <Play className="w-4 h-4" /> Launch Role Reveal
            </ChunkyButton>
          </div>
        </section>
      </div>
    </FestiveShell>
  );
};
