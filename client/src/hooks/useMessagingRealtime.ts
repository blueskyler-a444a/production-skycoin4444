import { useEffect, useRef, useState } from "react";

type Handler = (event: { type?: string; [key: string]: unknown }) => void;

export function useMessagingRealtime(enabled: boolean, onEvent: Handler) {
  const handler = useRef(onEvent);
  handler.current = onEvent;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let closed = false;
    let socket: WebSocket | null = null;
    let retry: number | null = null;
    let ping: number | null = null;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === "https:" ? "wss" : "ws";
      socket = new WebSocket(`${protocol}://${window.location.host}/ws/messaging`);
      socket.onopen = () => {
        setConnected(true);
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
        setConnected(false);
        if (ping) window.clearInterval(ping);
        if (!closed) retry = window.setTimeout(connect, 2500);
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

  return connected;
}
