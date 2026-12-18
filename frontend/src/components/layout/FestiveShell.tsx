import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, KeyRound, Radio, ShieldAlert, Sparkles, Vault, Vote } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useMockMode } from '../../hooks/useMockMode';
import { SnowfallLayer } from '../fx/SnowfallLayer';
import { ChristmasLightsStrip } from '../illustrations/FestiveDecor';
import { PartyVenueScene, type SceneVariant } from '../illustrations/PartyVenueScene';

interface FestiveShellProps {
  children: React.ReactNode;
  scene?: SceneVariant;
  showNav?: boolean;
  wide?: boolean;
}

export const FestiveShell: React.FC<FestiveShellProps> = ({
  children,
  scene = 'hall',
  showNav = true,
  wide = false,
}) => {
  const { state, wsConnected, clearSignalJam, clearAutoHeal } = useGame();
  const { mockMode } = useMockMode();
  const location = useLocation();
  const code = state.roomCode || 'WINTER';

  const navItems = [
    { to: `/mission/${code}`, label: 'Hunt', icon: Compass },
    { to: `/handshake/EDGE-4829`, label: 'Handshake', icon: KeyRound },
    { to: `/clues/${code}`, label: 'Clues', icon: Vault },
    { to: `/tribunal/${code}`, label: 'Vote', icon: Vote },
    { to: `/declassified/${code}`, label: 'Reveal', icon: Sparkles },
  ];

  return (
    <div className="relative min-h-screen party-paper-bg text-ink flex flex-col">
      <PartyVenueScene variant={scene} eventTheme={state.eventTheme} compact={wide} />
      <SnowfallLayer density={wide ? 'light' : 'normal'} />

      {/* Top Festive Header Bar */}
      <header className="relative z-20 px-3 pt-2.5 sm:px-6">
        <ChristmasLightsStrip className="-mb-2" />
        <div
          className={`mx-auto ${
            wide ? 'max-w-[1440px]' : 'max-w-xl'
          } flex flex-wrap items-center justify-between gap-2 bg-white poster-outline rounded-2xl px-3.5 py-2`}
        >
          <Link to="/" className="flex items-center gap-2 group">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-festive-red text-white border-2 border-ink font-display font-extrabold text-sm shadow-poster-sm group-hover:-rotate-6 transition-transform">
              PA
            </span>
            <div className="leading-tight">
              <span className="font-display font-extrabold text-base tracking-tight block">
                PAIR AFFAIR
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-deep-burgundy">
                ROOM: {code}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 border-ink text-[11px] font-mono font-bold ${
                wsConnected ? 'bg-christmas-green text-white' : 'bg-sunshine-yellow text-ink'
              }`}
            >
              <Radio className="w-3 h-3" />
              {mockMode ? 'MOCK LIVE' : wsConnected ? 'WS LIVE' : 'CONNECTING'}
            </span>
            <Link
              to={`/host/${code}`}
              className="px-2.5 py-1 rounded-full border-2 border-ink bg-sunshine-yellow hover:bg-sky-blue transition-colors text-[11px] font-display font-extrabold shadow-poster-sm"
            >
              Host Map
            </Link>
          </div>
        </div>
      </header>

      {/* Live Auto-Heal Golden Banner (GRAPH_HEALED) */}
      <AnimatePresence>
        {state.autoHealNotice && (
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -24, opacity: 0 }}
            className="relative z-30 mx-auto mt-3 w-[94%] max-w-xl"
          >
            <div className="bg-sunshine-yellow poster-outline rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-extrabold text-sm">
                  AUTO-HEALED IN {state.autoHealNotice.healMs}ms!
                </p>
                <p className="text-xs font-semibold">{state.autoHealNotice.message}</p>
              </div>
              <button
                type="button"
                onClick={clearAutoHeal}
                className="px-2.5 py-1 bg-white border-2 border-ink rounded-lg text-xs font-bold"
              >
                Got it
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Signal Jammer Overlay (SIGNAL_JAMMED) */}
      <AnimatePresence>
        {state.signalJamMessage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="fixed inset-0 z-50 bg-deep-burgundy/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-md w-full bg-festive-red text-white poster-outline-lg rounded-3xl p-6 text-center animate-jam-shake">
              <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-sunshine-yellow text-ink border-[2.5px] border-ink flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <span className="inline-block px-3 py-1 bg-ink text-sunshine-yellow rounded-full font-mono text-xs font-bold mb-2">
                60s SABOTAGE ACTIVE
              </span>
              <h2 className="font-display font-extrabold text-2xl mb-2">SIGNAL JAMMED!</h2>
              <p className="text-sm font-semibold text-cream mb-5">{state.signalJamMessage}</p>
              <button
                type="button"
                onClick={clearSignalJam}
                className="w-full py-3 bg-sunshine-yellow text-ink font-display font-extrabold rounded-2xl border-[2.5px] border-ink shadow-poster"
              >
                DISMISS &amp; HUDDLE IRL
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Page Content */}
      <main
        className={`relative z-20 flex-1 w-full mx-auto px-3.5 sm:px-6 py-4 ${
          wide ? 'max-w-[1440px]' : showNav ? 'max-w-xl pb-28' : 'max-w-xl pb-10'
        }`}
      >
        {children}
      </main>

      {/* Mobile Bottom Party Navigation for In-Game Screens */}
      {showNav && !wide && (
        <nav
          aria-label="Game Navigation"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-md bg-white poster-outline rounded-2xl px-2 py-1.5 flex items-center justify-around"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to.split('/').slice(0, 2).join('/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-display font-extrabold transition-colors ${
                  active
                    ? 'bg-sunshine-yellow text-ink border-2 border-ink shadow-poster-sm'
                    : 'text-ink/75 hover:bg-cream'
                }`}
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
