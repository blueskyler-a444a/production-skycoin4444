/**
 * Per-route document titles and social descriptions.
 * Used by the HTML shell (crawlers) and the client router (in-app navigation).
 */

export const SITE_NAME = "SKYCOIN4444";
export const DEFAULT_TITLE = "SKYCOIN4444 — Learn, Create, Connect & Play";
export const DEFAULT_DESCRIPTION =
  "An independent digital community for learning, games, language exchange, creators, stored video rooms, and HOPE AI.";
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export type RouteMeta = {
  title: string;
  description: string;
  robots?: string;
};

const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  "/social": {
    title: "Social Feed · SKYCOIN4444",
    description: "Community posts, follows, and updates from the SKYCOIN4444 social feed.",
  },
  "/reels": {
    title: "SkyReels · SKYCOIN4444",
    description: "Short-form creator video from across the SKYCOIN4444 ecosystem.",
  },
  "/live": {
    title: "Live & Streams · SKYCOIN4444",
    description: "Live rooms, stored streams, and watch-along sessions.",
  },
  "/hangouts": {
    title: "Hangout Rooms · SKYCOIN4444",
    description: "Drop-in voice and video rooms for friends, study groups, and community hangouts.",
  },
  "/boards": {
    title: "Boards · SKYCOIN4444",
    description: "Lawful topic imageboards for tech, charity, and culture.",
  },
  "/boards/litty": {
    title: "Litty Lounge (21+) · SKYCOIN4444",
    description: "Age-gated 21+ Litty Lounge board. Guests can browse; posting requires sign-in.",
  },
  "/dating": {
    title: "Dating & Spoil · SKYCOIN4444",
    description: "18+ dating lounge with guest browsing and charity date raffle previews.",
  },
  "/messages": {
    title: "Messages & Calls · SKYCOIN4444",
    description: "Private messages, PGP chat, and in-app calls.",
  },
  "/languages": {
    title: "Language Exchange · SKYCOIN4444",
    description: "Practice rooms, partners, and guided language sessions.",
  },
  "/gaming": {
    title: "Charity Gaming · SKYCOIN4444",
    description: "Playable arcade, daily charity wheel, and guest sandbox spins that route attention to charity.",
  },
  "/arcade": {
    title: "Arcade · SKYCOIN4444",
    description: "Arcade previews, tournaments, and casual games. Token payouts stay disabled.",
  },
  "/play": {
    title: "Quick Play · SKYCOIN4444",
    description: "Guest-friendly casual skill games with daily seeds, streaks, and leaderboards. Not wagering.",
  },
  "/game/blackjack": {
    title: "Blackjack · SKYCOIN4444",
    description: "Blackjack table preview. Wagering stays fail-closed while financial features are off.",
  },
  "/charity": {
    title: "Charity & Mistake Jar · SKYCOIN4444",
    description: "Campaigns, impact stats, community causes, and the Mistake Jar.",
  },
  "/leaderboards": {
    title: "Leaderboards · SKYCOIN4444",
    description: "Weekly leagues, XP ranks, and community boss goals.",
  },
  "/squads": {
    title: "Squads & Turf Wars · SKYCOIN4444",
    description: "Five-person charity crews and weekly turf war scores.",
  },
  "/bounties": {
    title: "Micro-Bounty Board · SKYCOIN4444",
    description: "Peer-to-peer sandbox SKY444T gigs with escrowed release.",
  },
  "/shop": {
    title: "Super Shop · SKYCOIN4444",
    description: "Cyber-noir catalog for merch, drops, privacy gear, and charity bundles.",
  },
  "/shop/checkout": {
    title: "Checkout · Super Shop · SKYCOIN4444",
    description: "One-page Super Shop checkout with shipping, tax estimate, and Stripe TEST mode.",
  },
  "/orders": {
    title: "Orders · Super Shop · SKYCOIN4444",
    description: "Super Shop order history and fulfillment status.",
  },
  "/ai": {
    title: "HOPE AI · SKYCOIN4444",
    description: "HOPE AI tutor, wingman, shopper, and code coach. Sensitive actions stay gated.",
  },
  "/hope-ai": {
    title: "HOPE AI · SKYCOIN4444",
    description: "HOPE AI tutor, wingman, shopper, and code coach. Sensitive actions stay gated.",
  },
  "/school": {
    title: "Sky School · SKYCOIN4444",
    description: "Tracks, lessons, and quizzes. Guests can browse every lesson.",
  },
  "/sky-school": {
    title: "Sky School · SKYCOIN4444",
    description: "Tracks, lessons, and quizzes. Guests can browse every lesson.",
  },
  "/search": {
    title: "Search · SKYCOIN4444",
    description: "Search routes, games, courses, shop categories, squads, bounties, and charity causes.",
  },
  "/about": {
    title: "About · SKYCOIN4444",
    description: "About SKYCOIN4444 and Innovative Information Technology Resolutions LLC.",
  },
  "/login": {
    title: "PGP Sign In · SKYCOIN4444",
    description: "Sign in with a PGP signed challenge. Private keys stay on your device.",
  },
  "/signup": {
    title: "Create Account · SKYCOIN4444",
    description: "Create a PGP identity. New registration stays fail-closed until independently reviewed.",
  },
  "/explore": {
    title: "Explore · SKYCOIN4444",
    description: "Browse every SKYCOIN4444 area from one explore hub.",
  },
  "/quests": {
    title: "Quests & Good Karma · SKYCOIN4444",
    description: "Daily quests, streaks, and good-karma challenges.",
  },
  "/studio": {
    title: "Creator Studio · SKYCOIN4444",
    description: "Creator earnings, charity impact, tip goals, and VIP club tools.",
  },
  "/impact-map": {
    title: "Proof of Charity Map · SKYCOIN4444",
    description: "Public charity receipt explorer for sandbox impact records.",
  },
  "/impact": {
    title: "Community Impact · SKYCOIN4444",
    description: "Public Impact Points ledger, monthly community goals, and company-entered charity receipts.",
  },
  "/stars": {
    title: "Family Constellation · SKYCOIN4444",
    description: "A private family keepsake sky.",
    robots: "noindex, nofollow",
  },
};

