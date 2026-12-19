import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';

export const AuthorityLoginPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { setAuthoritySession } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();

  const [authorityName, setAuthorityName] = useState('');
  const [targetRoom, setTargetRoom] = useState(roomCode);
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.authorityLogin(authorityName, accessCode, targetRoom.trim().toUpperCase() || 'WINTER');
      setAuthoritySession({
        authenticated: true,
        authorityName: res.authority_name,
        roomCode: targetRoom.trim().toUpperCase() || 'WINTER',
        token: res.token,
        mode: res.mode,
        loggedInAt: Date.now(),
      });
      notify(`Welcome, ${res.authority_name}!`, { tone: 'info' });
      navigate(`/host/${targetRoom.trim().toUpperCase() || 'WINTER'}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authority login failed.';
      setError(msg);
      notify(msg, { tone: 'error', persistent: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <FestiveShell scene="warroom" showNav={false} scrollMode="page">
      <div className="py-5">
        <section className="game-panel rounded-[30px] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-[#FFD166] border-2 border-[#4A2C18] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#4A2C18]" />
            </span>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase text-[#FF9A3C]">
                Organizer Gate
              </span>
              <h1 className="font-display font-bold text-2xl">Host &amp; Authority Login</h1>
            </div>
          </div>

          <div className="rounded-2xl bg-[#E8FAF2] border-2 border-[#1FAF73] p-3 text-xs font-bold text-[#157850] flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {mockMode
                ? 'Mock Mode preview: enter any 4+ character code locally. Production checks POST /authority/login server-side.'
                : 'Validated strictly on the backend server — never stored in frontend code.'}
            </span>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="text"
              required
              value={authorityName}
              onChange={(e) => setAuthorityName(e.target.value)}
              placeholder="Your Organizer Name"
              className="game-input w-full rounded-2xl px-4 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              value={targetRoom}
              onChange={(e) => setTargetRoom(e.target.value.toUpperCase())}
              placeholder="Room Code (WINTER)"
              className="game-input w-full rounded-2xl px-4 py-2.5 font-mono uppercase tracking-widest text-sm"
            />
            <input
              type="password"
              required
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Authority Access Code"
              className="game-input w-full rounded-2xl px-4 py-2.5 font-mono text-sm"
            />

            {error && (
              <div className="rounded-2xl bg-[#FFF0F1] border-2 border-[#F04E5E] p-3 text-xs font-bold text-[#B91C1C] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" /> <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="game-btn w-full py-3.5 rounded-2xl bg-[#FFD166] text-base uppercase inline-flex items-center justify-center gap-2"
            >
              {loading ? 'Checking...' : 'Open Island Control Center'} <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </section>
      </div>
    </FestiveShell>
  );
};
