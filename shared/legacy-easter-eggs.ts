/**
 * Family legacy Easter eggs — tasteful, child-safe, no personal data
 * about any child, no gambling/loot mechanics, no purchasable rarity.
 * Theme from the founder's legacy note: built with love, follow the blue,
 * HOPE teaches, SkySchool, 4444 as a family signature.
 */
export const LEGACY_EGGS = [
  { id: "follow-blue", hint: "Follow the blue light home.", reveal: "The blue thread runs through every room — a reminder that love built this place, room by room.", room: "living" },
  { id: "hope-teaches", hint: "Ask HOPE to teach, not just answer.", reveal: "HOPE's first lesson: curiosity is a superpower. Ask why, then ask why again.", room: "school" },
  { id: "4444", hint: "Four fours, one family.", reveal: "4444 is our signature: four corners of home, wherever in the world you open this.", room: "living" },
  { id: "sky-school-bell", hint: "Ring the SkySchool bell at sunrise.", reveal: "Every sunrise is a first day of school. Small lessons, every day, compound into a life.", room: "school" },
  { id: "kindness-ledger", hint: "Do one kind thing nobody sees.", reveal: "The most valuable ledger here is kindness. It never needs a market price.", room: "charity" },
  { id: "chess-patience", hint: "Wait one move longer than feels comfortable.", reveal: "Patience wins more games — and more days — than rushing ever will.", room: "gaming" },
] as const;

export type LegacyEggId = (typeof LEGACY_EGGS)[number]["id"];

/** Deterministic daily egg (no randomness, no loot odds, same for everyone). */
export function dailyLegacyEgg(dayIndex: number) {
  const i = ((dayIndex % LEGACY_EGGS.length) + LEGACY_EGGS.length) % LEGACY_EGGS.length;
  return LEGACY_EGGS[i];
}

export const LEGACY_GUARDRAILS = [
  "No personal data about children — no names, photos, locations, or profiles",
  "No gambling, loot boxes, paid rarity, or chance-based rewards",
  "Eggs reward curiosity and kindness with story and karma only",
  "Parent controls stay in charge of family features",
] as const;


/** Maximal hidden-clue system: blue trail across every room. */
export const BLUE_TRAIL = [
  { room: "living", clue: "Follow the blue thread from the launch starfield.", chapter: 1 },
  { room: "hope", clue: "Ask HOPE: what does 4444 mean to our family?", chapter: 1 },
  { room: "school", clue: "Finish one SkySchool lesson, then look for the blue bell.", chapter: 2 },
  { room: "community", clue: "Welcome a newcomer; the trail lights where kindness lands.", chapter: 2 },
  { room: "shop", clue: "Find the item described only as 'built with love'.", chapter: 3 },
  { room: "games", clue: "Win with patience: one quiet chess move at a time.", chapter: 3 },
  { room: "live", clue: "During a family-safe live, watch for four blue stars.", chapter: 4 },
  { room: "local", clue: "Fayetteville: the trail ends where home begins — Dickson, the Square, the Greenway.", chapter: 4 },
  { room: "charity", clue: "Give without being seen; the ledger of kindness glows blue.", chapter: 5 },
  { room: "language", clue: "Say hello in a new language; every bridge starts with one word.", chapter: 5 },
] as const;

export const STORY_CHAPTERS = [
  { chapter: 1, title: "Follow the Blue", theme: "Love built this place, room by room." },
  { chapter: 2, title: "HOPE Teaches", theme: "Curiosity compounds like interest — daily small lessons." },
  { chapter: 3, title: "4444", theme: "Four corners of home, wherever you open this." },
  { chapter: 4, title: "Home and Away", theme: "Fayetteville roots, Asia bridge, one family story." },
  { chapter: 5, title: "The Kindness Ledger", theme: "The most valuable record needs no market price." },
] as const;

/** Non-gambling achievements: deterministic, earned, karma/story only. */
export const LEGACY_ACHIEVEMENTS = [
  { id: "first-blue-thread", name: "First Blue Thread", karma: 10, how: "Reveal your first daily egg" },
  { id: "trail-walker", name: "Trail Walker", karma: 25, how: "Visit 4 blue-trail rooms" },
  { id: "chapter-reader", name: "Chapter Reader", karma: 25, how: "Unlock a full story chapter" },
  { id: "kindness-keeper", name: "Kindness Keeper", karma: 40, how: "Complete 3 unseen-kindness clues" },
  { id: "bridge-builder", name: "Bridge Builder", karma: 40, how: "Greet someone in a new language" },
  { id: "4444", name: "4444", karma: 44, how: "Find all four 4444 pattern clues" },
] as const;

export function chapterForProgress(roomsVisited: number): number {
  return Math.min(5, Math.max(1, Math.floor(roomsVisited / 2) + 1));
}

export function achievementsFor(foundEggIds: string[], roomsVisited: string[]): string[] {
  const earned: string[] = [];
  if (foundEggIds.length >= 1) earned.push("first-blue-thread");
  if (new Set(roomsVisited).size >= 4) earned.push("trail-walker");
  if (foundEggIds.length >= 3) earned.push("chapter-reader");
  if (foundEggIds.includes("kindness-ledger")) earned.push("kindness-keeper");
  if (roomsVisited.includes("language")) earned.push("bridge-builder");
  if (foundEggIds.includes("4444")) earned.push("4444");
  return earned;
}

/** Family legacy vault / time capsule: owner-written, sealed, no kid data. */
export interface TimeCapsule {
  title: string;
  /** Owner-written message; must not contain child personal data. */
  message: string;
  openAfterDay: number;
  sealed: boolean;
}
export function validateTimeCapsule(c: TimeCapsule, todayDay: number): string[] {
  const errors: string[] = [];
  if (!c.title.trim()) errors.push("title required");
  if (c.message.length > 2000) errors.push("message too long");
  if (/\b\d{3}[- ]\d{2}[- ]\d{4}\b/.test(c.message)) errors.push("possible SSN pattern blocked");
  if (/[\w.]+@[\w.]+/.test(c.message)) errors.push("email blocked in capsule");
  if (c.openAfterDay < todayDay) errors.push("open date in the past");
  return errors;
}
export function capsuleOpen(c: TimeCapsule, todayDay: number): boolean {
  return !c.sealed || todayDay >= c.openAfterDay;
}

export const LEGACY_ACCESSIBILITY = [
  "Every clue has a text hint — never color-only (blue trail also labeled)",
  "44px targets, focus-visible outlines, aria-live reveals",
  "Reduced-motion and large-text friendly; no flashing or timed pressure",
  "No streak punishment, no FOMO timers, no dark patterns",
  "Parent controls: family features off by default for minors, no public kid profiles, no adult-minor private contact",
] as const;

export function legacyAudit(): string[] {
  const errors: string[] = [];
  if (LEGACY_EGGS.length < 4) errors.push("too few eggs");
  if (new Set(LEGACY_EGGS.map((e) => e.id)).size !== LEGACY_EGGS.length) errors.push("duplicate egg ids");
  if (BLUE_TRAIL.length < 8) errors.push("blue trail too short");
  if (STORY_CHAPTERS.length !== 5) errors.push("chapters must be 5");
  return errors;
}
