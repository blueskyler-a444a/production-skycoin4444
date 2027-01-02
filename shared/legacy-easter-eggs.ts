/**
 * Family legacy Easter eggs — tasteful, child-safe, no personal data
 * about any child beyond a founder-directed first-name dedication
 * (Kaylee), no gambling/loot mechanics, no purchasable rarity.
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
  { id: "hope-why-again", hint: "Ask HOPE one question, then ask why again.", reveal: "HOPE keeps a blue bookmark for every why. Curiosity is how a family library grows.", room: "hope" },
  { id: "community-welcome", hint: "Welcome someone new before you post about yourself.", reveal: "The trail lights up where a newcomer feels at home. That was always the point.", room: "community" },
  { id: "shop-built-with-love", hint: "In the shop, look for the words built with love.", reveal: "Some things are priced in credits. The best things here are priced in care.", room: "shop" },
  { id: "games-quiet-move", hint: "Make one quiet move and let the board breathe.", reveal: "Not every win is loud. Patience, practice, and good sportsmanship travel together.", room: "games" },
  { id: "live-four-stars", hint: "On a family-safe live, count four blue stars.", reveal: "Four stars, four corners of home — a hello from the builder to whoever finds it.", room: "live" },
  { id: "fayetteville-greenway", hint: "Fayetteville: follow the Greenway in your mind to the Square.", reveal: "Dickson, the Square, the Greenway, Mount Sequoyah — roots matter, wherever the story travels.", room: "local" },
  { id: "language-first-hello", hint: "Say hello in a language you are still learning.", reveal: "Every bridge between Fayetteville and Asia starts with one brave hello. 你好, hello, welcome.", room: "language" },
  { id: "charity-unseen", hint: "Give time, not just things, and tell nobody.", reveal: "The Kindness Ledger records what cameras miss. It balances every time.", room: "charity" },
  { id: "school-teach-back", hint: "Teach one SkySchool lesson back in your own words.", reveal: "HOPE's favorite trick: you learn it twice when you teach it once.", room: "school" },
  { id: "4444-four-corners", hint: "Find 4444 hiding as four corners, four seasons, four hellos.", reveal: "4444 is a family signature, not a price tag — home in every direction.", room: "living" },
  { id: "kaylee-blue-thread", hint: "One blue thread is tied with Kaylee's name on it.", reveal: "For Kaylee, and for all the kids this was built for: follow the blue, keep learning, and know you were loved while this world was being made.", room: "living" },
] as const;

/**
 * Founder-directed dedication, first name only. No other personal
 * details, no profile, no location — child-safe guardrails unchanged.
 */
export const KAYLEE_DEDICATION = {
  name: "Kaylee",
  title: "Kaylee's Blue Thread",
  chapter: 1,
  message:
    "For Kaylee, and for all the kids: this blue trail was built with love, so you can explore, learn, and dream bigger — one clue, one lesson, one kind day at a time.",
} as const;

export type LegacyEggId = (typeof LEGACY_EGGS)[number]["id"];

/** Deterministic daily egg (no randomness, no loot odds, same for everyone). */
export function dailyLegacyEgg(dayIndex: number) {
  const i = ((dayIndex % LEGACY_EGGS.length) + LEGACY_EGGS.length) % LEGACY_EGGS.length;
  return LEGACY_EGGS[i];
}

