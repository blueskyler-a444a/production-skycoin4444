import type { NextFunction, Request, Response } from "express";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const PRODUCTION_ALIAS_HOSTS = new Set([
  "www.skycoin4444.com",
  "skycoin4444.net",
  "www.skycoin4444.net",
  "skycoin4444.info",
  "www.skycoin4444.info",
  "skycoin4444.store",
  "www.skycoin4444.store",
]);

function trimOrigin(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getCanonicalOrigin(): string | null {
  return trimOrigin(process.env.CANONICAL_ORIGIN) ?? trimOrigin(process.env.PUBLIC_URL);
}

export function getPublicOrigin(): string | null {
  return trimOrigin(process.env.PUBLIC_URL) ?? getCanonicalOrigin();
}

function hostnameOf(origin: string): string | null {
  try {
    return new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function wwwOrigin(origin: string): string | null {
  try {
    const url = new URL(origin);
    if (url.hostname.startsWith("www.")) return null;
    url.hostname = `www.${url.hostname}`;
    return url.origin;
  } catch {
    return null;
  }
}

export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  for (const value of [
    process.env.CANONICAL_ORIGIN,
    process.env.PUBLIC_URL,
    process.env.VITE_PUBLIC_URL,
  ]) {
    const origin = trimOrigin(value);
    if (!origin) continue;
    origins.add(origin);
    const www = wwwOrigin(origin);
    if (www) origins.add(www);
  }
  for (const extra of (process.env.CORS_ORIGINS ?? "").split(",")) {
    const origin = trimOrigin(extra);
    if (origin) origins.add(origin);
  }
  return origins;
}

export function isLocalHostname(hostname: string | undefined): boolean {
  if (!hostname) return false;
  return LOCAL_HOSTS.has(hostname.toLowerCase());
}

const PRODUCTION_CANONICAL_HOSTS = new Set(["skycoin4444.com", "www.skycoin4444.com"]);

function productionCanonicalConfigured(): boolean {
  for (const value of [
    process.env.CANONICAL_ORIGIN,
    process.env.PUBLIC_URL,
    process.env.VITE_PUBLIC_URL,
  ]) {
    const origin = trimOrigin(value);
    const host = origin ? hostnameOf(origin) : null;
    if (host && PRODUCTION_CANONICAL_HOSTS.has(host)) return true;
  }
  return false;
}

function isProductionSkycoinOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host === "skycoin4444.com" || PRODUCTION_ALIAS_HOSTS.has(host);
  } catch {
    return false;
  }
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  const normalized = trimOrigin(origin);
  if (!normalized) return false;
  if (getAllowedOrigins().has(normalized)) return true;
  if (productionCanonicalConfigured() && isProductionSkycoinOrigin(normalized)) return true;
  try {
    return isLocalHostname(new URL(normalized).hostname);
  } catch {
    return false;
  }
}

export function decodeOAuthState(state: string): string {
  if (!state || state.length > 2048) {
    throw new Error("Invalid OAuth state");
  }
  let decoded: string;
  try {
    decoded = Buffer.from(state, "base64").toString("utf8");
  } catch {
    throw new Error("Invalid OAuth state");
  }
  assertAllowedOAuthRedirectUri(decoded);
  return decoded;
}

export function assertAllowedOAuthRedirectUri(redirectUri: string): void {
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    throw new Error("Invalid OAuth redirect URI");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Invalid OAuth redirect URI");
  }
  if (url.pathname !== "/api/oauth/callback" || url.search || url.hash) {
    throw new Error("Invalid OAuth redirect URI");
  }
  const allowed = getAllowedOrigins();
  if (allowed.size === 0) return;
  if (isAllowedOrigin(url.origin)) return;
  throw new Error("OAuth redirect URI is not an allowed origin");
}

function requestHostname(req: Request): string {
  const forwarded = req.headers["x-forwarded-host"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const hostHeader = (raw || req.headers.host || "").split(",")[0]?.trim().toLowerCase() ?? "";
  return hostHeader.replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
}

export function canonicalHostRedirect(req: Request, res: Response, next: NextFunction) {
  if (req.path === "/api/health" || req.path === "/api/live" || req.path === "/api/ready" || req.path === "/healthz") {
    next();
    return;
  }
  const canonical = getCanonicalOrigin();
  if (!canonical) {
    next();
    return;
  }
  const hostname = requestHostname(req);
  if (!hostname || isLocalHostname(hostname)) {
    next();
    return;
  }
  const canonicalHost = hostnameOf(canonical);
  if (!canonicalHost || hostname === canonicalHost) {
    next();
    return;
  }
  const shouldRedirect =
    hostname === `www.${canonicalHost}` ||
    (canonicalHost === "skycoin4444.com" && PRODUCTION_ALIAS_HOSTS.has(hostname));
  if (!shouldRedirect) {
    next();
    return;
  }
  const target = `${canonical}${req.originalUrl || "/"}`;
  res.redirect(301, target);
}

export function corsAllowlist(req: Request, res: Response, next: NextFunction) {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  }
  if (req.method === "OPTIONS") {
    res.status(origin && isAllowedOrigin(origin) ? 204 : 403).end();
    return;
  }
  next();
}

export function canonicalRequiresSecureCookies(req: Request): boolean {
  const canonical = getCanonicalOrigin();
  if (!canonical?.startsWith("https://")) return false;
  const hostname = requestHostname(req) || req.hostname;
  if (isLocalHostname(hostname)) return false;
  const canonicalHost = hostnameOf(canonical);
  return Boolean(canonicalHost && (hostname === canonicalHost || hostname === `www.${canonicalHost}`));
}
