import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Compass,
  FileWarning,
  KeyRound,
  Shield,
  ShieldAlert,
  Sparkles,
  Vote,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getTheme } from '../../data/themes';
import { AudioControlPill } from '../audio/AudioControlPill';
import { ThemeBackdrop } from '../theme/ThemeBackdrop';

interface FestiveShellProps {
  children: React.ReactNode;
  scene?: 'hall' | 'lobby' | 'mission' | 'fireplace' | 'finale' | 'warroom';
  showNav?: boolean;
  wide?: boolean;
  moodOverride?: 'agent' | 'impostor' | 'celebrate';
  scrollMode?: 'hud' | 'page';
}

export const FestiveShell: React.FC<FestiveShellProps> = ({
  children,
  showNav = true,
  wide = false,
  moodOverride,
  scrollMode,
}) => {
  const { state, clearSignalJam, clearAutoHeal } = useGame();
  const location = useLocation();
  const code = state.roomCode || 'WINTER';
  const theme = getTheme(state.themeId);
  const isScrollablePage = wide || scrollMode === 'page';

  const navItems = [
    { to: `/mission/${code}`, label: 'World', icon: Compass, color: '#1FAF73' },
    { to: `/handshake/EDGE-${state.myPin || '4829'}`, label: 'Pair', icon: KeyRound, color: '#2EC4C6' },
    { to: `/clues/${code}`, label: 'Clues', icon: FileWarning, color: '#FF9A3C' },
    { to: `/tribunal/${code}`, label: 'Vote', icon: Vote, color: '#F04E5E' },
    { to: `/declassified/${code}`, label: 'Stage', icon: Sparkles, color: '#FFD166' },
  ];

  return (
    <div
      className={`relative flex flex-col text-[#2D241E] ${
        isScrollablePage ? 'min-h-[100dvh]' : 'h-[100dvh] max-h-[100dvh] overflow-hidden'
      }`}
    >
      <ThemeBackdrop theme={theme} moodOverride={moodOverride} />

      {/* Bright playful top header bar */}
      <header className="relative z-20 shrink-0 px-3 pt-2.5 sm:px-5">
        <div
          className={`mx-auto ${wide ? 'max-w-[1480px]' : 'max-w-md'} game-hud-pill rounded-2xl px-3 py-2 flex items-center justify-between gap-2`}
        >
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF6B5A] border-2 border-[#4A2C18] text-white font-display font-bold text-xs shadow-toy-sm">
              PA
            </span>
            <div className="leading-tight truncate">
              <span className="font-display font-bold text-sm text-[#2D241E] block truncate">
                PAIR <span className="text-[#F04E5E]">AFFAIR</span>
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#7A4B2A] block truncate">
                {state.joined ? `ROOM ${code}` : theme.label}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <AudioControlPill />
            <Link
              to={`/authority/${code}`}
              className="game-btn px-2.5 py-1.5 rounded-xl bg-[#FFD166] text-[#2D241E] text-[10px] uppercase inline-flex items-center gap-1"
            >
              <Shield className="w-3 h-3" /> Host
            </Link>
          </div>
        </div>
      </header>

      {/* Auto-Heal Banner */}
      <AnimatePresence>
        {state.autoHealNotice && (
          <motion.div
            initial={{ y: -26, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -26, opacity: 0 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md"
          >
            <div className="game-panel-warm rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 border-[#FF9A3C]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#FFD166] border-2 border-[#4A2C18] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-[#4A2C18]" />
                </span>
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs text-[#2D241E]">
                    Auto-Healed in {state.autoHealNotice.healMs}ms!
                  </p>
                  <p className="text-[11px] text-[#6E5542] truncate">{state.autoHealNotice.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearAutoHeal}
                className="game-btn px-2.5 py-1 rounded-lg bg-white text-[10px]"
              >
                OK
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Signal Jammer Sabotage Overlay */}
      <AnimatePresence>
        {state.signalJamMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#F04E5E]/55 backdrop-blur-sm"
          >
            <div className="max-w-sm w-full game-panel rounded-3xl p-6 text-center bg-[#FFF0F1] border-[#4A2C18] animate-jam-shake">
              <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#F04E5E] text-white border-[3px] border-[#4A2C18] flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <span className="inline-block px-3 py-1 bg-[#FFD166] text-[#2D241E] border-2 border-[#4A2C18] rounded-full font-mono text-[10px] font-bold uppercase mb-2">
                60s Impostor Trick
              </span>
              <h2 className="font-display font-extrabold text-3xl text-[#F04E5E] mb-2">
                SIGNAL JAMMED!
              </h2>
              <p className="text-sm font-bold text-[#4A2C18] mb-5">{state.signalJamMessage}</p>
              <button
                type="button"
                onClick={clearSignalJam}
                className="game-btn w-full py-3 bg-[#FFD166] text-[#2D241E] rounded-2xl text-sm uppercase"
              >
                Dismiss &amp; Find Your Squad
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        className={`relative z-20 flex-1 w-full mx-auto px-3 sm:px-5 ${
          wide
            ? 'max-w-[1480px] py-3 pb-8'
            : isScrollablePage
            ? 'max-w-md py-3 pb-24'
            : 'max-w-md min-h-0 flex flex-col justify-between py-2.5 overflow-hidden'
        } ${!wide && showNav && !isScrollablePage ? 'pb-[82px]' : ''}`}
      >
        {children}
      </main>

      {/* Playful Bottom Navigation Dock */}
      {showNav && !wide && (
        <nav
          aria-label="Game Navigation"
          className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-md game-hud-pill rounded-2xl px-1.5 py-1.5 flex items-center justify-around"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const prefix = item.to.split('/').slice(0, 2).join('/');
            const active = location.pathname.startsWith(prefix);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] font-display font-bold transition-all ${
                  active ? 'border-2 border-[#4A2C18] shadow-toy-sm text-[#2D241E]' : 'text-[#7A4B2A]'
                }`}
                style={{ backgroundColor: active ? item.color : 'transparent' }}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
};
