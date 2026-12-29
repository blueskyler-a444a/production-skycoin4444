/**
 * Public SEO helpers: sitemap paths, robots.txt, and JSON-LD.
 * Canonical host is always https://skycoin4444.com unless a staging origin is configured.
 */

import { isUnpublishedPath } from "./unpublished-routes";

const SITE_NAME = "SKYCOIN4444";
const FOUNDER_TAGLINE =
  "Building interconnected digital ecosystems. Exploring the intersection of AI, blockchain, technology, education, and entrepreneurship.";
const OG_IMAGE_PATH = "/og-image.png";
const DEFAULT_DESCRIPTION =
  "An independent digital community for learning, games, language exchange, creators, stored video rooms, and HOPE AI.";

export const CANONICAL_SITE_ORIGIN = "https://skycoin4444.com";

export const PUBLIC_SITEMAP_PATHS = [
  "/",
  "/social",
  "/reels",
  "/live",
  "/hangouts",
  "/boards",
  "/languages",
  "/gaming",
  "/arcade",
  "/game/blackjack",
  "/game/dice",
  "/game/crash",
  "/game/slots",
  "/game/roulette",
  "/game/plinko",
  "/game/coinflip",
  "/fair",
  "/charity",
  "/impact",
  "/leaderboards",
  "/squads",
  "/bounties",
  "/shop",
  "/ai",
  "/sky-school",
  "/search",
  "/about",
  "/login",
  "/explore",
  "/quests",
  "/studio",
  "/impact-map",
  "/status",
] as const;

const GAME_PATHS = new Set([
  "/arcade",
  "/gaming",
  "/game/blackjack",
  "/game/dice",
  "/game/crash",
  "/game/slots",
  "/game/roulette",
  "/game/plinko",
  "/game/coinflip",
]);

export function robotsTxt(origin = CANONICAL_SITE_ORIGIN): string {
  const safeOrigin = origin.replace(/\/$/, "") || CANONICAL_SITE_ORIGIN;
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /api/",
    "Disallow: /settings",
    "Disallow: /messages",
    "Disallow: /wallet",
    `Sitemap: ${safeOrigin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function sitemapXml(origin = CANONICAL_SITE_ORIGIN, lastmod = new Date().toISOString().slice(0, 10)): string {
  const safeOrigin = origin.replace(/\/$/, "") || CANONICAL_SITE_ORIGIN;
  const urls = PUBLIC_SITEMAP_PATHS.filter((path) => !isUnpublishedPath(path)).map((path) => {
    const loc = `${safeOrigin}${path === "/" ? "/" : path}`;
    const priority = path === "/" ? "1.0" : path.startsWith("/game/") || path === "/arcade" || path === "/shop" ? "0.8" : "0.6";
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export function jsonLdForPath(
  pathname: string,
  origin = CANONICAL_SITE_ORIGIN,
  meta: { title?: string; description?: string } = {},
): Record<string, unknown> {
  const safeOrigin = origin.replace(/\/$/, "") || CANONICAL_SITE_ORIGIN;
  const path = pathname.split("?")[0] || "/";
  const title = meta.title || SITE_NAME;
  const description = meta.description || DEFAULT_DESCRIPTION;
  const url = `${safeOrigin}${path === "/" ? "/" : path}`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": `${safeOrigin}/#organization`,
      name: SITE_NAME,
      url: `${safeOrigin}/`,
      logo: `${safeOrigin}/icons/icon-512.png`,
      image: `${safeOrigin}${OG_IMAGE_PATH}`,
      slogan: FOUNDER_TAGLINE,
      founder: { "@id": `${safeOrigin}/#founder` },
    },
    {
      "@type": "Person",
      "@id": `${safeOrigin}/#founder`,
      name: "Skyler Blue Spillers",
      jobTitle: "Founder & Ecosystem Architect of SKYCOIN4444",
      description: FOUNDER_TAGLINE,
      url: `${safeOrigin}/investors`,
      image: `${safeOrigin}/media/founder-1-glasses.jpg`,
    },
    {
      "@type": "WebSite",
      "@id": `${safeOrigin}/#website`,
      name: SITE_NAME,
      url: `${safeOrigin}/`,
      description,
      publisher: { "@id": `${safeOrigin}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${safeOrigin}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  if (GAME_PATHS.has(path) || path.startsWith("/game/")) {
    graph.push({
      "@type": "VideoGame",
      name: title.replace(` · ${SITE_NAME}`, ""),
      url,
      description,
      applicationCategory: "Game",
      operatingSystem: "Web",
      publisher: { "@id": `${safeOrigin}/#organization` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/OnlineOnly",
      },
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function jsonLdScriptTag(
  pathname: string,
  origin = CANONICAL_SITE_ORIGIN,
  meta: { title?: string; description?: string } = {},
): string {
  const json = JSON.stringify(jsonLdForPath(pathname, origin, meta)).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
