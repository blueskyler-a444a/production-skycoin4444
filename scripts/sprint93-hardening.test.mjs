import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Sprint 93 wires sitemap, robots, JSON-LD, cache headers, and bundle budget", () => {
  const html = read("client/index.html");
  const robots = read("client/public/robots.txt");
  const seo = read("shared/seo.ts");
  const meta = read("shared/route-meta.ts");
  const staticServe = read("server/_core/static.ts");
  const vite = read("vite.config.ts");
  const ci = read(".github/workflows/ci.yml");
  const about = read("client/src/pages/About.tsx");

  assert.match(robots, /Sitemap: https:\/\/skycoin4444\.com\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/admin/);
  assert.match(seo, /PUBLIC_SITEMAP_PATHS/);
  assert.match(seo, /VideoGame/);
  assert.match(seo, /Organization/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /family=Inter:wght@400;500;600;700;800/);
  assert.doesNotMatch(html, /rel="icon"[^>]*icon-512\.png/);
  assert.match(meta, /jsonLdScriptTag/);
  assert.match(meta, /https:\/\/skycoin4444\.com/);
  assert.match(staticServe, /sitemap\.xml/);
  assert.match(staticServe, /max-age=31536000, immutable/);
  assert.match(vite, /chunkSizeWarningLimit: 900/);
  assert.match(vite, /isProdBuild \? \[\]/);
  assert.doesNotMatch(vite, /manualChunks/);
  assert.match(ci, /pnpm bundle:budget/);
  assert.equal(existsSync(new URL("../client/public/robots.txt", import.meta.url)), true);
  assert.match(read(".env.example"), /ENABLE_FINANCIAL_FEATURES=false/);
  assert.match(read("server/_core/oauth.ts"), /status\(410\)/);
  assert.match(about, /Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC\./);
  assert.doesNotMatch(about, /sitemap\.xml/);
});

test("Sprint 93 keeps health unchanged and ready available", () => {
  const index = read("server/_core/index.ts");
  assert.match(index, /app\.get\("\/api\/ready"/);
  assert.match(index, /app\.get\("\/api\/health"/);
  assert.match(index, /pgpRegistrationEnabled: process\.env\.ENABLE_PGP_REGISTRATION === "true"/);
  assert.match(index, /csrfOriginGuard/);
  assert.match(read("server/_core/security-headers.ts"), /Permissions-Policy/);
  assert.match(read("server/_core/security-headers.ts"), /frameguard: \{ action: "deny" \}/);
  assert.match(read("server/_core/trpc.ts"), /Admin access is PGP-only/);
  assert.match(read("server/_core/canonical-origin.ts"), /skycoin4444\.net/);
  assert.match(read("server/_core/canonical-origin.ts"), /skycoin4444\.info/);
  assert.match(read("server/_core/canonical-origin.ts"), /skycoin4444\.store/);
});
