import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Shield, Theater } from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { ConfettiBurst } from '../components/fx/ConfettiBurst';
import { TiltCard3D } from '../components/fx/TiltCard3D';
import { ShootingStarSticker } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useGame } from '../context/GameContext';
import { useMockMode } from '../hooks/useMockMode';

export const RoleRevealPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setDemoRole } = useGame();
  const { mockMode } = useMockMode();
  const [secondsLeft, setSecondsLeft] = useState(5);

  const isImpostor = state.role === 'IMPOSTOR';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          navigate(`/mission/${roomCode}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [navigate, roomCode]);

  return (
    <FestiveShell scene="hall" showNav={false}>
      <ConfettiBurst active={true} />

      <div className="pt-4 space-y-4">
        <motion.div
          initial={{ scale: 0.88, opacity: 0, rotate: -2 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          <TiltCard3D maxTilt={6}>
            <div
              className={`relative poster-outline-lg rounded-[30px] p-6 sm:p-8 text-center overflow-hidden ${
                isImpostor ? 'bg-festive-red text-white' : 'bg-sky-blue text-ink'
              }`}
            >
              <ShootingStarSticker className="absolute -top-3 -right-4 w-20" />

              {/* Role Emblem */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className={`mx-auto mb-4 w-24 h-24 rounded-3xl border-[3px] border-ink shadow-poster flex items-center justify-center ${
                  isImpostor ? 'bg-sunshine-yellow text-ink' : 'bg-white text-ink'
                }`}
              >
                {isImpostor ? <Theater className="w-12 h-12 text-festive-red" /> : <Shield className="w-12 h-12 text-christmas-green" />}
              </motion.div>

              <span className="inline-block px-3.5 py-1 rounded-full bg-white text-ink border-2 border-ink font-mono font-bold text-xs shadow-poster-sm mb-3">
                {isImpostor ? 'OUTLIER-TO-IMPOSTOR SELECTED' : 'BLOSSOM GRAPH MATCHED'}
              </span>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
                {isImpostor ? 'CRIMSON MASK: HIDDEN IMPOSTOR' : 'FIELD AGENT'}
              </h1>

              <p
                className={`mt-3 text-sm sm:text-base font-semibold max-w-md mx-auto ${
                  isImpostor ? 'text-cream' : 'text-ink/85'
                }`}
              >
                {isImpostor
                  ? 'You are a Hidden Impostor — bluff everyone, roam QR handshakes, plant poison clues, and survive!'
                  : 'You are a Field Agent — track down your AI-matched partner IRL, crack 60s puzzles, and unmask the Impostors!'}
              </p>

              {/* 5-second Auto-advance bar */}
              <div className="mt-6 space-y-2">
                <div className="w-full h-3.5 bg-white border-2 border-ink rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 5, ease: 'linear' }}
                    className={`h-full ${isImpostor ? 'bg-sunshine-yellow' : 'bg-christmas-green'}`}
                  />
                </div>
                <p className="text-xs font-mono font-bold">
                  Deploying to Active Hunt in {secondsLeft}s...
                </p>
              </div>

              <div className="mt-5">
                <ChunkyButton
                  type="button"
                  variant="yellow"
                  size="lg"
                  className="w-full"
                  onClick={() => navigate(`/mission/${roomCode}`)}
                >
                  Enter Active Hunt Now <ArrowRight className="w-5 h-5" />
                </ChunkyButton>
              </div>
            </div>
          </TiltCard3D>
        </motion.div>

        {mockMode && (
          <div className="bg-white poster-outline rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-deep-burgundy">Mock Role Preview:</span>
            <div className="flex gap-2">
              <ChunkyButton
                type="button"
                size="sm"
                variant={state.role === 'AGENT' ? 'blue' : 'white'}
                onClick={() => setDemoRole('AGENT')}
              >
                Field Agent
              </ChunkyButton>
              <ChunkyButton
                type="button"
                size="sm"
                variant={state.role === 'IMPOSTOR' ? 'red' : 'white'}
                onClick={() => setDemoRole('IMPOSTOR')}
              >
                Hidden Impostor
              </ChunkyButton>
            </div>
          </div>
        )}
      </div>
    </FestiveShell>
  );
};