function normalizePath(pathname: string): string {
  const raw = pathname.split("?")[0]?.split("#")[0] || "/";
  if (raw.length > 1 && raw.endsWith("/")) return raw.slice(0, -1);
  return raw || "/";
}

export function routeMetaForPath(pathname: string): RouteMeta {
  const path = normalizePath(pathname);
  if (ROUTE_META[path]) return ROUTE_META[path];
  if (path.startsWith("/hangouts/")) return ROUTE_META["/hangouts"];
  if (path.startsWith("/boards/litty")) return ROUTE_META["/boards/litty"];
  if (path.startsWith("/boards/")) return ROUTE_META["/boards"];
  if (path.startsWith("/sky-school/")) return ROUTE_META["/sky-school"];
  if (path.startsWith("/play/")) {
    const game = path.slice("/play/".length).replace(/-/g, " ");
    return {
      title: `${game.replace(/\b\w/g, (c) => c.toUpperCase())} · Quick Play · SKYCOIN4444`,
      description: "Casual skill game with daily seeds, personal bests, and guest leaderboards.",
    };
  }
  if (path.startsWith("/game/")) {
    const game = path.slice("/game/".length).replace(/-/g, " ");
    return {
      title: `${game.replace(/\b\w/g, (c) => c.toUpperCase())} · SKYCOIN4444`,
      description: "Arcade game preview. Token payouts and wagering stay disabled.",
    };
  }
  if (path.startsWith("/games/")) {
    const game = path.slice("/games/".length).replace(/-/g, " ");
    return {
      title: `${game.replace(/\b\w/g, (c) => c.toUpperCase())} · SKYCOIN4444`,
      description: "Charity impact game. Scores stay on the sandbox ledger.",
    };
  }
  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
}

