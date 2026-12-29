import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import helmet from "helmet";
import { productionCspConnectSrc } from "./runtime-config";

/**
 * Production CSP for the Vite-built SPA.
 * - Scripts stay same-origin, plus SHA-256 hashes for inline scripts emitted at build time.
 * - Styles allow 'unsafe-inline' because React and the UI kit set style attributes.
 * - Google Fonts are the only third-party stylesheet/font origins.
 * - upgrade-insecure-requests is omitted so local HTTP production smoke still works.
 * - Development keeps CSP off because Vite injects inline module scripts and HMR.
 */
function productionInlineScriptHashes(): string[] {
  const candidates = [
    path.resolve(import.meta.dirname, "public", "index.html"),
    path.resolve(import.meta.dirname, "..", "..", "dist", "public", "index.html"),
  ];
  const htmlPath = candidates.find(candidate => fs.existsSync(candidate));
  if (!htmlPath) return [];
  const html = fs.readFileSync(htmlPath, "utf8");
  const hashes: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\ssrc\s*=/.test(match[1] ?? "")) continue;
    const body = match[2] ?? "";
    if (!body.trim()) continue;
    const digest = createHash("sha256").update(body, "utf8").digest("base64");
    hashes.push(`'sha256-${digest}'`);
  }
  return hashes;
}

export function securityHeaders() {
  const isProd = process.env.NODE_ENV === "production";
  return helmet({
    contentSecurityPolicy: isProd
      ? {
          useDefaults: true,
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'wasm-unsafe-eval'", ...productionInlineScriptHashes()],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
            imgSrc: ["'self'", "data:", "blob:", "https:"],
            connectSrc: productionCspConnectSrc(),
            mediaSrc: ["'self'", "blob:", "data:", "https:"],
            workerSrc: ["'self'", "blob:"],
            childSrc: ["'self'", "blob:"],
            frameSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
            frameAncestors: ["'none'"],
            upgradeInsecureRequests: null,
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    frameguard: { action: "deny" },
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  });
}

export function permissionsPolicyHeader() {
  return (_req: unknown, res: { setHeader: (name: string, value: string) => void }, next: () => void) => {
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    next();
  };
}
