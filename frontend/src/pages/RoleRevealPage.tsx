import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Shield, Theater } from 'lucide-react';
import { AgentAvatar } from '../components/avatar/AgentAvatar';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { SpyArtifact3D } from '../components/fx/SpyArtifact3D';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { useMockMode } from '../hooks/useMockMode';
import { soundEngine } from '../services/soundEngine';

export const RoleRevealPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setDemoRole } = useGame();
  const { mockMode } = useMockMode();
  const theme = getTheme(state.themeId);
  const [secondsLeft, setSecondsLeft] = useState(5);

  const isImpostor = state.role === 'IMPOSTOR';

  useEffect(() => {
    soundEngine.unlock();
    if (isImpostor) soundEngine.playImpostorReveal();
    else soundEngine.playAgentReveal();
  }, [isImpostor]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) {
      navigate(`/mission/${roomCode}`);
    }
  }, [secondsLeft, navigate, roomCode]);

  return (
    <FestiveShell scene="mission" moodOverride={isImpostor ? 'impostor' : 'agent'} showNav={false}>
      <ConfettiBurst active={!isImpostor} />

      <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
        <motion.div
          key={state.role}
          initial={{ scale: 0.9, opacity: 0, rotate: isImpostor ? -2 : 1 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="flex-1 min-h-0 rounded-[28px] p-5 flex flex-col items-center justify-between text-center relative overflow-hidden"
          style={{
            background: isImpostor
              ? 'linear-gradient(160deg, #2D0C17 0%, #15070D 100%)'
              : `linear-gradient(160deg, ${theme.surface} 0%, #102030 100%)`,
            border: `1.5px solid ${isImpostor ? '#E63956' : theme.primary}`,
            boxShadow: isImpostor
              ? '0 22px 50px rgba(230,57,86,0.28)'
              : `0 22px 50px ${theme.primary}26`,
          }}
        >
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
            style={{
              backgroundColor: isImpostor ? 'rgba(230,57,86,0.22)' : `${theme.primary}22`,
              color: isImpostor ? '#FFD6DF' : theme.primary,
            }}
          >
            {isImpostor ? <Theater className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
            {isImpostor ? 'Classified Saboteur' : 'Verified Field Operative'}
          </span>

          {/* 3D Mask + Mini-Me Avatar Duel */}
          <div className="relative flex items-center justify-center my-1">
            <SpyArtifact3D variant={isImpostor ? 'impostor' : 'agent'} size={156} />
            <div className="absolute -bottom-1 -right-2">
              <AgentAvatar config={state.avatar} size={52} isImpostor={isImpostor} mood={isImpostor ? 'impostor' : 'happy'} />
            </div>
          </div>

          <div className="space-y-2 max-w-xs">
            <h1
              className="font-display font-extrabold text-3xl sm:text-4xl leading-tight tracking-tight"
              style={{ color: isImpostor ? '#FF4D6D' : theme.ink }}
            >
              {isImpostor ? 'YOU ARE THE HIDDEN IMPOSTOR' : 'YOU ARE A FIELD AGENT'}
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: isImpostor ? '#FFD6DF' : theme.inkMuted }}>
              {isImpostor
                ? 'Blend in, read your AI bluff whispers, plant fake clues during handshakes, and survive the 20s final vote!'
                : 'Follow your secret cipher, meet your AI match IRL, solve challenges together, and unmask the Hidden Impostor!'}
            </p>
          </div>

          <div className="w-full space-y-2.5 pt-2">
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                key={`pbar-${state.role}`}
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                style={{ backgroundColor: isImpostor ? '#E63956' : theme.primary }}
                className="h-full"
              />
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: theme.inkMuted }}>
              Entering HQ in {secondsLeft}s
            </p>
            <button
              type="button"
              onClick={() => navigate(`/mission/${roomCode}`)}
              className="w-full py-3 rounded-xl font-display font-bold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2"
              style={{
                backgroundColor: isImpostor ? '#E63956' : theme.primary,
                color: isImpostor ? '#FFFFFF' : '#0E1726',
              }}
            >
              Enter Gameplay Now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {mockMode && (
          <div className="rounded-2xl bg-black/35 border border-white/15 px-3 py-2 flex items-center justify-between text-[11px] font-mono">
            <span style={{ color: theme.inkMuted }}>Mock Role Preview</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDemoRole('AGENT')}
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  !isImpostor ? 'bg-[#4CC9D6] text-[#0E1726]' : 'bg-white/10 text-white/70'
                }`}
              >
                Agent
              </button>
              <button
                type="button"
                onClick={() => setDemoRole('IMPOSTOR')}
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  isImpostor ? 'bg-[#E63956] text-white' : 'bg-white/10 text-white/70'
                }`}
              >
                Impostor
              </button>
            </div>
          </div>
        )}
      </div>
    </FestiveShell>
  );
};
