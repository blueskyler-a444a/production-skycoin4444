/**
 * Single source of truth for Live / Beta / Planned badges.
 * Hub pages, home cards, and the Explore drawer all read from here.
 */

export const FEATURE_STATUSES = ["Live", "Beta", "Planned"] as const;
export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export type FeatureStatusEntry = {
  id: string;
  label: string;
  href: string;
  hub: string;
  status: FeatureStatus;
  note: string;
};

export const FEATURE_STATUS: FeatureStatusEntry[] = [
  { id: "home", label: "Home", href: "/", hub: "home", status: "Live", note: "Public homepage and ecosystem overview." },
  { id: "hope-ai", label: "HOPE AI", href: "/ai", hub: "hope-ai", status: "Beta", note: "Assistant is available. Provider connectivity still depends on host configuration." },
  { id: "market", label: "Market", href: "/market", hub: "market", status: "Beta", note: "Catalog and checkout exist. Payouts are not automated." },
  { id: "shop", label: "Super Shop", href: "/shop", hub: "market", status: "Beta", note: "SkyMarket catalog, cart, and order pages." },
  { id: "originals", label: "Skycoin Originals", href: "/originals", hub: "market", status: "Beta", note: "Originals listings from the current shop catalog." },
  { id: "crypto", label: "Crypto", href: "/crypto", hub: "crypto", status: "Beta", note: "Market information hub. Skycoin4444 does not operate an exchange." },
  { id: "trump-doge", label: "TRUMP / DOGE hub", href: "/coins/trump", hub: "crypto", status: "Beta", note: "External market information. Skycoin4444 does not operate an exchange." },
  { id: "trade-room", label: "Trade room", href: "/day-trade", hub: "crypto", status: "Beta", note: "Paper lab preview. No live order routing." },
  { id: "learn", label: "Learn", href: "/learn", hub: "learn", status: "Live", note: "Sky School tracks, lessons, and quizzes." },
  { id: "school", label: "Sky School", href: "/sky-school", hub: "learn", status: "Live", note: "Courses and tutorials." },
  { id: "community", label: "Community", href: "/community", hub: "community", status: "Beta", note: "SkyPulse feed, messaging, charity, and groups." },
  { id: "social", label: "SkyPulse feed", href: "/social", hub: "community", status: "Beta", note: "Community posts. AI personas are labeled." },
  { id: "messages", label: "Messaging", href: "/messages", hub: "community", status: "Beta", note: "Private messages and calls." },
  { id: "voting", label: "Community voting", href: "/vote", hub: "community", status: "Beta", note: "Weighted community voting." },
  { id: "charity", label: "Charity", href: "/charity", hub: "community", status: "Beta", note: "Campaigns and impact records. Transfers stay fail-closed until reviewed." },
  { id: "games", label: "Games", href: "/games", hub: "games", status: "Beta", note: "Casino lobby and casual games with demo chips." },
  { id: "casino", label: "Casino lobby", href: "/casino", hub: "games", status: "Beta", note: "Guest-playable lobby. No fiat cash-out." },
  { id: "wallet", label: "Wallet", href: "/wallet", hub: "wallet", status: "Beta", note: "SKY444T and wallet pages. Custody and transfers stay disabled." },
  { id: "privacy", label: "Privacy policy", href: "/privacy", hub: "home", status: "Live", note: "Public privacy policy." },
  { id: "terms", label: "Terms", href: "/terms", hub: "home", status: "Live", note: "Public terms of use." },
  { id: "two-factor", label: "Email 2FA", href: "/2fa", hub: "home", status: "Beta", note: "TOTP option for email accounts. PGP keys stay in the browser." },
  { id: "scorecard", label: "Production Scorecard", href: "/status", hub: "home", status: "Beta", note: "Admin-reviewed scores from automated checks." },
];

const BY_ID = new Map(FEATURE_STATUS.map((entry) => [entry.id, entry]));
const BY_HREF = new Map(FEATURE_STATUS.map((entry) => [entry.href, entry]));

export function featureStatusById(id: string): FeatureStatusEntry | undefined {
  return BY_ID.get(id);
}

export function featureStatusByHref(href: string): FeatureStatusEntry | undefined {
  return BY_HREF.get(href);
}

export function featureStatusFor(idOrHref: string): FeatureStatus {
  return featureStatusById(idOrHref)?.status ?? featureStatusByHref(idOrHref)?.status ?? "Beta";
}

export function featuresForHub(hub: string): FeatureStatusEntry[] {
  return FEATURE_STATUS.filter((entry) => entry.hub === hub);
}
