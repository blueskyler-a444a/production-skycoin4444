/**
 * Instant-search catalog built from the Sprint 78 nav registry plus
 * games, courses, shop categories, bounty categories, and charity causes.
 */
import { IMPACT_GAMES, CHARITY_CAUSES } from "@shared/ecosystem-impact";
import { SUPER_SHOP_CATEGORIES } from "@shared/super-shop-catalog";
import { SKY_SCHOOL_TRACKS } from "@shared/sky-school-catalog";
import { BOUNTY_CATEGORIES } from "@shared/sprint82";
import { NAV_ITEMS, type NavItem } from "@/lib/navRegistry";
import { isUnpublishedPath, unpublishedConcretePaths, unpublishedRouteLabel } from "@shared/unpublished-routes";

export type SearchKind =
  | "route"
  | "game"
  | "course"
  | "shop"
  | "squad"
  | "bounty"
  | "cause";

export type SearchEntry = {
  id: string;
  kind: SearchKind;
  label: string;
  description: string;
  href: string;
  keywords: string[];
  iconName: string;
  badge?: string;
  requiresAdmin?: boolean;
};

const EXTRA_ROUTES: SearchEntry[] = [
  {
    id: "route-blackjack",
    kind: "game",
    label: "Blackjack",
    description: "Blackjack table. Wagering stays fail-closed while financial features are off.",
    href: "/game/blackjack",
    keywords: ["blackjack", "cards", "21", "table"],
    iconName: "Gamepad2",
  },
  {
    id: "route-trade-room",
    kind: "game",
    label: "Day Trade Room",
    description: "Paper trading room with a live board and Sky Trader voice host.",
    href: "/trade-room",
    keywords: ["trade room", "paper trading", "day trade", "sky trader"],
    iconName: "BarChart3",
  },
  {
    id: "route-arcade",
    kind: "game",
    label: "Arcade",
    description: "Arcade previews, tournaments, and casual games.",
    href: "/arcade",
    keywords: ["arcade", "games", "play"],
    iconName: "Gamepad2",
  },
  {
    id: "route-quick-play",
    kind: "game",
    label: "Quick Play",
    description: "Casual skill games with daily seeds, streaks, and guest leaderboards.",
    href: "/play",
    keywords: ["quick play", "2048", "snake", "casual", "skill games"],
    iconName: "Gamepad2",
  },
  {
    id: "route-daily-wheel",
    kind: "game",
    label: "Daily Wheel",
    description: "Daily charity wheel on the gaming hub. Guests can browse; spinning needs sign-in.",
    href: "/gaming",
    keywords: ["daily wheel", "spin", "wheel", "daily charity wheel"],
    iconName: "Gamepad2",
  },
  {
    id: "route-search",
    kind: "route",
    label: "Search",
    description: "Search the ecosystem catalog.",
    href: "/search",
    keywords: ["search", "find", "command palette"],
    iconName: "Sparkles",
  },
  {
    id: "route-doge-coin",
    kind: "route",
    label: "DOGE Desk",
    description: "Live Dogecoin price, charts, and volatility disclaimer.",
    href: "/coins/doge",
    keywords: ["doge", "dogecoin", "meme coin"],
    iconName: "Coins",
  },
  {
    id: "route-trump-coin",
    kind: "route",
    label: "TRUMP Desk",
    description: "Live TRUMP price and charts. Not an endorsement or investment.",
    href: "/coins/trump",
    keywords: ["trump", "meme coin", "solana"],
    iconName: "BarChart3",
  },
  {
    id: "game-crash",
    kind: "game",
    label: "Crash",
    description: "Crash game preview. Token payouts stay disabled.",
    href: "/game/crash",
    keywords: ["crash"],
    iconName: "Gamepad2",
  },
  {
    id: "game-slots",
    kind: "game",
    label: "Slots",
    description: "Slots preview. Token payouts stay disabled.",
    href: "/game/slots",
    keywords: ["slots"],
    iconName: "Gamepad2",
  },
  {
    id: "game-dice",
    kind: "game",
    label: "Dice",
    description: "Dice preview. Token payouts stay disabled.",
    href: "/game/dice",
    keywords: ["dice"],
    iconName: "Gamepad2",
  },
  {
    id: "game-roulette",
    kind: "game",
    label: "Roulette",
    description: "Roulette preview. Token payouts stay disabled.",
    href: "/game/roulette",
    keywords: ["roulette"],
    iconName: "Gamepad2",
  },
  {
    id: "game-plinko",
    kind: "game",
    label: "Plinko",
    description: "Plinko preview. Token payouts stay disabled.",
    href: "/game/plinko",
    keywords: ["plinko"],
    iconName: "Gamepad2",
  },
];

function navToEntry(item: NavItem): SearchEntry {
  return {
    id: `nav-${item.id}`,
    kind: "route",
    label: item.label,
    description: item.description,
    href: item.path,
    keywords: [item.shortLabel, item.path, item.category, ...item.voiceAliases],
    iconName: item.iconName,
    badge: isUnpublishedPath(item.path) ? "Coming soon" : item.badge,
    requiresAdmin: item.requiresAdmin,
  };
}

