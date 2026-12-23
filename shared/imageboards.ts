export const IMAGEBOARD_SEED = [
  { slug: "dev", path: "/dev/", title: "Full-Stack & DevOps", description: "Lawful engineering talk: TypeScript, deploys, observability, and review notes." },
  { slug: "ai", path: "/ai/", title: "HOPE AI & Agents", description: "Assistants, evals, and agent workflows. No jailbreaks, no private data dumps." },
  { slug: "crypto", path: "/crypto/", title: "PGP & Testnet", description: "PGP identity, signed challenges, and $0 Sepolia testnet notes. No live funds." },
  { slug: "gaming", path: "/gaming/", title: "Charity Arcade", description: "Casual games and charity arcade scores. No wagering for real money." },
  { slug: "charity", path: "/charity/", title: "Impact & Causes", description: "Lawful giving ideas, volunteer notes, and campaign transparency." },
  { slug: "general", path: "/general/", title: "Ecosystem Lounge", description: "Open community lounge for learning, creating, and connecting." },
  { slug: "litty", path: "/litty/", title: "Smokers Lounge / Litty Group", description: "21+ social hangout for music, late-night thoughts, munchies, glass/accessories, and chill vibes. Strictly no illegal sales, sourcing, or trafficking." },
] as const;

export type ImageboardSlug = (typeof IMAGEBOARD_SEED)[number]["slug"];

export const IMAGEBOARD_ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const IMAGEBOARD_MAX_MEDIA_BYTES = 400_000;
export const IMAGEBOARD_MAX_CONTENT = 4000;
export const IMAGEBOARD_AUTO_HIDE_REPORTS = 3;

export const LITTY_BOARD_SLUG = "litty" as const;
export const LITTY_AGE_STORAGE_KEY = "skycoin4444.litty.verified21";
export const LITTY_VISITOR_STORAGE_KEY = "skycoin4444.litty.visitor";
export const LITTY_HOUSE_RULE =
  "21+ social hangout for music, late-night thoughts, munchies, glass/accessories, and chill vibes — strictly no illegal sales, sourcing, or trafficking.";
export const LITTY_FLAIRS = ["Chill", "Late Night", "Music", "Munchies", "Deep Thoughts", "Session Stories"] as const;
export type LittyFlair = (typeof LITTY_FLAIRS)[number];
export const LITTY_PROMPT_CHIPS = [
  "What's playing right now?",
  "Best 2 AM munchies?",
  "Wildest late-night shower thought?",
  "Drop your chill playlist",
] as const;
export const LITTY_ROTATION_TTL_MS = 45 * 60 * 1000;

export const LITTY_STARTER_THREADS = [
  {
    subject: "what's actually playing in here tonight",
    flair: "Music" as LittyFlair,
    displayName: "Anonymous",
    content: "been looping that one slow guitar track for like an hour. anyone else got something that doesn't slap you in the face at 1am?\n>looking for the quiet stuff",
    replies: [
      { displayName: "Anonymous", content: ">>OP a dusty rhodes loop and rain. that's the whole playlist rn" },
    ],
  },
  {
    subject: "2am munchies check",
    flair: "Munchies" as LittyFlair,
    displayName: "Anonymous",
    content: "fridge is a crime scene. I made toast with too much butter and now I'm emotionally attached to it. drop yours.",
    replies: [
      { displayName: "Anonymous", content: "cold pizza folded in half. no notes." },
    ],
  },
  {
    subject: "late night thought that won't leave",
    flair: "Deep Thoughts" as LittyFlair,
    displayName: "Anonymous",
    content: "do you ever notice how the city gets quieter but your brain gets louder. anyway. hi.",
    replies: [],
  },
  {
    subject: "glass shelf talk, keep it legal",
    flair: "Chill" as LittyFlair,
    displayName: "Anonymous",
    content: "looking at a new tray and a cheap grinder that doesn't shred everything into dust. not selling anything, just curious what people actually like using.",
    replies: [
      { displayName: "Anonymous", content: "the boring wooden tray honestly. less clatter when someone inevitably knocks it." },
    ],
  },
  {
    subject: "session stories that made you laugh",
    flair: "Session Stories" as LittyFlair,
    displayName: "Anonymous",
    content: "friend spent twenty minutes looking for the lighter that was in his other hand. that's the whole story. your turn.",
    replies: [
      { displayName: "Anonymous", content: "someone asked if the moon was buffering. we still bring it up." },
    ],
  },
] as const;

const BLOCKED = [
  /\bcsam\b/i,
  /\bchild\s*porn/i,
  /\brape\b/i,
  /\bhow to make a bomb\b/i,
];

