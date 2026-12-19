import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Compass,
  FileWarning,
  KeyRound,
  Radio,
  Shield,
  ShieldAlert,
  Sparkles,
  Vote,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { getTheme } from '../../data/themes';
import { useMockMode } from '../../hooks/useMockMode';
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
  scene = 'hall',
  showNav = true,
  wide = false,
  moodOverride,
  scrollMode,
}) => {
  const { state, wsConnected, clearSignalJam, clearAutoHeal } = useGame();
  const { mockMode } = useMockMode();
  const location = useLocation();
  const code = state.roomCode || 'WINTER';
  const theme = getTheme(state.themeId);

  const effectiveMood =
    moodOverride || (scene === 'finale' ? 'celebrate' : state.role === 'IMPOSTOR' && scene === 'mission' ? 'impostor' : undefined);

  const isScrollablePage = wide || scrollMode === 'page';

  const navItems = [
    { to: `/mission/${code}`, label: 'HQ', icon: Compass },
    { to: `/handshake/EDGE-${state.myPin || '4829'}`, label: 'Pair', icon: KeyRound },
    { to: `/clues/${code}`, label: 'Clues', icon: FileWarning },
    { to: `/tribunal/${code}`, label: 'Vote', icon: Vote },
    { to: `/declassified/${code}`, label: 'Finale', icon: Sparkles },
  ];

  return (
    <div
      className={`relative flex flex-col ${
        isScrollablePage ? 'min-h-[100dvh]' : 'h-[100dvh] max-h-[100dvh] overflow-hidden'
      }`}
      style={{ color: theme.ink }}
    >
      <ThemeBackdrop theme={theme} moodOverride={effectiveMood} />

      {/* Header bar — warm editorial craft, NOT generic SaaS glass */}
      <header className="relative z-20 shrink-0 px-3 pt-2.5 sm:px-5">
        <div
          className={`mx-auto ${wide ? 'max-w-[1480px]' : 'max-w-md'} rounded-2xl px-3 py-2 flex items-center justify-between gap-2 backdrop-blur-md`}
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            boxShadow: '0 8px 28px rgba(0,0,0,0.28)',
          }}
        >
          <Link to="/" className="flex items-center gap-2 min-w-0 group">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display font-extrabold text-xs shadow-md transition-transform group-hover:-rotate-6"
              style={{
                background: `linear-gradient(135deg, ${theme.secondary}, ${theme.danger})`,
                color: '#FFF8EB',
              }}
            >
              PA
            </span>
            <div className="leading-tight truncate">
              <span className="font-display font-bold text-sm tracking-tight block truncate" style={{ color: theme.ink }}>
                PAIR <span style={{ color: theme.primary }}>AFFAIR</span>
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] block truncate" style={{ color: theme.inkMuted }}>
                {state.joined ? `ROOM ${code}` : theme.label}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[9px] font-mono font-bold uppercase ${
                wsConnected
                  ? 'bg-[#34D399]/15 text-[#A7F3D0] border-[#34D399]/40'
                  : 'bg-[#F4A261]/15 text-[#FDE68A] border-[#F4A261]/45'
              }`}
            >
              <Radio className="w-2.5 h-2.5 animate-pulse" />
              {mockMode ? 'MOCK' : wsConnected ? 'LIVE' : 'SYNC'}
            </span>
            <AudioControlPill />
            <Link
              to={`/authority/${code}`}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-black/30 border border-white/15 hover:border-[#F4A261]/70 text-[10px] font-mono font-bold uppercase tracking-wider transition-colors"
              style={{ color: theme.accent }}
              title="Authority Command Center"
            >
              <Shield className="w-3 h-3" />
              <span className="hidden sm:inline">Authority</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Auto-Heal Golden Notification Banner */}
      <AnimatePresence>
        {state.autoHealNotice && (
          <motion.div
            initial={{ y: -26, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -26, opacity: 0 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md"
          >
            <div className="rounded-2xl bg-[#2C2113]/95 border border-[#E9C46A] px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#E9C46A]/20 text-[#E9C46A] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono font-bold text-[11px] uppercase text-[#FDE68A]">
                    Auto-Healed in {state.autoHealNotice.healMs}ms
                  </p>
                  <p className="text-[11px] text-[#FAF3E7] truncate">{state.autoHealNotice.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearAutoHeal}
                className="px-2 py-1 rounded-lg bg-[#E9C46A]/20 text-[#FDE68A] text-[10px] font-mono font-bold shrink-0"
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
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#12060B]/88 backdrop-blur-md"
          >
            <div className="absolute inset-0 bg-[#E63956]/20 animate-siren-pulse pointer-events-none" />
            <motion.div
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              className="relative max-w-sm w-full rounded-3xl bg-[#270D16] border-2 border-[#E63956] p-6 text-center shadow-2xl animate-jam-shake"
            >
              <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-[#E63956]/25 text-[#FF4D6D] flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <span className="inline-block px-3 py-1 bg-[#E63956]/25 text-[#FFD6DF] rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
                60s Sabotage Active
              </span>
              <h2 className="font-display font-extrabold text-3xl text-white glitch-hard mb-2">
                SIGNAL JAMMED
              </h2>
              <p className="text-xs font-mono text-[#FFE4E6] leading-relaxed mb-5 bg-black/40 rounded-xl p-3">
                {state.signalJamMessage}
              </p>
              <button
                type="button"
                onClick={clearSignalJam}
                className="w-full py-3 bg-[#E63956] hover:bg-[#F24464] text-white font-display font-bold text-sm uppercase tracking-wider rounded-xl transition-colors"
              >
                Dismiss &amp; Huddle IRL
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        className={`relative z-20 flex-1 w-full mx-auto px-3 sm:px-5 ${
          wide
            ? 'max-w-[1480px] py-3 pb-8'
            : isScrollablePage
            ? 'max-w-md py-3 pb-10'
            : 'max-w-md min-h-0 flex flex-col justify-between py-2.5 overflow-hidden'
        } ${!wide && showNav ? 'pb-[78px]' : ''}`}
      >
        {children}
      </main>

      {/* Mobile Bottom Dock */}
      {showNav && !wide && (
        <nav
          aria-label="Game Navigation"
          className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-md rounded-2xl px-1.5 py-1.5 flex items-center justify-around backdrop-blur-md"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
            boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const prefix = item.to.split('/').slice(0, 2).join('/');
            const active = location.pathname.startsWith(prefix);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] font-display font-bold transition-all"
                style={{
                  backgroundColor: active ? `${theme.primary}28` : 'transparent',
                  color: active ? theme.primary : theme.inkMuted,
                }}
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