export const LEGACY_GUARDRAILS = [
  "No personal data about children — first-name dedication only (Kaylee), no photos, locations, or profiles",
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
  if (c.title.length > 120) errors.push("title too long");
  if (!c.message.trim()) errors.push("message required");
  if (c.message.length > 2000) errors.push("message too long");
  if (/\b\d{3}[- ]\d{2}[- ]\d{4}\b/.test(c.message)) errors.push("possible SSN pattern blocked");
  if (/[\w.]+@[\w.]+/.test(c.message)) errors.push("email blocked in capsule");
  if (/\b\d{3}[- ]\d{3}[- ]\d{4}\b/.test(c.message)) errors.push("phone pattern blocked in capsule");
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


/** Second layer: a deeper clue in every room, still text-first and calm. */
export const BLUE_TRAIL_DEEP = [
  { room: "living", clue: "Count four blue corners on the launch screen; each corner is a chapter door.", chapter: 1 },
  { room: "hope", clue: "Ask HOPE to teach like a patient older sibling, then teach it back.", chapter: 1 },
  { room: "school", clue: "Finish a lesson, then find the blue bell in the margin of your notes.", chapter: 2 },
  { room: "community", clue: "Answer a newcomer's question kindly; the thread glows where help lands.", chapter: 2 },
  { room: "shop", clue: "Read the smallest print on a listing — 'built with love' is the signature.", chapter: 3 },
  { room: "games", clue: "Lose gracefully once, review the game, and note one patient move.", chapter: 3 },
  { room: "live", clue: "In captions or chat, watch for four blue stars in a row.", chapter: 4 },
  { room: "local", clue: "Name four Fayetteville places you love; roots are the first map.", chapter: 4 },
  { room: "charity", clue: "Do an unseen kindness and log only the feeling, never the person.", chapter: 5 },
  { room: "language", clue: "Learn hello, thank you, and friend in a new language — three bridge planks.", chapter: 5 },
] as const;

export const LEGACY_ROOMS = [
  "living", "hope", "school", "community", "shop",
  "games", "live", "local", "charity", "language",
] as const;
export type LegacyRoom = (typeof LEGACY_ROOMS)[number];

/** The four 4444 pattern clues behind the 4444 achievement. */
export const FOUR_FOURS = [
  { id: "four-corners", pattern: "Four corners of home on the living launch.", room: "living" },
  { id: "four-seasons", pattern: "Four seasons over Fayetteville on the local map.", room: "local" },
  { id: "four-hellos", pattern: "Hello in four languages on the Asia bridge.", room: "language" },
  { id: "four-stars", pattern: "Four blue stars during a family-safe live.", room: "live" },
] as const;

/** HOPE prompts that open eggs by teaching, never by tricking. */
export const HOPE_EGG_PROMPTS = [
  "HOPE, teach me why the blue thread matters.",
  "HOPE, quiz me gently on today's SkySchool lesson.",
  "HOPE, help me say hello and thank you in Mandarin.",
  "HOPE, tell the next chapter of the Kindness Ledger.",
] as const;

export function eggsForRoom(room: string) {
  return LEGACY_EGGS.filter((e) => e.room === room);
}

export function trailForChapter(chapter: number) {
  return [...BLUE_TRAIL, ...BLUE_TRAIL_DEEP].filter((t) => t.chapter === chapter);
}

/** Chapters unlock by rooms explored — progress, never pressure or timers. */
export function unlockedChapters(roomsVisited: string[]): number[] {
  const n = new Set(roomsVisited.filter((r) => (LEGACY_ROOMS as readonly string[]).includes(r))).size;
  const count = Math.min(5, Math.floor(n / 2) + (n > 0 ? 1 : 0));
  return Array.from({ length: count }, (_, i) => i + 1);
}

export function karmaForAchievements(achievementIds: string[]): number {
  const known = new Map(LEGACY_ACHIEVEMENTS.map((a) => [a.id, a.karma]));
  return [...new Set(achievementIds)].reduce((sum, id) => sum + (known.get(id) ?? 0), 0);
}

export interface LegacyProgress {
  eggsFound: number;
  eggsTotal: number;
  roomsVisited: number;
  roomsTotal: number;
  chaptersUnlocked: number[];
  achievements: string[];
  karma: number;
  nextHint: string;
}

/** Calm progress summary: what you found, and one gentle next hint. */
export function legacyProgress(foundEggIds: string[], roomsVisited: string[]): LegacyProgress {
  const found = [...new Set(foundEggIds)].filter((id) =>
    LEGACY_EGGS.some((e) => e.id === id),
  );
  const rooms = [...new Set(roomsVisited)].filter((r) =>
    (LEGACY_ROOMS as readonly string[]).includes(r),
  );
  const achievements = achievementsFor(found, rooms);
  const nextRoom = LEGACY_ROOMS.find((r) => !rooms.includes(r));
  const nextTrail = nextRoom
    ? BLUE_TRAIL.find((t) => t.room === nextRoom)
    : undefined;
  return {
    eggsFound: found.length,
    eggsTotal: LEGACY_EGGS.length,
    roomsVisited: rooms.length,
    roomsTotal: LEGACY_ROOMS.length,
    chaptersUnlocked: unlockedChapters(rooms),
    achievements,
    karma: karmaForAchievements(achievements),
    nextHint: nextTrail
      ? nextTrail.clue
      : "You walked the whole blue trail. The last secret is simple: you were loved while this was built.",
  };
}

/** Parent controls: family features are opt-in and adult-supervised. */
export interface ParentControls {
  familyFeaturesEnabled: boolean;
  publicKidProfile: boolean;
  adultMinorPrivateContact: boolean;
  locationSharing: boolean;
  purchasesEnabled: boolean;
}
export const SAFE_PARENT_CONTROLS: ParentControls = {
  familyFeaturesEnabled: false,
  publicKidProfile: false,
  adultMinorPrivateContact: false,
  locationSharing: false,
  purchasesEnabled: false,
};
export function validateParentControls(c: ParentControls): string[] {
  const errors: string[] = [];
  if (c.publicKidProfile) errors.push("public kid profiles are never allowed");
  if (c.adultMinorPrivateContact) errors.push("adult-minor private contact is never allowed");
  if (c.locationSharing) errors.push("child location sharing is never allowed");
  if (c.purchasesEnabled) errors.push("purchases stay off in family features");
  return errors;
}

export function legacyAudit(): string[] {
  const errors: string[] = [];
  if (LEGACY_EGGS.length < 4) errors.push("too few eggs");
  if (new Set(LEGACY_EGGS.map((e) => e.id)).size !== LEGACY_EGGS.length) errors.push("duplicate egg ids");
  if (BLUE_TRAIL.length < 8) errors.push("blue trail too short");
  if (STORY_CHAPTERS.length !== 5) errors.push("chapters must be 5");
  for (const room of LEGACY_ROOMS) {
    if (!BLUE_TRAIL.some((t) => t.room === room)) errors.push(`blue trail missing ${room}`);
    if (!BLUE_TRAIL_DEEP.some((t) => t.room === room)) errors.push(`deep trail missing ${room}`);
  }
  if (FOUR_FOURS.length !== 4) errors.push("4444 needs four pattern clues");
  const banned = /loot box|jackpot|wager|bet now|buy rarity|limited.time|act now/i;
  for (const e of LEGACY_EGGS) {
    if (banned.test(`${e.hint} ${e.reveal}`)) errors.push(`banned mechanic language in ${e.id}`);
    if (!e.hint.trim() || !e.reveal.trim()) errors.push(`empty egg text ${e.id}`);
  }
  if (validateParentControls(SAFE_PARENT_CONTROLS).length) errors.push("safe parent controls invalid");
  return errors;
}
