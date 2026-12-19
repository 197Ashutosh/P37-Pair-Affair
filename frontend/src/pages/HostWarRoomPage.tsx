import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import {
  Activity,
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  Map,
  Network,
  Play,
  RefreshCw,
  ShieldAlert,
  UserMinus,
  Vote,
  Zap,
} from 'lucide-react';
import { AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { SocialHQMap } from '../components/hq/SocialHQMap';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
import { getTheme } from '../data/themes';
import { useMockMode } from '../hooks/useMockMode';
import { api } from '../services/api';
import { mockStore } from '../services/mockStore';
import type { CedarTestResponse, HostGraphNode, HostGraphResponse } from '../types/game';

interface GraphNodeObj extends HostGraphNode {
  x?: number;
  y?: number;
}

interface GraphLinkObj {
  source: string | GraphNodeObj;
  target: string | GraphNodeObj;
  ml_score: number;
  status: 'ASSIGNED' | 'HANDSHAKED' | 'HEALED';
}

export const HostWarRoomPage: React.FC = () => {
  const { code = 'WINTER' } = useParams();
  const roomCode = code.toUpperCase();
  const navigate = useNavigate();
  const { state, authoritySession, setAuthoritySession, setRoomMeta } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();
  const theme = getTheme(state.themeId);

  const [graphData, setGraphData] = useState<HostGraphResponse>({
    nodes: [],
    edges: [],
    metrics: { solve_ms: 0, heal_ms: 0 },
    logs: [],
  });
  const [hostXray, setHostXray] = useState(true);
  const [mapMode, setMapMode] = useState<'graph' | 'hq'>('graph');
  const [selectedNode, setSelectedNode] = useState<HostGraphNode | null>(null);
  const [cedarAlert, setCedarAlert] = useState<CedarTestResponse | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [healFlashKey, setHealFlashKey] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const lastSignatureRef = useRef<string>('');
  const prevHealedCountRef = useRef<number>(0);
  const [dims, setDims] = useState({ width: 760, height: 500 });

  const fetchGraph = useCallback(async () => {
    try {
      const data = await api.getHostGraph(roomCode);
      const healedNow = data.edges.filter((e) => e.status === 'HEALED').length;
      if (healedNow > prevHealedCountRef.current) {
        setHealFlashKey((k) => k + 1);
      }
      prevHealedCountRef.current = healedNow;

      const sig = JSON.stringify({
        n: data.nodes.map((n) => `${n.id}:${n.role}:${n.status}`),
        e: data.edges.map((e) => `${e.source}-${e.target}:${e.status}`),
        m: data.metrics,
        l: data.logs.length,
      });
      if (sig !== lastSignatureRef.current) {
        lastSignatureRef.current = sig;
        setGraphData(data);
      }
    } catch {
      // Keep last known snapshot
    }
  }, [roomCode]);

  useEffect(() => {
    setRoomMeta(roomCode);
    void fetchGraph();
    const poll = window.setInterval(() => void fetchGraph(), 3500);
    return () => window.clearInterval(poll);
  }, [roomCode, setRoomMeta, fetchGraph]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setDims({
        width: Math.max(300, Math.floor(rect.width)),
        height: Math.max(380, Math.floor(rect.height)),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mapMode]);

  const fgData = useMemo(
    () => ({
      nodes: graphData.nodes.map((n) => ({ ...n })),
      links: graphData.edges.map((e) => ({ ...e })),
    }),
    [graphData.nodes, graphData.edges]
  );

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    const charge = fg.d3Force('charge') as { strength?: (val: number) => void } | undefined;
    charge?.strength?.(-360);
    const link = fg.d3Force('link') as { distance?: (val: number) => void } | undefined;
    link?.distance?.(112);
    fg.d3ReheatSimulation?.();
  }, [fgData]);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
      await fetchGraph();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed.', {
        tone: 'error',
        persistent: true,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokePlayer = (node: HostGraphNode) =>
    runAction(`revoke-${node.id}`, async () => {
      await api.dropPlayer(roomCode, node.id);
      setHealFlashKey((k) => k + 1);
      setSelectedNode(null);
      notify(`Revoked ${node.codename} — Auto-Heal triggered!`, {
        subtext: 'Affected partner automatically re-wired.',
        tone: 'heal',
      });
    });

  const activeCount = graphData.nodes.filter((n) => n.status === 'ACTIVE').length;
  const droppedCount = graphData.nodes.filter((n) => n.status === 'DROPPED').length;
  const impostorCount = graphData.nodes.filter((n) => n.role === 'IMPOSTOR').length;
  const healedEdges = graphData.edges.filter((e) => e.status === 'HEALED').length;
  const pairedPct =
    activeCount > 1 ? Math.min(100, Math.round(((graphData.edges.length * 2) / activeCount) * 100)) : 0;

  // Anomalies list
  const anomalies: string[] = [];
  if (droppedCount > 0) anomalies.push(`${droppedCount} revoked/dropped player(s) auto-healed`);
  if (graphData.logs.some((l) => l.includes('CEDAR') && l.includes('DENY')))
    anomalies.push('AWS Cedar blocked a PII leak attempt');
  if (graphData.logs.some((l) => l.includes('SIGNAL JAM') || l.includes('SABOTAGE')))
    anomalies.push('Impostor Signal Jam event recorded');

  return (
    <FestiveShell scene="warroom" showNav={false} wide>
      <div className="space-y-3">
        {/* Tactical Command Header */}
        <div
          className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-[#E9C46A]/20 text-[#FDE68A] font-mono text-[10px] font-bold uppercase">
                Authority War-Room // {roomCode}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#4CC9D6]/15 text-[#B8F2FA] font-mono text-[10px] font-bold">
                {activeCount} Active &bull; {pairedPct}% Coverage
              </span>
              {healedEdges > 0 && (
                <span className="px-2 py-0.5 rounded bg-[#F4A261]/20 text-[#FDE68A] font-mono text-[10px] font-bold inline-flex items-center gap-1">
                  <Zap className="w-3 h-3" /> {healedEdges} Healed
                </span>
              )}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl">
              Live Tactical Command Center
              {authoritySession?.authorityName ? ` — ${authoritySession.authorityName}` : ''}
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setMapMode((m) => (m === 'graph' ? 'hq' : 'graph'))}
              className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-display font-bold inline-flex items-center gap-1.5"
            >
              {mapMode === 'graph' ? <Map className="w-3.5 h-3.5" /> : <Network className="w-3.5 h-3.5" />}
              {mapMode === 'graph' ? '2.5D HQ View' : 'Graph View'}
            </button>
            <button
              type="button"
              onClick={() => setHostXray((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5 border ${
                hostXray ? 'bg-[#E63956] border-[#FF6B8A] text-white' : 'bg-white/10 border-white/15 text-white'
              }`}
            >
              {hostXray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              X-Ray: {hostXray ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => void fetchGraph()}
              className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-display font-bold inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthoritySession(null);
                navigate(`/authority/${roomCode}`);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs font-mono text-[#C5BBA8] inline-flex items-center gap-1"
              title="Lock Authority Console"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Split Layout: Live Graph/HQ Left + Controls/Anomalies/Logs Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 xl:col-span-8">
            <div
              className="relative min-h-[440px] lg:min-h-[560px] rounded-3xl overflow-hidden flex flex-col"
              style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
            >
              {healFlashKey > 0 && (
                <div
                  key={healFlashKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 animate-heal-flash"
                  style={{
                    background: 'radial-gradient(circle, rgba(233,196,106,0.4), transparent 70%)',
                  }}
                />
              )}

              <div className="px-4 py-2 bg-black/40 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase">
                <div className="flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#4CC9D6]" /> Agent
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E63956]" /> Impostor ({hostXray ? impostorCount : 'Masked'})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-0.5 bg-[#34D399]" /> Handshaked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-0.5 bg-[#E9C46A]" /> Auto-Healed
                  </span>
                </div>
                <span className="text-[#C5BBA8]">Click any node to inspect or revoke</span>
              </div>

              {mapMode === 'hq' ? (
                <div className="p-4 flex-1 flex items-center">
                  <SocialHQMap
                    players={graphData.nodes}
                    edges={graphData.edges}
                    theme={theme}
                    showImpostors={hostXray}
                    onSelectPlayer={(p) => {
                      const found = graphData.nodes.find((n) => n.id === p.id);
                      if (found) setSelectedNode(found);
                    }}
                  />
                </div>
              ) : (
                <div ref={containerRef} className="relative flex-1 w-full bg-[#0C121D]">
                  <ForceGraph2D
                    ref={fgRef}
                    width={dims.width}
                    height={dims.height}
                    graphData={fgData}
                    backgroundColor="#0C121D"
                    nodeRelSize={7}
                    cooldownTicks={100}
                    onEngineStop={() => fgRef.current?.zoomToFit(320, 56)}
                    onNodeClick={(node) => setSelectedNode(node as GraphNodeObj)}
                    linkWidth={(link) => {
                      const l = link as GraphLinkObj;
                      return l.status === 'HEALED' ? 3.5 : l.status === 'HANDSHAKED' ? 2.6 : 1.6;
                    }}
                    linkColor={(link) => {
                      const l = link as GraphLinkObj;
                      if (l.status === 'HEALED') return '#E9C46A';
                      if (l.status === 'HANDSHAKED') return '#34D399';
                      return 'rgba(76, 201, 214, 0.52)';
                    }}
                    linkDirectionalParticles={(link) => ((link as GraphLinkObj).status === 'HEALED' ? 5 : 2)}
                    linkDirectionalParticleColor={(link) =>
                      (link as GraphLinkObj).status === 'HEALED' ? '#FDE68A' : '#4CC9D6'
                    }
                    nodeCanvasObject={(node, ctx, globalScale) => {
                      const n = node as GraphNodeObj;
                      if (n.x === undefined || n.y === undefined) return;
                      const isDropped = n.status === 'DROPPED';
                      const isImp = hostXray && n.role === 'IMPOSTOR';
                      const pulse = Math.sin(Date.now() / 260) * 2.5;

                      if (!isDropped) {
                        ctx.beginPath();
                        ctx.arc(n.x, n.y, (isImp ? 11 + pulse : 10), 0, 2 * Math.PI);
                        ctx.fillStyle = isImp ? 'rgba(230,57,86,0.28)' : 'rgba(76,201,214,0.16)';
                        ctx.fill();
                      }

                      ctx.beginPath();
                      ctx.arc(n.x, n.y, isImp ? 8.5 : 7.5, 0, 2 * Math.PI);
                      ctx.fillStyle = isDropped ? '#334155' : isImp ? '#E63956' : '#4CC9D6';
                      ctx.fill();
                      ctx.lineWidth = 1.6;
                      ctx.strokeStyle = isDropped ? '#64748B' : '#FFF8EB';
                      ctx.stroke();

                      const fontSize = Math.max(9.5, 11 / Math.sqrt(globalScale));
                      ctx.font = `600 ${fontSize}px "Space Grotesk", sans-serif`;
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'top';
                      ctx.fillStyle = isDropped ? '#64748B' : '#F8F1E5';
                      ctx.fillText(n.codename, n.x, n.y + 11);
                    }}
                  />
                </div>
              )}

              {/* Selected Player Inspector + Revoke Action */}
              {selectedNode && (
                <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm rounded-2xl bg-[#1A2130]/95 border border-[#E9C46A]/65 p-3 shadow-2xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AgentAvatar
                      config={buildAvatarFromSeed(selectedNode.codename, selectedNode.outfit_tag)}
                      size={44}
                      isImpostor={hostXray && selectedNode.role === 'IMPOSTOR'}
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">
                        {selectedNode.codename}
                      </p>
                      <p className="text-[10px] font-mono text-[#C5BBA8] truncate">
                        {selectedNode.outfit_tag} &bull; {selectedNode.status}
                      </p>
                      {hostXray && (
                        <p className="text-[10px] font-mono font-bold text-[#F4A261]">
                          ROLE: {selectedNode.role}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {selectedNode.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void handleRevokePlayer(selectedNode)}
                        className="px-2.5 py-1 rounded-lg bg-[#E63956] text-white text-[10px] font-mono font-bold uppercase"
                      >
                        Revoke
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedNode(null)}
                      className="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] font-mono"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Controls + Anomaly Alerts + Metrics + Ledger */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
            {/* Live Controls (NO Seed Bots in Live Production!) */}
            <section
              className="rounded-3xl p-4 space-y-2"
              style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
            >
              <h2 className="font-mono font-bold text-xs uppercase tracking-[0.18em] text-[#F4A261] flex items-center gap-2">
                <Activity className="w-4 h-4" /> Authority Game Controls
              </h2>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction('launch', async () => { await api.launchMission(roomCode); })}
                className="w-full py-2.5 px-3 rounded-xl bg-[#4CC9D6] text-[#0E1726] font-display font-bold text-xs uppercase flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> 1. Launch Matchmaking (Real Players)
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runAction('drop', async () => {
                    await api.dropPlayer(roomCode);
                    setHealFlashKey((k) => k + 1);
                  })
                }
                className="w-full py-2.5 px-3 rounded-xl bg-[#E9C46A] text-[#0E1726] font-display font-bold text-xs uppercase flex items-center gap-2"
              >
                <UserMinus className="w-4 h-4" /> 2. Trigger Auto-Heal Test
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runAction('cedar', async () => {
                    const res = await api.cedarTest(roomCode);
                    setCedarAlert(res);
                  })
                }
                className="w-full py-2.5 px-3 rounded-xl bg-[#E63956] text-white font-display font-bold text-xs uppercase flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4" /> 3. Test Cedar PII Lock (DENY)
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runAction('vote', async () => {
                    if (mockMode) mockStore.startFinalVote(roomCode);
                    else await api.submitVote(roomCode, { voter_id: 'HOST_TRIGGER', accused_ids: [] });
                  })
                }
                className="w-full py-2.5 px-3 rounded-xl bg-white/10 border border-white/20 text-white font-display font-bold text-xs uppercase flex items-center gap-2"
              >
                <Vote className="w-4 h-4 text-[#F4A261]" /> 4. Start 20s Final Tribunal
              </button>
            </section>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl p-2.5 bg-black/30 border border-white/10">
                <p className="text-[9px] font-mono uppercase text-[#4CC9D6]">Solve</p>
                <p className="font-mono font-bold text-lg">{graphData.metrics.solve_ms}ms</p>
              </div>
              <div className="rounded-2xl p-2.5 bg-black/30 border border-white/10">
                <p className="text-[9px] font-mono uppercase text-[#E9C46A]">Heal</p>
                <p className="font-mono font-bold text-lg">{graphData.metrics.heal_ms}ms</p>
              </div>
              <div className="rounded-2xl p-2.5 bg-black/30 border border-white/10">
                <p className="text-[9px] font-mono uppercase text-[#34D399]">Paired</p>
                <p className="font-mono font-bold text-lg">{pairedPct}%</p>
              </div>
            </div>

            {/* Anomaly Detection Feed */}
            {anomalies.length > 0 && (
              <div className="rounded-2xl bg-[#2D141C] border border-[#E63956]/55 p-3 space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase text-[#FFB3C1] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Anomaly Alerts
                </p>
                {anomalies.map((a, i) => (
                  <p key={i} className="text-[11px] font-mono text-[#FFE4E6]">{a}</p>
                ))}
              </div>
            )}

            {cedarAlert && (
              <div className="rounded-2xl bg-[#34101B] border border-[#E63956] p-3 space-y-1">
                <p className="font-mono text-[10px] font-bold text-[#FDE68A]">
                  AWS CEDAR: {cedarAlert.decision} ({cedarAlert.policy_id})
                </p>
                <p className="text-[11px] font-mono text-[#FFE4E6]">{cedarAlert.reason}</p>
              </div>
            )}

            {/* Live AWS + Cedar Event Ledger */}
            <section
              className="flex-1 min-h-[180px] rounded-3xl p-3.5 flex flex-col"
              style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-[10px] uppercase text-[#E9C46A]">
                  Live AWS + Cedar Ledger
                </span>
                <span className="text-[9px] font-mono text-[#4CC9D6]">ap-south-1</span>
              </div>
              <div className="flex-1 overflow-y-auto noir-scroll space-y-1.5 font-mono text-[10px] max-h-56 pr-1">
                {graphData.logs.map((line, i) => {
                  const isCedar = line.includes('CEDAR') || line.includes('DENY');
                  const isHeal = line.includes('AUTO-HEAL');
                  return (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        isCedar
                          ? 'bg-[#E63956]/20 text-[#FFD6DF] border-[#E63956]/55'
                          : isHeal
                          ? 'bg-[#E9C46A]/20 text-[#FDE68A] border-[#E9C46A]/55'
                          : 'bg-black/35 text-[#D4CBB8] border-white/10'
                      }`}
                    >
                      {line}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </FestiveShell>
  );
};
