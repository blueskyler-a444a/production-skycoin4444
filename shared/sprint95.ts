/** Sprint 95 messaging and calling helpers. Keep payloads small and never include emails. */

export const SPRINT95_REACTIONS = ["🔥", "😂", "💎", "🫶", "🚀", "❤️", "👍"] as const;
export type Sprint95Reaction = (typeof SPRINT95_REACTIONS)[number];

export const SPRINT95_REPORT_REASONS = ["spam", "harassment", "hate_speech", "scam", "other"] as const;
export type Sprint95ReportReason = (typeof SPRINT95_REPORT_REASONS)[number];

export const SPRINT95_REQUEST_STATUSES = ["accepted", "pending", "declined"] as const;
export type Sprint95RequestStatus = (typeof SPRINT95_REQUEST_STATUSES)[number];

export const SPRINT95_THREAD_CONTEXTS = ["dm", "dating", "lounge"] as const;
export type Sprint95ThreadContext = (typeof SPRINT95_THREAD_CONTEXTS)[number];

export const SPRINT95_PUBLIC_STUN = [
  "stun:stun.l.google.com:19302",
  "stun:stun1.l.google.com:19302",
] as const;

export const SPRINT95_MAX_MESSAGE = 4000;
export const SPRINT95_MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const SPRINT95_MAX_VOICE_BYTES = 2 * 1024 * 1024;
export const SPRINT95_RING_TIMEOUT_MS = 30_000;

const LINK_RE = /https?:\/\/|www\./gi;

export function isSprint95Reaction(value: string): value is Sprint95Reaction {
  return (SPRINT95_REACTIONS as readonly string[]).includes(value);
}

export function isSprint95ReportReason(value: string): value is Sprint95ReportReason {
  return (SPRINT95_REPORT_REASONS as readonly string[]).includes(value);
}

export function sanitizeMessageText(value: string, max = SPRINT95_MAX_MESSAGE) {
  return value.replaceAll("\0", "").trim().slice(0, max);
}

export function spamGuard(content: string): { ok: true } | { ok: false; message: string } {
  const text = sanitizeMessageText(content);
  if (!text) return { ok: false, message: "Message cannot be empty." };
  if (text.length >= 24 && /^(.)\1+$/.test(text.replace(/\s/g, ""))) {
    return { ok: false, message: "Message looks like spam." };
  }
  const links = text.match(LINK_RE) ?? [];
  if (links.length >= 6) return { ok: false, message: "Too many links in one message." };
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length >= 12) {
    const unique = new Set(words);
    if (unique.size <= 2) return { ok: false, message: "Message looks like spam." };
  }
  return { ok: true };
}

export function iceServersFromEnv(env: Record<string, string | undefined> = process.env) {
  const servers: Array<{ urls: string | string[]; username?: string; credential?: string }> = [
    { urls: [...SPRINT95_PUBLIC_STUN] },
  ];
  const turnUrl = env.TURN_URL?.trim() || env.WEBRTC_TURN_URL?.trim();
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: env.TURN_USERNAME?.trim() || env.WEBRTC_TURN_USERNAME?.trim() || undefined,
      credential: env.TURN_CREDENTIAL?.trim() || env.WEBRTC_TURN_CREDENTIAL?.trim() || undefined,
    });
  }
  return {
    iceServers: servers,
    turnConfigured: Boolean(turnUrl),
    fallbackMessage: turnUrl
      ? null
      : "This call uses a free public STUN server. If your network blocks direct peer connections, the call cannot continue because no TURN relay is configured.",
  };
}

export function missedCallCopy(media: string) {
  return media === "video" ? "Missed video call" : "Missed voice call";
}

export const SPRINT95_PARTY_MAX = 4;
export const SPRINT95_ONLINE_WINDOW_MS = 90_000;

export function extractFirstHttpUrl(content: string) {
  const match = content.match(/https?:\/\/[^\s<>"']+/i);
  return match?.[0]?.replace(/[),.]+$/, "") ?? null;
}

export function isPublicHttpUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host === "127.0.0.1" || host === "::1") return false;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.)/.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function friendInvitePath(token: string) {
  return `/friends?invite=${encodeURIComponent(token)}`;
}