export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function upsertMeta(html: string, attr: "name" | "property", key: string, content: string): string {
  const escaped = escapeHtmlAttribute(content);
  const pattern = new RegExp(`<meta\\s+${attr}=["']${key}["'][^>]*>`, "i");
  const tag = `<meta ${attr}="${key}" content="${escaped}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  if (html.includes("</head>")) return html.replace("</head>", `    ${tag}\n  </head>`);
  return `${tag}\n${html}`;
}

function upsertTitle(html: string, title: string): string {
  const escaped = escapeHtmlAttribute(title);
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escaped}</title>`);
  }
  if (html.includes("</head>")) return html.replace("</head>", `    <title>${escaped}</title>\n  </head>`);
  return html;
}

function upsertLink(html: string, rel: string, href: string): string {
  const escaped = escapeHtmlAttribute(href);
  const pattern = new RegExp(`<link\\s+rel=["']${rel}["'][^>]*>`, "i");
  const tag = `<link rel="${rel}" href="${escaped}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  if (html.includes("</head>")) return html.replace("</head>", `    ${tag}\n  </head>`);
  return html;
}

export function injectRouteMeta(html: string, pathname: string, origin: string): string {
  const meta = routeMetaForPath(pathname);
  const safeOrigin = origin.replace(/\/$/, "") || "https://skycoin4444.com";
  const path = normalizePath(pathname);
  const url = `${safeOrigin}${path === "/" ? "/" : path}`;
  const image = `${safeOrigin}${OG_IMAGE_PATH}`;

  let next = upsertTitle(html, meta.title);
  next = upsertMeta(next, "name", "description", meta.description);
  next = upsertMeta(next, "property", "og:type", "website");
  next = upsertMeta(next, "property", "og:site_name", SITE_NAME);
  next = upsertMeta(next, "property", "og:title", meta.title);
  next = upsertMeta(next, "property", "og:description", meta.description);
  next = upsertMeta(next, "property", "og:url", url);
  next = upsertMeta(next, "property", "og:image", image);
  next = upsertMeta(next, "property", "og:image:width", String(OG_IMAGE_WIDTH));
  next = upsertMeta(next, "property", "og:image:height", String(OG_IMAGE_HEIGHT));
  next = upsertMeta(next, "property", "og:image:alt", "SKYCOIN4444 — Learn, Create, Connect and Play");
  next = upsertMeta(next, "name", "twitter:card", "summary_large_image");
  next = upsertMeta(next, "name", "twitter:title", meta.title);
  next = upsertMeta(next, "name", "twitter:description", meta.description);
  next = upsertMeta(next, "name", "twitter:image", image);
  next = upsertLink(next, "canonical", url);
  next = upsertLink(next, "apple-touch-icon", "/apple-touch-icon.png");
  if (meta.robots) next = upsertMeta(next, "name", "robots", meta.robots);
  return next;
}

export function publicOriginFromEnv(env: NodeJS.ProcessEnv = process.env): string | null {
  const candidate = env.PUBLIC_URL || env.CANONICAL_ORIGIN || env.VITE_PUBLIC_URL || "";
  if (/^https?:\/\/[^\s]+$/i.test(candidate)) return candidate.replace(/\/$/, "");
  return null;
}

export function requestPathname(req: { originalUrl?: string; url?: string; path?: string }): string {
  const raw = req.originalUrl || req.url || req.path || "/";
  const path = raw.split("?")[0] || "/";
  return path.startsWith("/") ? path : `/${path}`;
}

export function requestPublicOrigin(
  req: { protocol?: string; get?: (name: string) => string | undefined },
  env: NodeJS.ProcessEnv = process.env,
): string {
  const fromEnv = publicOriginFromEnv(env);
  if (fromEnv) return fromEnv;
  const host = req.get?.("host") || "skycoin4444.com";
  const protocol = req.protocol === "http" ? "http" : "https";
  return `${protocol}://${host}`;
}