export function staticSearchCatalog(): SearchEntry[] {
  const routes = NAV_ITEMS.map(navToEntry);
  const navPaths = new Set(NAV_ITEMS.map((item) => item.path));
  const beta = unpublishedConcretePaths()
    .filter((path) => !navPaths.has(path))
    .map((path) => ({
      id: `beta-${path}`,
      kind: "route" as const,
      label: unpublishedRouteLabel(path),
      description: "Beta and coming soon preview. Reachable, and kept out of the top navigation.",
      href: path,
      keywords: [path, unpublishedRouteLabel(path), "beta", "coming soon"],
      iconName: "Sparkles",
      badge: "Coming soon",
    }));
  const games = IMPACT_GAMES.map((game) => ({
    id: `game-${game.id}`,
    kind: "game" as const,
    label: game.title,
    description: game.summary,
    href: game.href,
    keywords: [game.id, game.title, "game", "arcade"],
    iconName: "Gamepad2",
  }));
  const courses = SKY_SCHOOL_TRACKS.map((track) => ({
    id: `course-${track.id}`,
    kind: "course" as const,
    label: track.title,
    description: track.summary,
    href: `/sky-school/track/${track.id}`,
    keywords: [track.id, track.courseId, track.title, "course", "school", "lesson"],
    iconName: "GraduationCap",
  }));
  const shop = SUPER_SHOP_CATEGORIES.filter((category) => category.id !== "all").map((category) => ({
    id: `shop-${category.id}`,
    kind: "shop" as const,
    label: category.label,
    description: `Super Shop category: ${category.label}.`,
    href: `/shop?category=${encodeURIComponent(category.id)}`,
    keywords: [category.id, category.label, "shop", "super shop"],
    iconName: "ShoppingBag",
  }));
  const bountyCategories = BOUNTY_CATEGORIES.map((category) => ({
    id: `bounty-cat-${category.id}`,
    kind: "bounty" as const,
    label: `${category.label} bounties`,
    description: `Micro-bounty category: ${category.label}.`,
    href: "/bounties",
    keywords: [category.id, category.label, "bounty", "gig"],
    iconName: "Target",
  }));
  const causes = CHARITY_CAUSES.map((cause) => ({
    id: `cause-${cause.id}`,
    kind: "cause" as const,
    label: cause.name,
    description: cause.summary,
    href: "/charity",
    keywords: [cause.id, cause.name, "charity", "cause"],
    iconName: "HandHeart",
    badge: "CHARITY",
  }));

  const seen = new Set<string>();
  const merged: SearchEntry[] = [];
  for (const entry of [...EXTRA_ROUTES, ...routes, ...beta, ...games, ...courses, ...shop, ...bountyCategories, ...causes]) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    merged.push(entry);
  }
  return merged;
}

export function liveSearchEntries(input: {
  squads?: Array<{ squadId: number; name: string; tag: string; motto?: string }>;
  bounties?: Array<{ id: number; title: string; description?: string; category?: string }>;
}): SearchEntry[] {
  const squads = (input.squads ?? []).map((squad) => ({
    id: `squad-${squad.squadId}`,
    kind: "squad" as const,
    label: squad.name,
    description: squad.motto || `Squad ${squad.tag}`,
    href: "/squads",
    keywords: [squad.name, squad.tag, "squad", "crew"],
    iconName: "Users",
  }));
  const bounties = (input.bounties ?? []).map((bounty) => ({
    id: `bounty-${bounty.id}`,
    kind: "bounty" as const,
    label: bounty.title,
    description: bounty.description || bounty.category || "Open micro-bounty",
    href: "/bounties",
    keywords: [bounty.title, bounty.category ?? "", "bounty"],
    iconName: "Target",
  }));
  return [...squads, ...bounties];
}

function haystack(entry: SearchEntry): string {
  return [entry.label, entry.description, entry.href, entry.kind, entry.badge ?? "", ...entry.keywords]
    .join(" ")
    .toLowerCase();
}

export function filterSearchCatalog(
  query: string,
  entries: SearchEntry[],
  isAdmin = false,
): SearchEntry[] {
  const visible = entries.filter((entry) => !entry.requiresAdmin || isAdmin);
  const needle = query.trim().toLowerCase();
  if (!needle) {
    const featured = [
      "route-blackjack",
      "route-arcade",
      "route-daily-wheel",
      "nav-hangouts",
      "nav-reels",
      "nav-shop",
      "nav-school",
      "nav-hope-ai",
      "nav-charity",
      "nav-litty",
    ];
    const ranked = featured
      .map((id) => visible.find((entry) => entry.id === id))
      .filter((entry): entry is SearchEntry => Boolean(entry));
    const rest = visible.filter((entry) => !featured.includes(entry.id));
    return [...ranked, ...rest].slice(0, 16);
  }
  return visible
    .filter((entry) => haystack(entry).includes(needle))
    .slice(0, 24);
}
