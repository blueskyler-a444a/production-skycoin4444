/**
 * Eight public hubs. Every existing product page maps into one of these
 * so visitors can reach it from the hub in two taps.
 */

export const HUB_IDS = [
  "home",
  "hope-ai",
  "market",
  "crypto",
  "learn",
  "community",
  "games",
  "wallet",
] as const;

export type HubId = (typeof HUB_IDS)[number];

export type HubLink = {
  href: string;
  label: string;
  description: string;
};

export type EcosystemHub = {
  id: HubId;
  label: string;
  shortLabel: string;
  path: string;
  iconName: string;
  description: string;
  voiceAliases: string[];
  links: HubLink[];
};

export const ECOSYSTEM_HUBS: EcosystemHub[] = [
  {
    id: "home",
    label: "Home",
    shortLabel: "Home",
    path: "/",
    iconName: "Home",
    description: "What Skycoin4444 is, what you can do, and why to join.",
    voiceAliases: ["home", "go home", "go to home", "open home"],
    links: [
      { href: "/", label: "Home", description: "Ecosystem overview" },
      { href: "/about", label: "About the founder", description: "Founder story" },
      { href: "/explore", label: "Explore", description: "All areas" },
      { href: "/signup", label: "Sign up", description: "Create an account" },
      { href: "/login", label: "Sign in", description: "Email or PGP" },
      { href: "/privacy", label: "Privacy", description: "Privacy policy" },
      { href: "/terms", label: "Terms", description: "Terms of use" },
      { href: "/status", label: "Production Scorecard", description: "Readiness scores" },
      { href: "/dashboard", label: "Dashboard", description: "Account overview" },
      { href: "/settings", label: "Settings", description: "Account settings" },
      { href: "/2fa", label: "Two-factor", description: "Email TOTP setup" },
    ],
  },
  {
    id: "hope-ai",
    label: "HOPE AI",
    shortLabel: "HOPE",
    path: "/ai",
    iconName: "Bot",
    description: "Personal assistant, search, learning help, and recommendations.",
    voiceAliases: ["hope ai", "hope", "go to hope ai", "open hope", "open hope ai", "go to ai"],
    links: [
      { href: "/ai", label: "HOPE AI", description: "Assistant" },
      { href: "/hope-ai", label: "HOPE AI chat", description: "Same assistant" },
      { href: "/ai-tools", label: "AI tools", description: "Tool hub" },
      { href: "/chat", label: "Chat", description: "Command chat" },
      { href: "/search", label: "Search", description: "Ecosystem search" },
    ],
  },
  {
    id: "market",
    label: "Market",
    shortLabel: "Market",
    path: "/market",
    iconName: "ShoppingBag",
    description: "Super Shop, SkyMarket, and Skycoin Originals.",
    voiceAliases: ["market", "shop", "super shop", "marketplace", "skymarket", "go to shop", "open shop", "go to market"],
    links: [
      { href: "/market", label: "Market hub", description: "Shop overview" },
      { href: "/shop", label: "Super Shop", description: "SkyMarket catalog" },
      { href: "/marketplace", label: "Marketplace", description: "Same catalog" },
      { href: "/originals", label: "Skycoin Originals", description: "Originals listings" },
      { href: "/shop/cart", label: "Cart", description: "Shopping cart" },
      { href: "/orders", label: "Orders", description: "Order history" },
      { href: "/token-store", label: "Token Store", description: "SKY444T packs" },
    ],
  },
  {
    id: "crypto",
    label: "Crypto",
    shortLabel: "Crypto",
    path: "/crypto",
    iconName: "Coins",
    description: "Tickers, TRUMP/DOGE information, and the trade room. Not an exchange.",
    voiceAliases: ["crypto", "crypto hub", "tickers", "trump", "doge", "trade room", "go to crypto"],
    links: [
      { href: "/crypto", label: "Crypto hub", description: "Market information" },
      { href: "/coins/trump", label: "TRUMP hub", description: "TRUMP market information" },
      { href: "/coins/doge", label: "DOGE hub", description: "DOGE market information" },
      { href: "/trading", label: "Tickers", description: "Market watch preview" },
      { href: "/day-trade", label: "Trade room", description: "Paper lab" },
      { href: "/token-metrics", label: "Token metrics", description: "Token information" },
    ],
  },
  {
    id: "learn",
    label: "Learn",
    shortLabel: "Learn",
    path: "/learn",
    iconName: "GraduationCap",
    description: "Sky School courses, tutorials, and progress.",
    voiceAliases: ["learn", "school", "sky school", "go to school", "open school", "go to sky school", "go to learn"],
    links: [
      { href: "/learn", label: "Learn hub", description: "Sky School overview" },
      { href: "/sky-school", label: "Sky School", description: "Courses" },
      { href: "/school", label: "School", description: "Sky School redirect" },
      { href: "/academy", label: "Academy", description: "Academy tracks" },
      { href: "/languages", label: "Language Exchange", description: "Practice rooms" },
    ],
  },
  {
    id: "community",
    label: "Community",
    shortLabel: "Community",
    path: "/community",
    iconName: "Globe",
    description: "SkyPulse feed, messaging, voting, and charity.",
    voiceAliases: ["community", "social", "social feed", "feed", "messages", "charity", "go to social", "go to community"],
    links: [
      { href: "/community", label: "Community hub", description: "Community overview" },
      { href: "/social", label: "SkyPulse feed", description: "Community posts" },
      { href: "/messages", label: "Messaging", description: "Private messages" },
      { href: "/vote", label: "Voting", description: "Community voting" },
      { href: "/charity", label: "Charity", description: "Campaigns and impact" },
      { href: "/boards", label: "Boards", description: "Topic boards" },
      { href: "/languages", label: "Language exchange", description: "Practice with others" },
    ],
  },
  {
    id: "games",
    label: "Games",
    shortLabel: "Games",
    path: "/games",
    iconName: "Gamepad2",
    description: "Casino lobby and casual games.",
    voiceAliases: ["games", "gaming", "casino", "arcade", "go to games", "go to gaming", "open casino"],
    links: [
      { href: "/games", label: "Games hub", description: "Play overview" },
      { href: "/casino", label: "Casino lobby", description: "Table games" },
      { href: "/arcade", label: "Arcade", description: "Guest arcade" },
      { href: "/gaming", label: "Charity gaming", description: "Play-to-impact" },
      { href: "/game/blackjack", label: "Blackjack", description: "Featured table" },
      { href: "/leaderboards", label: "Leaderboards", description: "Scores" },
    ],
  },
  {
    id: "wallet",
    label: "Wallet",
    shortLabel: "Wallet",
    path: "/wallet",
    iconName: "Wallet",
    description: "SKY444T and wallet pages.",
    voiceAliases: ["wallet", "sky444t", "go to wallet", "open wallet"],
    links: [
      { href: "/wallet", label: "Wallet", description: "Wallet preview" },
      { href: "/token", label: "SKY444T", description: "Token dashboard" },
      { href: "/token-store", label: "Token Store", description: "Utility packs" },
      { href: "/profile-wallet", label: "Profile wallet", description: "Account wallet" },
    ],
  },
];

