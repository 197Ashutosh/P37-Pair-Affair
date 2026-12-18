import { useEffect, useRef, useState } from 'react';
import { isMockModeEnabled } from '../hooks/useMockMode';
import { subscribeMockSocket } from '../services/mockStore';
import type { WsEvent } from '../types/game';

interface UseGameSocketOptions {
  roomCode?: string;
  playerId?: string;
  onEvent?: (event: WsEvent) => void;
}

export function useGameSocket({ roomCode, playerId, onEvent }: UseGameSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<WsEvent | null>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    const code = (roomCode || 'WINTER').toUpperCase();

    if (isMockModeEnabled()) {
      setConnected(true);
      const unsub = subscribeMockSocket(code, (ev) => {
        setLastEvent(ev);
        onEventRef.current?.(ev);
      });
      return () => {
        unsub();
        setConnected(false);
      };
    }

    const rawWsBase = (import.meta.env.VITE_WS_URL as string | undefined) || 'ws://localhost:8000/ws';
    const wsBase = rawWsBase.replace(/\/+$/, '');
    const params = new URLSearchParams({
      room: code,
      player: playerId || 'guest',
    });

    let ws: WebSocket | null = null;
    let closed = false;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (closed) return;
      ws = new WebSocket(`${wsBase}?${params.toString()}`);

      ws.onopen = () => {
        setConnected(true);
      };

      ws.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(msg.data as string) as WsEvent;
          if (parsed && parsed.type) {
            setLastEvent(parsed);
            onEventRef.current?.(parsed);
          }
        } catch {
          // Ignore non-JSON keepalive frames
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [roomCode, playerId]);

  return { connected, lastEvent };
}
