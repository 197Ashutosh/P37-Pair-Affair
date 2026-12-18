import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import {
  Activity,
  Bot,
  Eye,
  EyeOff,
  Play,
  RefreshCw,
  ShieldAlert,
  UserMinus,
  Vote,
  Zap,
} from 'lucide-react';
import { ChunkyButton } from '../components/fx/ChunkyButton';
import { DiscoBallProp, GingerbreadProp } from '../components/illustrations/FestiveDecor';
import { FestiveShell } from '../components/layout/FestiveShell';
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
  const { setRoomMeta } = useGame();
  const { mockMode } = useMockMode();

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
  const [pulsePhase, setPulsePhase] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
  const lastSignatureRef = useRef<string>('');
  const [dims, setDims] = useState({ width: 760, height: 540 });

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
      // Keep last known graph snapshot if polling fails
    }
  }, [roomCode]);

  useEffect(() => {
    setRoomMeta(roomCode);
    void fetchGraph();
    const poll = window.setInterval(() => {
      void fetchGraph();
    }, 3500);
    return () => window.clearInterval(poll);
  }, [roomCode, setRoomMeta, fetchGraph]);

  useEffect(() => {
    const anim = window.setInterval(() => {
      setPulsePhase((p) => (p + 1) % 360);
    }, 120);
    return () => window.clearInterval(anim);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setDims({
        width: Math.max(300, Math.floor(rect.width)),
        height: Math.max(400, Math.floor(rect.height)),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fgData = useMemo(() => {
    return {
      nodes: graphData.nodes.map((n) => ({ ...n })),
      links: graphData.edges.map((e) => ({ ...e })),
    };
  }, [graphData.nodes, graphData.edges]);

  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    const charge = fg.d3Force('charge') as { strength?: (val: number) => void } | undefined;
    charge?.strength?.(-250);
    const link = fg.d3Force('link') as { distance?: (val: number) => void } | undefined;
    link?.distance?.(92);
    fg.d3ReheatSimulation?.();
  }, [fgData]);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
      await fetchGraph();
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedBots = () =>
    runAction('seed', async () => {
      await api.seedBots(roomCode);
    });

  const handleLaunchMission = () =>
    runAction('launch', async () => {
      await api.launchMission(roomCode);
    });

  const handleDropPlayers = () =>
    runAction('drop', async () => {
      await api.dropPlayer(roomCode);
    });

  const handleCedarTest = () =>
    runAction('cedar', async () => {
      const res = await api.cedarTest(roomCode);
      setCedarAlert(res);
    });

  const handleStartFinalVote = () =>
    runAction('vote', async () => {
      if (mockMode) {
        mockStore.startFinalVote(roomCode);
      } else {
        await api.submitVote(roomCode, { voter_id: 'HOST_TRIGGER', accused_ids: [] });
      }
    });

  const activeCount = graphData.nodes.filter((n) => n.status === 'ACTIVE').length;
  const impostorCount = graphData.nodes.filter((n) => n.role === 'IMPOSTOR').length;
  const healedEdges = graphData.edges.filter((e) => e.status === 'HEALED').length;

  return (
    <FestiveShell scene="warroom" showNav={false} wide={true}>
      <div className="space-y-4">
        {/* Widescreen Projector Header Banner */}
        <div className="bg-white poster-outline-lg rounded-[26px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <DiscoBallProp size={52} />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-sunshine-yellow border-2 border-ink font-mono font-bold text-xs">
                  PROJECTOR WAR-ROOM • {roomCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-blue border-2 border-ink font-mono font-bold text-xs">
                  {activeCount}/{graphData.nodes.length} ACTIVE NODES
                </span>
                {healedEdges > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-sunshine-yellow border-2 border-ink font-mono font-bold text-xs">
                    ⚡ {healedEdges} AUTO-HEALED EDGES
                  </span>
                )}
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl mt-1">
                PAIR AFFAIR Live Party Graph
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <ChunkyButton
              type="button"
              size="sm"
              variant={hostXray ? 'red' : 'white'}
              onClick={() => setHostXray((v) => !v)}
            >
              {hostXray ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              Host X-Ray: {hostXray ? 'ON' : 'OFF'}
            </ChunkyButton>
            <ChunkyButton type="button" size="sm" variant="white" onClick={() => void fetchGraph()}>
              <RefreshCw className="w-4 h-4" /> Refresh
            </ChunkyButton>
          </div>
        </div>

        {/* 65% Left Graph / 35% Right Control Deck Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT 65% (7 cols on lg, 8 on xl) */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <div className="relative flex-1 min-h-[460px] lg:min-h-[580px] bg-white poster-outline-lg rounded-[28px] overflow-hidden flex flex-col">
              {/* Graph Legend Strip */}
              <div className="px-4 py-2.5 bg-cream border-b-[2.5px] border-ink flex flex-wrap items-center justify-between gap-2 text-xs font-display font-extrabold">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-sky-blue border-2 border-ink inline-block" />
                    Field Agent
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-festive-red border-2 border-ink inline-block" />
                    Impostor ({hostXray ? impostorCount : 'Hidden'})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-5 h-1.5 bg-christmas-green border border-ink inline-block rounded" />
                    Handshaked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-5 h-1.5 bg-sunshine-yellow border border-ink inline-block rounded" />
                    Auto-Healed
                  </span>
                </div>
                <GingerbreadProp size={30} />
              </div>

              {/* Force Graph Canvas */}
              <div ref={containerRef} className="relative flex-1 w-full bg-[#FFFDF8]">
                <ForceGraph2D
                  ref={fgRef}
                  width={dims.width}
                  height={dims.height}
                  graphData={fgData}
                  backgroundColor="#FFFDF8"
                  nodeRelSize={7}
                  cooldownTicks={100}
                  onEngineStop={() => fgRef.current?.zoomToFit(320, 56)}
                  onNodeClick={(node) => setSelectedNode(node as GraphNodeObj)}
                  linkWidth={(link) => {
                    const l = link as GraphLinkObj;
                    return l.status === 'HEALED' ? 4 : l.status === 'HANDSHAKED' ? 3.2 : 2;
                  }}
                  linkColor={(link) => {
                    const l = link as GraphLinkObj;
                    if (l.status === 'HEALED') return '#FFD447';
                    if (l.status === 'HANDSHAKED') return '#26A653';
                    return '#55C5EA';
                  }}
                  linkDirectionalParticles={(link) => ((link as GraphLinkObj).status === 'HEALED' ? 4 : 2)}
                  linkDirectionalParticleWidth={3.5}
                  linkDirectionalParticleColor={(link) =>
                    (link as GraphLinkObj).status === 'HEALED' ? '#ED303B' : '#26A653'
                  }
                  linkCanvasObjectMode={() => 'after'}
                  linkCanvasObject={(link, ctx) => {
                    const l = link as GraphLinkObj;
                    const src = l.source as GraphNodeObj;
                    const tgt = l.target as GraphNodeObj;
                    if (src.x === undefined || src.y === undefined || tgt.x === undefined || tgt.y === undefined) {
                      return;
                    }
                    const midX = (src.x + tgt.x) / 2;
                    const midY = (src.y + tgt.y) / 2;
                    const pct = `${Math.round(l.ml_score * 100)}%`;
                    ctx.font = 'bold 9px "JetBrains Mono", monospace';
                    ctx.fillStyle = '#171717';
                    ctx.textAlign = 'center';
                    ctx.fillText(pct, midX, midY - 3);
                  }}
                  nodeCanvasObject={(node, ctx, globalScale) => {
                    const n = node as GraphNodeObj;
                    if (n.x === undefined || n.y === undefined) return;
                    const isDropped = n.status === 'DROPPED';
                    const isImpostor = hostXray && n.role === 'IMPOSTOR';
                    const pulseR = isImpostor ? 10 + Math.sin(pulsePhase * 0.4) * 2.5 : 8.5;

                    if (isImpostor && !isDropped) {
                      ctx.beginPath();
                      ctx.arc(n.x, n.y, pulseR + 4, 0, 2 * Math.PI);
                      ctx.fillStyle = 'rgba(237, 48, 59, 0.22)';
                      ctx.fill();
                    }

                    ctx.beginPath();
                    ctx.arc(n.x, n.y, isImpostor ? 10 : 8.5, 0, 2 * Math.PI);
                    ctx.fillStyle = isDropped
                      ? '#D4D4D8'
                      : isImpostor
                      ? '#ED303B'
                      : '#55C5EA';
                    ctx.fill();

                    ctx.lineWidth = isDropped ? 1.5 : 2.2;
                    ctx.strokeStyle = '#171717';
                    if (isDropped) ctx.setLineDash([3, 2]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    const fontSize = Math.max(10, 11 / Math.sqrt(globalScale));
                    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    ctx.fillStyle = isDropped ? '#71717A' : '#171717';
                    ctx.fillText(n.codename, n.x, n.y + 12);
                  }}
                />

                {selectedNode && (
                  <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-sunshine-yellow poster-outline rounded-2xl p-3 text-xs flex items-center justify-between gap-3">
                    <div>
                      <p className="font-display font-extrabold text-sm">
                        {selectedNode.codename}{' '}
                        <span className="font-mono text-[11px]">({selectedNode.status})</span>
                      </p>
                      <p className="font-semibold text-ink/80">{selectedNode.outfit_tag}</p>
                      {hostXray && (
                        <p className="font-mono font-bold text-deep-burgundy mt-0.5">
                          Role: {selectedNode.role}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNode(null)}
                      className="px-2 py-1 bg-white border-2 border-ink rounded-lg font-bold"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT 35% (5 cols on lg, 4 on xl): Control Deck + Metrics + AWS/Cedar Terminal */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
            {/* Control Deck */}
            <section className="bg-white poster-outline-lg rounded-[26px] p-4 space-y-2.5">
              <h2 className="font-display font-extrabold text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-festive-red" /> Host Control Deck
              </h2>

              <ChunkyButton
                type="button"
                variant="blue"
                className="w-full justify-start"
                disabled={busyAction !== null}
                onClick={handleSeedBots}
              >
                <Bot className="w-4 h-4 shrink-0" /> 1. Seed 18 Bots
              </ChunkyButton>

              <ChunkyButton
                type="button"
                variant="green"
                className="w-full justify-start"
                disabled={busyAction !== null}
                onClick={handleLaunchMission}
              >
                <Play className="w-4 h-4 shrink-0" /> 2. Launch Mission
              </ChunkyButton>

              <ChunkyButton
                type="button"
                variant="yellow"
                className="w-full justify-start"
                disabled={busyAction !== null}
                onClick={handleDropPlayers}
              >
                <UserMinus className="w-4 h-4 shrink-0" /> 3. Simulate 2 Dropouts (Auto-Heal)
              </ChunkyButton>

              <ChunkyButton
                type="button"
                variant="red"
                className="w-full justify-start"
                disabled={busyAction !== null}
                onClick={handleCedarTest}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" /> 4. Test AI Privacy Hack (AWS Cedar DENY)
              </ChunkyButton>

              <ChunkyButton
                type="button"
                variant="burgundy"
                className="w-full justify-start"
                disabled={busyAction !== null}
                onClick={handleStartFinalVote}
              >
                <Vote className="w-4 h-4 shrink-0" /> 5. Start Final Vote
              </ChunkyButton>
            </section>

            {/* Live Solve / Heal Latency Metrics */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-sky-blue poster-outline rounded-2xl p-3">
                <span className="text-[10px] font-mono font-bold uppercase block">BLOSSOM SOLVE</span>
                <span className="font-mono font-bold text-2xl">
                  {graphData.metrics.solve_ms}ms
                </span>
              </div>
              <div className="bg-sunshine-yellow poster-outline rounded-2xl p-3">
                <span className="text-[10px] font-mono font-bold uppercase flex items-center gap-1">
                  <Zap className="w-3 h-3" /> AUTO-HEAL
                </span>
                <span className="font-mono font-bold text-2xl">
                  {graphData.metrics.heal_ms}ms
                </span>
              </div>
            </div>

            {/* Cedar DENY Callout when triggered */}
            {cedarAlert && (
              <div className="bg-festive-red text-white poster-outline rounded-2xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-sunshine-yellow text-ink border border-ink font-mono font-bold text-[11px]">
                    AWS CEDAR: {cedarAlert.decision}
                  </span>
                  <span className="font-mono text-[10px] opacity-90">{cedarAlert.policy_id}</span>
                </div>
                <p className="text-xs font-semibold">{cedarAlert.reason}</p>
              </div>
            )}

            {/* Live JetBrains Mono AWS & Cedar Security Ledger */}
            <section className="flex-1 min-h-[200px] bg-deep-burgundy text-cream poster-outline-lg rounded-[26px] p-4 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono font-bold text-xs text-sunshine-yellow">
                  LIVE AWS + CEDAR LOGS
                </span>
                <span className="text-[10px] font-mono text-sky-blue">ap-south-1</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[11px] leading-relaxed max-h-60 pr-1">
                {graphData.logs.map((line, i) => {
                  const isCedarDeny = line.includes('CEDAR') || line.includes('DENY');
                  const isHeal = line.includes('AUTO-HEAL');
                  return (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        isCedarDeny
                          ? 'bg-festive-red text-white border-ink font-bold'
                          : isHeal
                          ? 'bg-sunshine-yellow text-ink border-ink font-bold'
                          : 'bg-ink/35 text-cream border-white/15'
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
