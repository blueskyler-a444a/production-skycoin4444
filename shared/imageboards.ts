export const IMAGEBOARD_SEED = [
  { slug: "dev", path: "/dev/", title: "Full-Stack & DevOps", description: "Lawful engineering talk: TypeScript, deploys, observability, and review notes." },
  { slug: "ai", path: "/ai/", title: "HOPE AI & Agents", description: "Assistants, evals, and agent workflows. No jailbreaks, no private data dumps." },
  { slug: "crypto", path: "/crypto/", title: "PGP & Testnet", description: "PGP identity, signed challenges, and $0 Sepolia testnet notes. No live funds." },
  { slug: "gaming", path: "/gaming/", title: "Charity Arcade", description: "Casual games and charity arcade scores. No wagering for real money." },
  { slug: "charity", path: "/charity/", title: "Impact & Causes", description: "Lawful giving ideas, volunteer notes, and campaign transparency." },
  { slug: "general", path: "/general/", title: "Ecosystem Lounge", description: "Open community lounge for learning, creating, and connecting." },
] as const;

export type ImageboardSlug = (typeof IMAGEBOARD_SEED)[number]["slug"];

export const IMAGEBOARD_ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const IMAGEBOARD_MAX_MEDIA_BYTES = 400_000;
export const IMAGEBOARD_MAX_CONTENT = 4000;
export const IMAGEBOARD_AUTO_HIDE_REPORTS = 3;

const BLOCKED = [
  /\bcsam\b/i,
  /\bchild\s*porn/i,
  /\brape\b/i,
  /\bhow to make a bomb\b/i,
];

export function isImageboardSlug(value: string): value is ImageboardSlug {
  return IMAGEBOARD_SEED.some(board => board.slug === value);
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

export function extractQuoteIds(content: string): number[] {
  const ids = new Set<number>();
  for (const match of content.matchAll(/>>(\d{1,10})/g)) {
    ids.add(Number(match[1]));
  }
  return [...ids];
}
