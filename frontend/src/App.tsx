import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from './components/ui/ToastProvider';
import { GameProvider, useGame } from './context/GameContext';
import { ActiveHuntPage } from './pages/ActiveHuntPage';
import { AgentSetupPage } from './pages/AgentSetupPage';
import { AuthorityLoginPage } from './pages/AuthorityLoginPage';
import { ClueVaultPage } from './pages/ClueVaultPage';
import { DeclassifiedPage } from './pages/DeclassifiedPage';
import { FinalVotePage } from './pages/FinalVotePage';
import { HandshakePuzzlePage } from './pages/HandshakePuzzlePage';
import { HomePage } from './pages/HomePage';
import { RoleRevealPage } from './pages/RoleRevealPage';
import { WaitingLobbyPage } from './pages/WaitingLobbyPage';

const HostWarRoomPage = lazy(() =>
  import('./pages/HostWarRoomPage').then((m) => ({ default: m.HostWarRoomPage }))
);

/** Route guard ensuring players don't accidentally jump into game screens with no room context. */
const RequireSession: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { state } = useGame();
  const { code } = useParams();
  if (!state.joined && !state.playerId) {
    return <Navigate to={code ? `/join/${code.toUpperCase()}` : '/'} replace />;
  }
  return children;
};

/** Authority guard routing unauthenticated visitors to the separate Authority Login Gate. */
const RequireAuthority: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { authoritySession } = useGame();
  const { code = 'WINTER' } = useParams();
  if (!authoritySession?.authenticated) {
    return <Navigate to={`/authority/${code.toUpperCase()}`} replace />;
  }
  return children;
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <GameProvider>
            <Suspense
              fallback={
                <div className="h-[100dvh] bg-[#0E1726] flex items-center justify-center p-6">
                  <div className="rounded-2xl bg-[#1A212E] border border-[#F4A261]/40 px-6 py-4 font-mono text-xs uppercase tracking-[0.22em] text-[#F4A261]">
                    Opening Mystery Headquarters...
                  </div>
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/join/:code" element={<AgentSetupPage />} />
                <Route path="/lobby/:code" element={<WaitingLobbyPage />} />
                <Route
                  path="/briefing/:code"
                  element={
                    <RequireSession>
                      <RoleRevealPage />
                    </RequireSession>
                  }
                />
                <Route
                  path="/mission/:code"
                  element={
                    <RequireSession>
                      <ActiveHuntPage />
                    </RequireSession>
                  }
                />
                <Route
                  path="/handshake/:edgeId"
                  element={
                    <RequireSession>
                      <HandshakePuzzlePage />
                    </RequireSession>
                  }
                />
                <Route
                  path="/clues/:code"
                  element={
                    <RequireSession>
                      <ClueVaultPage />
                    </RequireSession>
                  }
                />
                <Route
                  path="/tribunal/:code"
                  element={
                    <RequireSession>
                      <FinalVotePage />
                    </RequireSession>
                  }
                />
                <Route
                  path="/declassified/:code"
                  element={
                    <RequireSession>
                      <DeclassifiedPage />
                    </RequireSession>
                  }
                />
                <Route path="/authority/:code" element={<AuthorityLoginPage />} />
                <Route
                  path="/host/:code"
                  element={
                    <RequireAuthority>
                      <HostWarRoomPage />
                    </RequireAuthority>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </GameProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
