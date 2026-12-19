import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Shield, Theater } from 'lucide-react';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { AvatarPreview3D } from '../game/AvatarPreview3D';
import { useMockMode } from '../hooks/useMockMode';
import { soundEngine } from '../services/soundEngine';

export const RoleRevealPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setDemoRole } = useGame();
  const { mockMode } = useMockMode();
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
    if (secondsLeft === 0) navigate(`/mission/${roomCode}`);
  }, [secondsLeft, navigate, roomCode]);

  return (
    <FestiveShell scene="mission" moodOverride={isImpostor ? 'impostor' : 'agent'} showNav={false}>
      <ConfettiBurst active={!isImpostor} />
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3">
        <motion.div
          key={state.role}
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 18 }}
          className={`game-panel rounded-[32px] p-6 flex flex-col items-center text-center gap-3 ${
            isImpostor ? 'bg-[#FFF0F1]' : 'bg-[#FFFCF4]'
          }`}
        >
          <span
            className={`px-3.5 py-1 rounded-full border-2 border-[#4A2C18] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 ${
              isImpostor ? 'bg-[#F04E5E] text-white' : 'bg-[#2EC4C6] text-[#2D241E]'
            }`}
          >
            {isImpostor ? <Theater className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
            {isImpostor ? 'Hidden Saboteur' : 'Island Field Agent'}
          </span>

          <AvatarPreview3D
            config={state.avatar}
            size={156}
            isImpostor={isImpostor}
            anim={isImpostor ? 'dance' : 'celebrate'}
          />

          <h1
            className={`font-display font-extrabold text-3xl leading-tight ${
              isImpostor ? 'text-[#F04E5E]' : 'text-[#1FAF73]'
            }`}
          >
            {isImpostor ? 'YOU ARE THE HIDDEN IMPOSTOR!' : 'YOU ARE A FIELD AGENT!'}
          </h1>

          <p className="text-sm font-semibold text-[#593822] max-w-xs leading-snug">
            {isImpostor
              ? 'Blend right into the festival, bluff with AI whispers, plant fake clues & survive the 20s vote!'
              : 'Explore the 6 islands, collect Clue Scrolls, meet your match IRL & unmask the Impostors!'}
          </p>

          <div className="w-full space-y-1.5 pt-1">
            <div className="h-3 w-full rounded-full bg-[#F0E2C4] border-2 border-[#4A2C18] overflow-hidden">
              <motion.div
                key={`b-${state.role}`}
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                className="h-full"
                style={{ backgroundColor: isImpostor ? '#F04E5E' : '#52C44D' }}
              />
            </div>
            <p className="text-[11px] font-mono font-bold text-[#7A4B2A]">
              Dropping into Island World in {secondsLeft}s...
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/mission/${roomCode}`)}
            className={`game-btn w-full py-3.5 rounded-2xl text-base uppercase inline-flex items-center justify-center gap-2 ${
              isImpostor ? 'bg-[#F04E5E] text-white' : 'bg-[#52C44D] text-white'
            }`}
          >
            Jump Into Island World <ArrowRight className="w-5 h-5" />
          </button>
        </motion.div>

        {mockMode && (
          <div className="game-hud-pill rounded-2xl px-3 py-2 flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-[#7A4B2A]">Preview Role</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDemoRole('AGENT')}
                className={`px-2.5 py-1 rounded-lg font-bold border-2 border-[#4A2C18] ${
                  !isImpostor ? 'bg-[#2EC4C6]' : 'bg-white'
                }`}
              >
                Agent
              </button>
              <button
                type="button"
                onClick={() => setDemoRole('IMPOSTOR')}
                className={`px-2.5 py-1 rounded-lg font-bold border-2 border-[#4A2C18] ${
                  isImpostor ? 'bg-[#F04E5E] text-white' : 'bg-white'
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
