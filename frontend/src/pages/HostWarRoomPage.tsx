import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import {
  Activity,
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  Play,
  RefreshCw,
  ShieldAlert,
  UserMinus,
  Vote,
  Zap,
} from 'lucide-react';
import { AgentAvatar, buildAvatarFromSeed } from '../components/avatar/AgentAvatar';
import { FestiveShell } from '../components/layout/FestiveShell';
import { useToast } from '../components/ui/ToastProvider';
import { useGame } from '../context/GameContext';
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
  const { authoritySession, setAuthoritySession, setRoomMeta } = useGame();
  const { mockMode } = useMockMode();
  const { notify } = useToast();

  const [graphData, setGraphData] = useState<HostGraphResponse>({
    nodes: [],
    edges: [],
    metrics: { solve_ms: 0, heal_ms: 0 },
    logs: [],
  });
  const [hostXray, setHostXray] = useState(true);
  const [selectedNode, setSelectedNode] = useState<HostGraphNode | null>(null);
  const [cedarAlert, setCedarAlert] = useState<CedarTestResponse | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [healFlashKey, setHealFlashKey] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const lastSignatureRef = useRef<string>('');
  const [dims, setDims] = useState({ width: 760, height: 500 });

  const fetchGraph = useCallback(async () => {
    try {
      const data = await api.getHostGraph(roomCode);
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
      // keep last snapshot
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
  }, []);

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
      notify(err instanceof Error ? err.message : 'Action failed.', { tone: 'error', persistent: true });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevoke = (node: HostGraphNode) =>
    runAction(`revoke-${node.id}`, async () => {
      await api.dropPlayer(roomCode, node.id);
      setHealFlashKey((k) => k + 1);
      setSelectedNode(null);
      notify(`Revoked ${node.codename} & Auto-Healed!`, { tone: 'heal' });
    });

  const activeCount = graphData.nodes.filter((n) => n.status === 'ACTIVE').length;
  const droppedCount = graphData.nodes.filter((n) => n.status === 'DROPPED').length;
  const impostorCount = graphData.nodes.filter((n) => n.role === 'IMPOSTOR').length;
  const healedEdges = graphData.edges.filter((e) => e.status === 'HEALED').length;
  const pairedPct =
    activeCount > 1 ? Math.min(100, Math.round(((graphData.edges.length * 2) / activeCount) * 100)) : 0;

  return (
    <FestiveShell scene="warroom" showNav={false} wide>
      <div className="space-y-3">
        <div className="game-panel rounded-3xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFD166] border-2 border-[#4A2C18] font-mono text-[10px] font-bold">
                HOST MAP &bull; {roomCode}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#52C44D] text-white border-2 border-[#4A2C18] font-mono text-[10px] font-bold">
                {activeCount} Active &bull; {pairedPct}% Paired
              </span>
              {healedEdges > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF9A3C] border-2 border-[#4A2C18] font-mono text-[10px] font-bold inline-flex items-center gap-1">
                  <Zap className="w-3 h-3" /> {healedEdges} Healed
                </span>
              )}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl">
              Festival Control Center {authoritySession?.authorityName ? `— ${authoritySession.authorityName}` : ''}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHostXray((v) => !v)}
              className={`game-btn px-3 py-1.5 rounded-xl text-xs uppercase inline-flex items-center gap-1.5 ${
                hostXray ? 'bg-[#F04E5E] text-white' : 'bg-white'
              }`}
            >
              {hostXray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              X-Ray: {hostXray ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => void fetchGraph()}
              className="game-btn px-3 py-1.5 rounded-xl bg-[#2EC4C6] text-xs uppercase inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthoritySession(null);
                navigate(`/authority/${roomCode}`);
              }}
              className="game-btn px-2.5 py-1.5 rounded-xl bg-[#FFF3D4]"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Bright Turquoise Archipelago Graph Canvas */}
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="relative min-h-[450px] lg:min-h-[550px] game-panel rounded-3xl overflow-hidden flex flex-col">
              {healFlashKey > 0 && (
                <div
                  key={healFlashKey}
                  className="pointer-events-none absolute inset-0 z-20 animate-heal-flash bg-[#FFD166]/45"
                />
              )}

              <div className="px-4 py-2 bg-[#FFF3D4] border-b-2 border-[#593822] flex flex-wrap gap-3 text-[11px] font-display font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#1FAF73] border border-[#4A2C18]" /> Field Agent
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#F04E5E] border border-[#4A2C18]" /> Impostor ({hostXray ? impostorCount : '?'})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 bg-[#52C44D] rounded" /> Paired
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-1 bg-[#FF9A3C] rounded" /> Auto-Healed
                </span>
              </div>

              <div ref={containerRef} className="relative flex-1 w-full bg-[#E8F9FA]">
                <ForceGraph2D
                  ref={fgRef}
                  width={dims.width}
                  height={dims.height}
                  graphData={fgData}
                  backgroundColor="#E8F9FA"
                  nodeRelSize={7}
                  cooldownTicks={100}
                  onEngineStop={() => fgRef.current?.zoomToFit(320, 56)}
                  onNodeClick={(node) => setSelectedNode(node as GraphNodeObj)}
                  linkWidth={(link) => ((link as GraphLinkObj).status === 'HEALED' ? 4 : 2.5)}
                  linkColor={(link) => {
                    const l = link as GraphLinkObj;
                    if (l.status === 'HEALED') return '#FF9A3C';
                    if (l.status === 'HANDSHAKED') return '#52C44D';
                    return '#2EC4C6';
                  }}
                  linkDirectionalParticles={3}
                  linkDirectionalParticleColor={(link) =>
                    (link as GraphLinkObj).status === 'HEALED' ? '#F04E5E' : '#1FAF73'
                  }
                  nodeCanvasObject={(node, ctx, globalScale) => {
                    const n = node as GraphNodeObj;
                    if (n.x === undefined || n.y === undefined) return;
                    const isDropped = n.status === 'DROPPED';
                    const isImp = hostXray && n.role === 'IMPOSTOR';
                    ctx.beginPath();
                    ctx.arc(n.x, n.y, isImp ? 10 : 8.5, 0, 2 * Math.PI);
                    ctx.fillStyle = isDropped ? '#CBD5E1' : isImp ? '#F04E5E' : '#1FAF73';
                    ctx.fill();
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = '#4A2C18';
                    ctx.stroke();

                    const fs = Math.max(10, 11 / Math.sqrt(globalScale));
                    ctx.font = `700 ${fs}px "Fredoka", sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    ctx.fillStyle = isDropped ? '#64748B' : '#2D241E';
                    ctx.fillText(n.codename, n.x, n.y + 12);
                  }}
                />
              </div>

              {selectedNode && (
                <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm game-panel-warm rounded-2xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <AgentAvatar
                      config={buildAvatarFromSeed(selectedNode.codename, selectedNode.outfit_tag)}
                      size={42}
                      isImpostor={hostXray && selectedNode.role === 'IMPOSTOR'}
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{selectedNode.codename}</p>
                      <p className="text-[10px] font-mono text-[#6E5542] truncate">{selectedNode.outfit_tag}</p>
                      {hostXray && (
                        <p className="text-[10px] font-mono font-bold text-[#F04E5E]">{selectedNode.role}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {selectedNode.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void handleRevoke(selectedNode)}
                        className="game-btn px-2.5 py-1 rounded-lg bg-[#F04E5E] text-white text-[10px] uppercase"
                      >
                        Revoke
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedNode(null)}
                      className="game-btn px-2.5 py-1 rounded-lg bg-white text-[10px]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
            <section className="game-panel rounded-3xl p-4 space-y-2">
              <h2 className="font-display font-bold text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#F04E5E]" /> Authority Controls
              </h2>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction('launch', async () => { await api.launchMission(roomCode); })}
                className="game-btn w-full py-2.5 px-3 rounded-xl bg-[#52C44D] text-white text-xs uppercase flex items-center gap-2"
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
                className="game-btn w-full py-2.5 px-3 rounded-xl bg-[#FFD166] text-xs uppercase flex items-center gap-2"
              >
                <UserMinus className="w-4 h-4" /> 2. Trigger Auto-Heal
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
                className="game-btn w-full py-2.5 px-3 rounded-xl bg-[#F04E5E] text-white text-xs uppercase flex items-center gap-2"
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
                className="game-btn w-full py-2.5 px-3 rounded-xl bg-[#FF9A3C] text-xs uppercase flex items-center gap-2"
              >
                <Vote className="w-4 h-4" /> 4. Start 20s Final Vote
              </button>
            </section>

            <div className="grid grid-cols-3 gap-2">
              <div className="game-panel rounded-2xl p-2.5 text-center">
                <p className="text-[9px] font-mono font-bold uppercase text-[#1FAF73]">Solve</p>
                <p className="font-display font-bold text-lg">{graphData.metrics.solve_ms}ms</p>
              </div>
              <div className="game-panel rounded-2xl p-2.5 text-center">
                <p className="text-[9px] font-mono font-bold uppercase text-[#FF9A3C]">Heal</p>
                <p className="font-display font-bold text-lg">{graphData.metrics.heal_ms}ms</p>
              </div>
              <div className="game-panel rounded-2xl p-2.5 text-center">
                <p className="text-[9px] font-mono font-bold uppercase text-[#2EC4C6]">Paired</p>
                <p className="font-display font-bold text-lg">{pairedPct}%</p>
              </div>
            </div>

            {droppedCount > 0 && (
              <div className="game-panel-warm rounded-2xl p-3 text-xs font-bold flex items-center gap-2 text-[#B45309]">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {droppedCount} revoked/dropped player(s) auto-healed.
              </div>
            )}

            {cedarAlert && (
              <div className="game-panel rounded-2xl bg-[#FFF0F1] p-3 text-xs">
                <p className="font-mono font-bold text-[#F04E5E]">AWS CEDAR: {cedarAlert.decision}</p>
                <p className="text-[#4A2C18] font-semibold mt-0.5">{cedarAlert.reason}</p>
              </div>
            )}

            <section className="flex-1 min-h-[170px] game-panel rounded-3xl p-3.5 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-[10px] uppercase text-[#7A4B2A]">
                  Live AWS + Cedar Log
                </span>
                <span className="text-[9px] font-mono text-[#1FAF73] font-bold">ap-south-1</span>
              </div>
              <div className="flex-1 overflow-y-auto game-scroll space-y-1.5 font-mono text-[10px] max-h-52 pr-1">
                {graphData.logs.map((line, i) => (
                  <div
                    key={i}
                    className={`px-2.5 py-1.5 rounded-lg border ${
                      line.includes('DENY')
                        ? 'bg-[#FFF0F1] text-[#B91C1C] border-[#F04E5E] font-bold'
                        : line.includes('AUTO-HEAL')
                        ? 'bg-[#FFF3D4] text-[#92400E] border-[#FF9A3C] font-bold'
                        : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]'
                    }`}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </FestiveShell>
  );
};
