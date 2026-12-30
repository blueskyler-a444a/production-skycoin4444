import { useEffect, useRef, useState } from "react";

type Handler = (event: { type?: string; [key: string]: unknown }) => void;

export function useMessagingRealtime(enabled: boolean, onEvent: Handler) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [status, setStatus] = useState<"connecting" | "connected" | "reconnecting">("connecting");
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let closed = false;
    let socket: WebSocket | null = null;
    let retry: number | null = null;
    let ping: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      setStatus(attempt > 0 ? "reconnecting" : "connecting");
      const protocol = window.location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${protocol}://${window.location.host}/ws/messaging`);
      socket.onopen = () => {
        attempt = 0;
        setReconnectAttempt(0);
        setStatus("connected");
        ping = window.setInterval(() => {
          if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping" }));
        }, 20_000);
      };
      socket.onmessage = (message) => {
        try {
          handler.current(JSON.parse(String(message.data)));
        } catch {
          // Ignore malformed realtime frames.
        }
      };
      socket.onclose = () => {
        if (ping) {
          window.clearInterval(ping);
          ping = null;
        }
        if (!closed) {
          attempt += 1;
          setReconnectAttempt(attempt);
          setStatus("reconnecting");
          retry = window.setTimeout(connect, Math.min(2500 * 2 ** Math.min(attempt - 1, 4), 30_000));
        }
      };
      socket.onerror = () => {
        setStatus("reconnecting");
      };
    };

    connect();
    return () => {
      closed = true;
      if (retry) window.clearTimeout(retry);
      if (ping) window.clearInterval(ping);
      socket?.close();
    };
  }, [enabled]);

  return { status, reconnectAttempt };
}