const HUB_BY_ID = new Map(ECOSYSTEM_HUBS.map((hub) => [hub.id, hub]));

export function getHub(id: HubId): EcosystemHub {
  return HUB_BY_ID.get(id)!;
}

export function hubForPath(path: string): EcosystemHub {
  const clean = path.split("?")[0] || "/";
  if (clean === "/") return getHub("home");
  for (const hub of ECOSYSTEM_HUBS) {
    if (hub.path !== "/" && (clean === hub.path || clean.startsWith(`${hub.path}/`))) return hub;
    if (hub.links.some((link) => clean === link.href || clean.startsWith(`${link.href}/`))) return hub;
  }
  if (clean.startsWith("/ai") || clean.startsWith("/hope") || clean.startsWith("/chat")) return getHub("hope-ai");
  if (clean.startsWith("/shop") || clean.startsWith("/market") || clean.startsWith("/order")) return getHub("market");
  if (
    clean.startsWith("/crypto") ||
    clean.startsWith("/trad") ||
    clean.startsWith("/trump") ||
    clean.startsWith("/day-trade") ||
    clean.startsWith("/mining") ||
    clean.startsWith("/swap") ||
    clean.startsWith("/staking") ||
    (clean.startsWith("/token") && !clean.startsWith("/token-store"))
  ) {
    return getHub("crypto");
  }
  if (clean.startsWith("/school") || clean.startsWith("/sky-school") || clean.startsWith("/academy") || clean.startsWith("/learn")) return getHub("learn");
  if (clean.startsWith("/game") || clean.startsWith("/casino") || clean.startsWith("/arcade") || clean.startsWith("/gaming")) return getHub("games");
  if (clean.startsWith("/wallet") || clean.startsWith("/profile-wallet")) return getHub("wallet");
  if (clean.startsWith("/social") || clean.startsWith("/community") || clean.startsWith("/message") || clean.startsWith("/charity") || clean.startsWith("/board")) {
    return getHub("community");
  }
  return getHub("home");
}

/** Prefix map used by the route crawl. Param routes are skipped. */
export function assignRouteToHub(route: string): HubId {
  return hubForPath(route.replace(/:.*$/, "x")).id;
}
