import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { GameProvider } from './context/GameContext';
import { ActiveHuntPage } from './pages/ActiveHuntPage';
import { AgentSetupPage } from './pages/AgentSetupPage';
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

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <GameProvider>
          <Suspense
            fallback={
              <div className="min-h-screen party-paper-bg flex items-center justify-center p-6">
                <div className="bg-sunshine-yellow poster-outline rounded-2xl px-6 py-4 font-display font-extrabold text-lg">
                  Loading Winter Party Stage...
                </div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/join/:code" element={<AgentSetupPage />} />
              <Route path="/lobby/:code" element={<WaitingLobbyPage />} />
              <Route path="/briefing/:code" element={<RoleRevealPage />} />
              <Route path="/mission/:code" element={<ActiveHuntPage />} />
              <Route path="/handshake/:edgeId" element={<HandshakePuzzlePage />} />
              <Route path="/clues/:code" element={<ClueVaultPage />} />
              <Route path="/tribunal/:code" element={<FinalVotePage />} />
              <Route path="/declassified/:code" element={<DeclassifiedPage />} />
              <Route path="/host/:code" element={<HostWarRoomPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </GameProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
