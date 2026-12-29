import type { IncomingMessage, Server as HttpServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { parse as parseCookieHeader } from "cookie";
import { COOKIE_NAME } from "@shared/const";
import { sdk } from "./_core/sdk";
import { getUserByOpenId } from "./db";
import { log } from "./_core/structured-log";

type Client = {
  userId: number;
  socket: WebSocket;
};

const clients = new Map<WebSocket, Client>();

function safeSend(socket: WebSocket, payload: unknown) {
  if (socket.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify(payload));
}

export function broadcastMessagingEvent(userIds: number[], event: Record<string, unknown>) {
  const targets = new Set(userIds.filter((id) => Number.isInteger(id) && id > 0));
  if (targets.size === 0) return;
  for (const client of clients.values()) {
    if (targets.has(client.userId)) safeSend(client.socket, event);
  }
}

export function messagingRealtimeStats() {
  return { connections: clients.size };
}

async function userFromRequest(req: IncomingMessage) {
  try {
    const header = req.headers.cookie;
    if (!header) return null;
    const cookies = parseCookieHeader(header);
    if (!cookies[COOKIE_NAME]) return null;
    const session = await sdk.authenticateRequest(req as never);
    const user = await getUserByOpenId(session.openId);
    return user ?? null;
  } catch {
    return null;
  }
}

export function attachMessagingRealtime(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = req.url ?? "";
    if (!url.startsWith("/ws/messaging")) return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws, req) => {
    void (async () => {
      const user = await userFromRequest(req);
      if (!user) {
        ws.close(4401, "Unauthorized");
        return;
      }
      clients.set(ws, { userId: user.id, socket: ws });
      safeSend(ws, { type: "hello", userId: user.id });
      ws.on("message", (raw) => {
        try {
          const parsed = JSON.parse(String(raw)) as { type?: string };
          if (parsed.type === "ping") safeSend(ws, { type: "pong", at: Date.now() });
        } catch {
          // Ignore malformed frames. Never log payload contents.
        }
      });
      ws.on("close", () => {
        clients.delete(ws);
      });
      ws.on("error", () => {
        clients.delete(ws);
      });
    })().catch(() => {
      log("warn", "messaging.ws_auth_failed");
      ws.close(1011, "Auth failed");
    });
  });

  log("info", "messaging.realtime_attached", { path: "/ws/messaging" });
  return wss;
}
