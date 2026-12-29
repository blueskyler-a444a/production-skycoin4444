/**
 * Single source of truth for SKYCOIN4444 ecosystem navigation.
 * Header, mobile bar, Explore drawer, and voice aliases all read from here.
 */

export const NAV_CATEGORIES = [
  "Social & Fun",
  "Play & Give",
  "Shop & Economy",
  "Learn & Account",
] as const;

export type NavCategory = (typeof NAV_CATEGORIES)[number];

export type NavBadge = "18+" | "21+" | "LIVE" | "NEW" | "CHARITY";

export type NavItem = {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  category: NavCategory;
  description: string;
  badge?: NavBadge;
  iconName: string;
  voiceAliases: string[];
  showInPrimaryNav: boolean;
  showInMobileBar: boolean;
  requiresAdmin?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  {
    id: "home",
    label: "Home",
    shortLabel: "Home",
    path: "/",
    category: "Social & Fun",
    description: "Ecosystem home, first-user journey, and live pillars.",
    iconName: "Home",
    voiceAliases: ["home", "go home", "go to home", "open home"],
    showInPrimaryNav: true,
    showInMobileBar: true,
  },
  {
    id: "social",
    label: "Social Feed",
    shortLabel: "Social",
    path: "/social",
    category: "Social & Fun",
    description: "Personalized posts, follows, and community updates.",
    iconName: "Globe",
    voiceAliases: ["social", "social feed", "feed", "go to social", "open social", "go to feed"],
    showInPrimaryNav: true,
    showInMobileBar: true,
  },
  {
    id: "reels",
    label: "SkyReels",
    shortLabel: "Reels",
    path: "/reels",
    category: "Social & Fun",
    description: "Short-form video from creators across the ecosystem.",
    badge: "NEW",
    iconName: "Clapperboard",
    voiceAliases: ["reels", "skyreels", "sky reels", "go to reels", "open reels"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "live",
    label: "Live & Streams",
    shortLabel: "Live",
    path: "/live",
    category: "Social & Fun",
    description: "Live rooms, streams, and watch-along sessions.",
    badge: "LIVE",
    iconName: "Radio",
    voiceAliases: ["live", "streams", "live streams", "go to live", "open live"],
    showInPrimaryNav: true,
    showInMobileBar: false,
  },
  {
    id: "hangouts",
    label: "Hangout Rooms",
    shortLabel: "Hangouts",
    path: "/hangouts",
    category: "Social & Fun",
    description: "Drop-in voice and video rooms for friends and study groups.",
    badge: "NEW",
    iconName: "Users",
    voiceAliases: ["hangouts", "hangout", "hangout rooms", "go to hangouts", "open hangouts"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "boards",
    label: "Boards",
    shortLabel: "Boards",
    path: "/boards",
    category: "Social & Fun",
    description: "Lawful topic imageboards for tech, charity, and culture.",
    iconName: "Hash",
    voiceAliases: ["boards", "imageboards", "go to boards", "open boards"],
    showInPrimaryNav: true,
    showInMobileBar: true,
  },
  {
    id: "litty",
    label: "Litty Lounge",
    shortLabel: "Litty",
    path: "/boards/litty",
    category: "Social & Fun",
    description: "21+ smokers lounge board. Age-gated community threads.",
    badge: "21+",
    iconName: "Flame",
    voiceAliases: ["litty", "litty lounge", "smokers lounge", "smoker lounge", "go to litty", "open litty", "boards litty"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "dating",
    label: "Dating & Spoil",
    shortLabel: "Dating",
    path: "/dating",
    category: "Social & Fun",
    description: "18+ Super-Gift, Tip 500, and Charity Date Raffle.",
    badge: "18+",
    iconName: "Heart",
    voiceAliases: [
      "dating",
      "spoil",
      "dating and spoil",
      "go to dating",
      "open dating",
      "try spoil",
      "buy date",
      "date raffle",
      "charity date",
    ],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "messages",
    label: "Messages & Calls",
    shortLabel: "Messages",
    path: "/messages",
    category: "Social & Fun",
    description: "Private messages, PGP chat, and in-app calls.",
    iconName: "MessageSquare",
    voiceAliases: ["messages", "calls", "messages and calls", "go to messages", "open messages"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "languages",
    label: "Language Exchange",
    shortLabel: "Languages",
    path: "/languages",
    category: "Social & Fun",
    description: "Practice rooms, partners, and language sessions.",
    iconName: "Languages",
    voiceAliases: ["languages", "language exchange", "language", "go to languages", "open languages", "go to language exchange"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "gaming",
    label: "Charity Gaming",
    shortLabel: "Gaming",
    path: "/gaming",
    category: "Play & Give",
    description: "Play-to-impact arcade games that route attention to charity.",
    badge: "CHARITY",
    iconName: "Gamepad2",
    voiceAliases: ["gaming", "charity gaming", "gamble for charity", "go to gaming", "open gaming"],
    showInPrimaryNav: true,
    showInMobileBar: true,
  },
  {
    id: "arcade",
    label: "Guest Arcade",
    shortLabel: "Arcade",
    path: "/arcade",
    category: "Play & Give",
    description: "Play blackjack and arcade games immediately with demo chips.",
    badge: "NEW",
    iconName: "Gamepad2",
    voiceAliases: ["arcade", "guest arcade", "go to arcade", "open arcade"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "casino",
    label: "Casino Lobby",
    shortLabel: "Casino",
    path: "/casino",
    category: "Play & Give",
    description: "Casino lobby with blackjack first, table games, tournaments, and demo chips.",
    badge: "NEW",
    iconName: "Sparkles",
    voiceAliases: ["casino", "casino lobby", "go to casino", "open casino"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "blackjack",
    label: "Blackjack",
    shortLabel: "21",
    path: "/game/blackjack",
    category: "Play & Give",
    description: "Featured guest blackjack table. Pays 3:2 with demo chips.",
    badge: "NEW",
    iconName: "Sparkles",
    voiceAliases: ["blackjack", "go to blackjack", "open blackjack", "blackjack table"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "fair",
    label: "Fairness Verify",
    shortLabel: "Verify",
    path: "/fair",
    category: "Play & Give",
    description: "Check a guest round server seed hash.",
    iconName: "Shield",
    voiceAliases: ["fair", "verify fairness", "provably fair", "go to fair"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "charity",
    label: "Charity & Mistake Jar",
    shortLabel: "Charity",
    path: "/charity",
    category: "Play & Give",
    description: "Campaigns, impact stats, and the community Mistake Jar.",
    badge: "CHARITY",
    iconName: "HandHeart",
    voiceAliases: ["charity", "mistake jar", "go to charity", "open charity", "go to mistake jar"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "karma",
    label: "Good Karma",
    shortLabel: "Karma",
    path: "/karma",
    category: "Play & Give",
    description: "Good Karma, Mistake Jar, deeds, modeled charity calculator, and shareable pledge card.",
    badge: "CHARITY",
    iconName: "Heart",
    voiceAliases: ["karma", "pledge card", "go to karma", "open karma", "charity calculator"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "vote",
    label: "Community Voting",
    shortLabel: "Vote",
    path: "/vote",
    category: "Social & Fun",
    description: "Non-binding community polls for features, charity picks, games, and events.",
    badge: "NEW",
    iconName: "Vote",
    voiceAliases: ["vote", "voting", "community voting", "polls", "go to vote", "open vote", "go to polls"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "leaderboards",
    label: "Leaderboards & Boss Goals",
    shortLabel: "Ranks",
    path: "/leaderboards",
    category: "Play & Give",
    description: "Weekly seasonal leagues, XP ranks, and community boss goals.",
    iconName: "Trophy",
    voiceAliases: ["leaderboards", "leaderboard", "boss goals", "go to leaderboards", "open leaderboards"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "coins-doge",
    label: "DOGE Desk",
    shortLabel: "DOGE",
    path: "/coins/doge",
    category: "Shop & Economy",
    description: "Live DOGE ticker, charts, and volatility disclaimer. Not an investment.",
    badge: "NEW",
    iconName: "Coins",
    voiceAliases: ["doge", "dogecoin", "go to doge", "open doge"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "coins-trump",
    label: "TRUMP Desk",
    shortLabel: "TRUMP",
    path: "/coins/trump",
    category: "Shop & Economy",
    description: "Live TRUMP ticker and charts. Generic coin desk, not an endorsement.",
    badge: "NEW",
    iconName: "BarChart3",
    voiceAliases: ["trump coin", "meme coin trump", "go to trump coin", "open trump coin"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "squads",
    label: "Squads & Turf Wars",
    shortLabel: "Squads",
    path: "/squads",
    category: "Play & Give",
    description: "Five-person charity crews and weekly turf war scores.",
    badge: "NEW",
    iconName: "Users",
    voiceAliases: ["squads", "turf wars", "crews", "go to squads", "open squads"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "chests",
    label: "Co-op Mystery Chests",
    shortLabel: "Chests",
    path: "/chests",
    category: "Play & Give",
    description: "Ten-minute friend-magnet chest links with a 3-party unlock.",
    badge: "NEW",
    iconName: "Gift",
    voiceAliases: ["chests", "mystery chest", "co-op chest", "go to chests", "open chests"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "bounties",
    label: "Micro-Bounty Board",
    shortLabel: "Bounties",
    path: "/bounties",
    category: "Play & Give",
    description: "Peer-to-peer SKY444T gigs with 85/10/5 escrow release.",
    badge: "NEW",
    iconName: "Target",
    voiceAliases: ["bounties", "gig board", "micro bounty", "go to bounties", "open bounties"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "impact-map",
    label: "Proof of Charity Impact Map",
    shortLabel: "Impact",
    path: "/impact-map",
    category: "Play & Give",
    description: "Public PGP-signed SHA-256 charity receipt explorer.",
    badge: "CHARITY",
    iconName: "Globe",
    voiceAliases: ["impact map", "proof of charity", "receipts", "go to impact map", "open impact map"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "impact",
    label: "Community Impact",
    shortLabel: "Impact Pot",
    path: "/impact",
    category: "Play & Give",
    description: "Public Impact Points ledger, monthly goals, Charity Wheel, and company receipts.",
    badge: "CHARITY",
    iconName: "HandHeart",
    voiceAliases: ["impact", "community pot", "impact points", "go to impact", "open impact"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "quests",
    label: "Quests & Good Karma",
    shortLabel: "Quests",
    path: "/quests",
    category: "Play & Give",
    description: "Daily quests, streaks, and good-karma challenges.",
    iconName: "Target",
    voiceAliases: ["quests", "good karma", "go to quests", "open quests"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "shop",
    label: "Super Shop",
    shortLabel: "Shop",
    path: "/shop",
    category: "Shop & Economy",
    description: "Cyber-noir catalog for merch, drops, and utility goods.",
    iconName: "ShoppingBag",
    voiceAliases: ["shop", "super shop", "marketplace", "go to shop", "open shop", "go to super shop"],
    showInPrimaryNav: true,
    showInMobileBar: false,
  },
  {
    id: "token-store",
    label: "Token Store",
    shortLabel: "Tokens",
    path: "/token-store",
    category: "Shop & Economy",
    description: "SKY444T utility credit packs at the $0.44 sandbox rate.",
    iconName: "Coins",
    voiceAliases: ["token store", "tokens", "go to token store", "open token store"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "economy",
    label: "Economy",
    shortLabel: "Economy",
    path: "/economy",
    category: "Shop & Economy",
    description: "Unit economics, take-rates, and five-sink margin loop.",
    iconName: "BarChart3",
    voiceAliases: ["economy", "go to economy", "open economy"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "referrals",
    label: "Referrals & Affiliates",
    shortLabel: "Referrals",
    path: "/referrals",
    category: "Shop & Economy",
    description: "Invite links, referral tree, and affiliate status.",
    iconName: "Gift",
    voiceAliases: ["referrals", "affiliates", "go to referrals", "open referrals"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "studio",
    label: "Creator Studio",
    shortLabel: "Studio",
    path: "/studio",
    category: "Shop & Economy",
    description: "Creator earnings, charity impact, tip goals, VIP club, and CSV export.",
    badge: "NEW",
    iconName: "Sparkles",
    voiceAliases: ["studio", "creator studio", "go to studio", "go to creator studio", "open studio", "open creator studio"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "hope-ai",
    label: "HOPE AI",
    shortLabel: "HOPE",
    path: "/ai",
    category: "Learn & Account",
    description: "HOPE AI with Wingman, Tutor, Shopper, and Code Coach modes.",
    iconName: "Bot",
    voiceAliases: ["hope ai", "hope", "go to hope ai", "open hope", "open hope ai", "go to ai"],
    showInPrimaryNav: true,
    showInMobileBar: false,
  },
  {
    id: "school",
    label: "Sky School",
    shortLabel: "School",
    path: "/school",
    category: "Learn & Account",
    description: "Sky School 2.0 tracks, bite-size lessons, quizzes, streaks, and certificates.",
    iconName: "GraduationCap",
    voiceAliases: ["school", "sky school", "go to school", "open school", "go to sky school"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "activity",
    label: "Activity Inbox",
    shortLabel: "Activity",
    path: "/activity",
    category: "Learn & Account",
    description: "Tips, follows, system notes, and unread activity.",
    iconName: "Bell",
    voiceAliases: ["activity", "activity inbox", "inbox", "go to activity", "open activity"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Dash",
    path: "/dashboard",
    category: "Learn & Account",
    description: "Account overview, identity, and personal shortcuts.",
    iconName: "LayoutDashboard",
    voiceAliases: ["dashboard", "go to dashboard", "open dashboard"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "events",
    label: "Events",
    shortLabel: "Events",
    path: "/events",
    category: "Social & Fun",
    description: "Community events and demo-chip tournaments. RSVP counts come from stored rows.",
    badge: "NEW",
    iconName: "CalendarDays",
    voiceAliases: ["events", "tournaments", "go to events", "open events"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "wallet",
    label: "Wallet",
    shortLabel: "Wallet",
    path: "/wallet",
    category: "Shop & Economy",
    description: "SKY444T testnet balance, tips, and ledger history. No cash wallet.",
    iconName: "Wallet",
    voiceAliases: ["wallet", "my wallet", "go to wallet", "open wallet"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "notifications",
    label: "Notifications",
    shortLabel: "Alerts",
    path: "/notifications",
    category: "Learn & Account",
    description: "Unified inbox for activity, tips, follows, and system notes.",
    iconName: "Bell",
    voiceAliases: ["notifications", "alerts", "go to notifications", "open notifications"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "help",
    label: "Help & FAQ",
    shortLabel: "Help",
    path: "/help",
    category: "Learn & Account",
    description: "FAQ and support contact form. Do not paste secrets.",
    iconName: "CircleHelp",
    voiceAliases: ["faq", "support", "knowledge base", "go to faq", "open faq"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "changelog",
    label: "Changelog",
    shortLabel: "Notes",
    path: "/changelog",
    category: "Learn & Account",
    description: "Public release notes from merged main history.",
    iconName: "ScrollText",
    voiceAliases: ["changelog", "release notes", "go to changelog"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "creator-tools",
    label: "Creator tools",
    shortLabel: "Create",
    path: "/creator-tools",
    category: "Shop & Economy",
    description: "Pinned posts, profile links, and a public link-in-bio page.",
    badge: "NEW",
    iconName: "Link2",
    voiceAliases: ["creator tools", "link in bio", "pinned posts", "go to creator tools"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "about",
    label: "About Founder",
    shortLabel: "About",
    path: "/about",
    category: "Learn & Account",
    description: "Founder story and Innovative Information Technology Resolutions LLC.",
    iconName: "UserCircle2",
    voiceAliases: ["about", "about founder", "founder", "go to about", "open about"],
    showInPrimaryNav: false,
    showInMobileBar: false,
  },
  {
    id: "admin",
    label: "Admin",
    shortLabel: "Admin",
    path: "/admin",
    category: "Learn & Account",
    description: "Operator command center for moderation and treasury review.",
    iconName: "Shield",
    voiceAliases: ["admin", "go to admin", "open admin"],
    showInPrimaryNav: false,
    showInMobileBar: false,
    requiresAdmin: true,
  },
];

export const EXPLORE_VOICE_ALIASES = [
  "open explore",
  "explore",
  "explore all",
  "explore all areas",
  "show explore",
  "open all areas",
  "more areas",
] as const;

export function getNavItemById(id: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.id === id);
}

export function getNavItemByPath(path: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.path === path);
}

export function visibleNavItems(isAdmin = false): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.requiresAdmin || isAdmin);
}

export function primaryNavItems(): NavItem[] {
  return NAV_ITEMS.filter((item) => item.showInPrimaryNav);
}

export function mobileBarNavItems(): NavItem[] {
  return NAV_ITEMS.filter((item) => item.showInMobileBar);
}

export function groupedNavItems(isAdmin = false): Array<{ category: NavCategory; items: NavItem[] }> {
  const visible = visibleNavItems(isAdmin);
  return NAV_CATEGORIES.map((category) => ({
    category,
    items: visible.filter((item) => item.category === category),
  }));
}

export function filterNavItems(query: string, isAdmin = false): NavItem[] {
  const needle = query.trim().toLowerCase();
  const visible = visibleNavItems(isAdmin);
  if (!needle) return visible;
  return visible.filter((item) => {
    const haystack = [
      item.label,
      item.shortLabel,
      item.path,
      item.category,
      item.description,
      item.badge ?? "",
      ...item.voiceAliases,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function navVoiceEntries(): Array<{ phrase: string; route: string; label: string; id: string }> {
  return NAV_ITEMS.flatMap((item) =>
    item.voiceAliases.map((phrase) => ({
      phrase: phrase.toLowerCase(),
      route: item.path,
      label: item.label,
      id: item.id,
    })),
  ).sort((a, b) => b.phrase.length - a.phrase.length);
}

export const OPEN_EXPLORE_EVENT = "skycoin-open-explore";
export const CLOSE_EXPLORE_EVENT = "skycoin-close-explore";

export function requestOpenExplore() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_EXPLORE_EVENT));
}

export function requestCloseExplore() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CLOSE_EXPLORE_EVENT));
}
