import { SKY444T_TOKEN } from "./sky444t-treasury";
import { splitUniversalTip } from "./universal-tips";

export const HANGOUT_CATEGORIES = [
  "Chill",
  "Music & Jukebox",
  "Gaming & Charity",
  "Tech & Sky School",
  "Litty Lounge 21+",
] as const;
export type HangoutCategory = (typeof HANGOUT_CATEGORIES)[number];

export const HANGOUT_REACTIONS = ["🔥", "💎", "🫶", "🎉"] as const;
export type HangoutReaction = (typeof HANGOUT_REACTIONS)[number];

export const HANGOUT_ROLES = ["host", "speaker", "listener", "hand_raised"] as const;
export type HangoutRole = (typeof HANGOUT_ROLES)[number];

export const HANGOUT_SPEAKER_SEATS = 8;
export const HANGOUT_TIP_AMOUNTS = [5, 25, 100] as const;
export const REEL_TIP_EXPLOSIONS = [5, 25, 100] as const;
export const JUKEBOX_QUEUE_TIP = 5;
export const JUKEBOX_BUMP_TIP = 25;
export const VIP_CHARITY_BPS = 1000;
export const JUKEBOX_CHARITY_HOST_BPS = 9000;

export const HANGOUT_DISCLAIMER =
  `${SKY444T_TOKEN.disclaimer} Hangout tips, SkyReels Tip Explosions, jukebox queue tips, and VIP Club passes move in-app SKY444T utility credits on the sandbox ledger. They are not cash and not a fiat donation.`;

export const LITTY_HANGOUT_HOUSE_RULE =
  "Litty Lounge hangouts are a 21+ social space for music, late-night thoughts, and chill vibes. No illegal sales, sourcing, or trafficking.";

const ALLOWED_JUKEBOX_HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "youtu.be",
  "open.spotify.com",
  "soundcloud.com",
  "w.soundcloud.com",
]);

function assertWholeAmount(amount: number, label: string) {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error(`${label} must be a positive whole SKY444T amount.`);
  }
}

function bpsOf(amount: number, bps: number) {
  return Math.floor((amount * bps) / 10_000);
}

export function isHangoutCategory(value: string): value is HangoutCategory {
  return (HANGOUT_CATEGORIES as readonly string[]).includes(value);
}

export function isHangoutReaction(value: string): value is HangoutReaction {
  return (HANGOUT_REACTIONS as readonly string[]).includes(value);
}

export function hangoutRequiresAgeGate(category: string) {
  return category === "Litty Lounge 21+";
}

export function hangoutUsesCharityJukeboxSplit(category: string) {
  return category === "Gaming & Charity";
}

export function splitHangoutTip(amount: number) {
  return splitUniversalTip(amount);
}

export function splitVipPass(amount: number) {
  assertWholeAmount(amount, "VIP pass");
  const charity = bpsOf(amount, VIP_CHARITY_BPS);
  const creator = Math.max(0, amount - charity);
  return { amount, creator, charity, platform: 0, charityBps: VIP_CHARITY_BPS, creatorBps: 10_000 - VIP_CHARITY_BPS };
}

export function splitJukeboxTip(amount: number, mode: "creator" | "charity" = "creator") {
  assertWholeAmount(amount, "Jukebox tip");
  if (mode === "charity") {
    const charity = bpsOf(amount, JUKEBOX_CHARITY_HOST_BPS);
    const platform = Math.max(0, amount - charity);
    return {
      amount,
      recipient: 0,
      host: 0,
      charity,
      platform,
      mode,
      charityBps: JUKEBOX_CHARITY_HOST_BPS,
      platformBps: 10_000 - JUKEBOX_CHARITY_HOST_BPS,
    };
  }
  const split = splitUniversalTip(amount);
  return { ...split, host: split.recipient, mode };
}

export function sanitizeHangoutText(value: string, max = 240) {
  const stripped = value.replace(/<[^>]*>/g, "");
  let clean = "";
  for (const char of stripped) {
    const code = char.charCodeAt(0);
    if (code === 9 || code === 10 || code === 13 || code >= 32) clean += char;
  }
  return clean.replace(/\s+/g, " ").trim().slice(0, max);
}

export function sanitizeJukeboxTitle(title: string) {
  return sanitizeHangoutText(title, 120);
}

export function sanitizeJukeboxUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed === "lofi://sky-pad" || trimmed === "lofi://sky-jukebox") return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (!ALLOWED_JUKEBOX_HOSTS.has(host) && !host.endsWith(".youtube.com")) return null;
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return null;
  }
}

export type JukeboxQueueItem = {
  id: number;
  score: number;
  createdAt: Date | string | number;
  status: "playing" | "queued" | "played";
  bumped?: boolean;
};

export function jukeboxScore(upvotes: number, boostSky444t: number) {
  return Math.max(0, upvotes) + Math.max(0, boostSky444t);
}

export function orderJukeboxQueue<T extends JukeboxQueueItem>(items: T[]): T[] {
  const playing = items.filter((item) => item.status === "playing");
  const queued = items
    .filter((item) => item.status === "queued")
    .slice()
    .sort((a, b) => {
      if (Boolean(a.bumped) !== Boolean(b.bumped)) return a.bumped ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      if (aTime !== bTime) return aTime - bTime;
      return a.id - b.id;
    });
  return [...playing, ...queued];
}

export const DEMO_HANGOUT_ROOMS = [
  { slug: "neon-afterhours", title: "Neon Afterhours", topic: "Low lights, late playlists, drop in anytime.", category: "Chill" as const, hostName: "Nova" },
  { slug: "sky-jukebox-lounge", title: "Sky Jukebox Lounge", topic: "Tip to queue the next track and watch together.", category: "Music & Jukebox" as const, hostName: "Riff" },
  { slug: "charity-arcade-booth", title: "Charity Arcade Booth", topic: "Cheer runs and route 90/10 jukebox tips to charity.", category: "Gaming & Charity" as const, hostName: "Patch" },
  { slug: "sky-school-office-hours", title: "Sky School Office Hours", topic: "Ask questions, share notes, keep it curious.", category: "Tech & Sky School" as const, hostName: "Ada" },
  { slug: "litty-lounge-live", title: "Litty Lounge Live", topic: "21+ hangout linked from /boards/litty.", category: "Litty Lounge 21+" as const, hostName: "Litty" },
] as const;

export const DEMO_SKY_REELS = [
  {
    id: "reel-neon-drop",
    creatorId: 1,
    creatorName: "Nova",
    caption: "Night grid flyover. Tip explosions stay on the sandbox ledger.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    poster: "linear-gradient(to bottom, #a21caf, #581c87, #000)",
  },
  {
    id: "reel-charity-run",
    creatorId: 1,
    creatorName: "Patch",
    caption: "Arcade for charity. 85% creator · 10% platform · 5% charity.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    poster: "linear-gradient(to bottom, #047857, #164e63, #000)",
  },
  {
    id: "reel-school-spark",
    creatorId: 1,
    creatorName: "Ada",
    caption: "Sky School in 15 seconds. Learn first, tip if it helped.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    poster: "linear-gradient(to bottom, #d97706, #7c2d12, #000)",
  },
  {
    id: "reel-jukebox-loop",
    creatorId: 1,
    creatorName: "Riff",
    caption: "Watch-together jukebox energy. Queue the next loop from /hangouts.",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    poster: "linear-gradient(to bottom, #0284c7, #312e81, #000)",
  },
] as const;