const LITTY_BLOCKED = [
  /\bfor sale\b/i,
  /\bdm (me )?(to buy|for prices|for a plug)\b/i,
  /\bwho(?:'s| is) selling\b/i,
  /\bplug me\b/i,
  /\bsource me\b/i,
  /\btraffick(?:ing)?\b/i,
  /\b(buy|sell) (weed|cannabis|molly|pills|carts?)\b/i,
  /\btelegram plug\b/i,
];

export function isImageboardSlug(value: string): value is ImageboardSlug {
  return IMAGEBOARD_SEED.some(board => board.slug === value);
}

export function isLittyBoard(slug: string | null | undefined): boolean {
  return slug === LITTY_BOARD_SLUG;
}

export function isLittyFlair(value: string | null | undefined): value is LittyFlair {
  return Boolean(value && (LITTY_FLAIRS as readonly string[]).includes(value));
}

export function normalizeLittyFlair(value: string | null | undefined): LittyFlair | null {
  if (!value) return null;
  const trimmed = value.trim();
  return isLittyFlair(trimmed) ? trimmed : null;
}

export function tripcodeFromFingerprint(fingerprint: string | null | undefined): string | null {
  if (!fingerprint) return null;
  const clean = fingerprint.replace(/\s/g, "").toUpperCase();
  if (clean.length < 8) return null;
  return `!${clean.slice(0, 10)}`;
}

export function validateBoardMedia(mediaUrl: string | null | undefined): { ok: true; mediaUrl: string | null; mime: string | null } | { ok: false; error: string } {
  if (!mediaUrl) return { ok: true, mediaUrl: null, mime: null };
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(mediaUrl.trim());
  if (!match) return { ok: false, error: "Attachments must be PNG, JPEG, WEBP, or GIF data URLs." };
  const mime = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  if (!IMAGEBOARD_ALLOWED_MIME.includes(mime as typeof IMAGEBOARD_ALLOWED_MIME[number])) {
    return { ok: false, error: "Unsupported image type." };
  }
  const bytes = Math.floor((match[2].replace(/\s/g, "").length * 3) / 4);
  if (bytes <= 0 || bytes > IMAGEBOARD_MAX_MEDIA_BYTES) {
    return { ok: false, error: "Attachment exceeds the 400 KB board limit." };
  }
  return { ok: true, mediaUrl: mediaUrl.trim(), mime };
}

export function validateBoardContent(content: string, hasMedia: boolean): { ok: true; content: string } | { ok: false; error: string } {
  const text = content.replace(/\r\n/g, "\n").trim();
  if (!text && !hasMedia) return { ok: false, error: "Write a comment or attach an image." };
  if (text.length > IMAGEBOARD_MAX_CONTENT) return { ok: false, error: "Post exceeds 4000 characters." };
  if (BLOCKED.some(pattern => pattern.test(text))) return { ok: false, error: "That post is not allowed on these lawful boards." };
  return { ok: true, content: text };
}

export function validateLittyLoungeContent(content: string, hasMedia: boolean): { ok: true; content: string } | { ok: false; error: string } {
  const base = validateBoardContent(content, hasMedia);
  if (!base.ok) return base;
  if (LITTY_BLOCKED.some(pattern => pattern.test(base.content))) {
    return { ok: false, error: "The Litty Lounge is a 21+ social hangout. Illegal sales, sourcing, and trafficking are not allowed." };
  }
  return base;
}

export function extractQuoteIds(content: string): number[] {
  const ids = new Set<number>();
  for (const match of content.matchAll(/>>(\d{1,10})/g)) {
    ids.add(Number(match[1]));
  }
  return [...ids];
}

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function readLittyAgeGate(store: StorageLike | null | undefined): boolean {
  try {
    return store?.getItem(LITTY_AGE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeLittyAgeGate(store: StorageLike | null | undefined): void {
  try {
    store?.setItem(LITTY_AGE_STORAGE_KEY, "1");
  } catch {
    // Age gate stays closed if storage is unavailable.
  }
}

export function readLittyVisitorKey(store: StorageLike | null | undefined): string | null {
  try {
    const value = store?.getItem(LITTY_VISITOR_STORAGE_KEY)?.trim() ?? "";
    return /^[A-Za-z0-9_-]{8,64}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeLittyVisitorKey(store: StorageLike | null | undefined, visitorKey: string): void {
  try {
    store?.setItem(LITTY_VISITOR_STORAGE_KEY, visitorKey);
  } catch {
    // Lounge still works with an in-memory visitor key.
  }
}

export function isLittyVisitorKey(value: string | null | undefined): boolean {
  return Boolean(value && /^[A-Za-z0-9_-]{8,64}$/.test(value));
}
