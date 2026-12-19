import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Lock, ShieldCheck, ShieldAlert } from 'lucide-react';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';

/**
 * Separate Authority Registration & Login Gate.
 * SECURITY: Access code is NEVER embedded or checked inside frontend code.
 * Live verification runs strictly through server endpoint POST /authority/login.
 */
export const AuthorityLoginPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, setAuthoritySession } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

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
      notify(
        res.mode === 'demo-preview'
          ? 'Authority preview unlocked (Mock Mode)'
          : `Authority verified: ${res.authority_name}`,
        { tone: 'info', durationMs: 6000 }
      );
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
      <div className="space-y-4 py-4">
        <section
          className="rounded-[28px] p-5 space-y-4"
          style={{ backgroundColor: theme.surface, border: `1px solid ${theme.accent}66` }}
        >
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#E9C46A]/20 border border-[#E9C46A]/55 text-[#E9C46A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9C46A] block">
                Command Center Gate
              </span>
              <h1 className="font-display font-bold text-xl text-[#FFF8EB]">
                Authority Access
              </h1>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#C5BBA8]">
            Dedicated login for event organizers &amp; moderators to monitor live matchmaking, spot anomalies, inspect authorized player state, and revoke participants.
          </p>

          <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex items-start gap-2 text-[11px] font-mono text-[#C5BBA8]">
            <Lock className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
            <span>
              {mockMode
                ? 'Mock Mode active: preview login works locally; live production validates the authority code on FastAPI (POST /authority/login).'
                : 'Your authority access code is validated exclusively server-side and never stored in browser code.'}
            </span>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="text"
              required
              value={authorityName}
              onChange={(e) => setAuthorityName(e.target.value)}
              placeholder="Authority Name"
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 text-xs text-[#FFF8EB]"
            />
            <input
              type="text"
              required
              value={targetRoom}
              onChange={(e) => setTargetRoom(e.target.value.toUpperCase())}
              placeholder="Room Code (e.g. WINTER)"
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 font-mono font-bold text-xs uppercase tracking-widest text-[#FFF8EB]"
            />
            <input
              type="password"
              required
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Server-issued Authority Access Code"
              className="w-full rounded-xl bg-black/40 border border-white/20 px-3.5 py-2.5 font-mono text-xs text-[#FFF8EB]"
            />

            {error && (
              <div className="rounded-xl bg-[#E63956]/20 border border-[#E63956]/60 p-3 text-[11px] font-mono text-[#FFD6DF] flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-display font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ backgroundColor: theme.accent, color: '#0E1726' }}
            >
              {loading ? 'Verifying...' : 'Authenticate & Open War-Room'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </FestiveShell>
  );
};
