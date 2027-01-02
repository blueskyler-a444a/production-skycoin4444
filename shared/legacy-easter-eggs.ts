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
  const known = new Map<string, number>(LEGACY_ACHIEVEMENTS.map((a) => [a.id, a.karma]));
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

/** Easier, bigger, more: three gentle difficulty tiers. */
export const EGG_TIERS = [
  { tier: "starter", label: "Blue sparkle starter", how: "Obvious blue sparkle anyone finds in the first minute — no hunting required." },
  { tier: "guided", label: "HOPE-guided", how: "HOPE gives a warm hint and walks with you to the clue." },
  { tier: "deep", label: "Deep hidden", how: "For explorers who love searching every corner of the blue trail." },
] as const;
export type EggTier = (typeof EGG_TIERS)[number]["tier"];

/** Starter eggs: big, easy, first-minute wins in every main room. */
export const STARTER_EGGS = LEGACY_ROOMS.map((room) => ({
  id: `starter-${room}`,
  room,
  tier: "starter" as const,
  hint: `Look for the big blue sparkle in ${room} — tap it, it is meant to be found.`,
  reveal: `You found the ${room} sparkle. Every big story starts with one easy, happy find.`,
}));

/**
 * Per-person blue trails. First names / symbols only, founder-directed.
 * No full names together, no ages, no personal details, no profiles.
 */
export interface PersonTrailClue { room: string; tier: EggTier; clue: string }
export interface PersonTrail { person: string; symbol: string; theme: string; clues: PersonTrailClue[] }
export const PERSON_TRAILS: PersonTrail[] = [
  { person: "Kaylee", symbol: "blue thread", theme: "love that built this place", clues: [
    { room: "living", tier: "starter", clue: "Kaylee's blue thread starts at the launch starfield sparkle." },
    { room: "hope", tier: "guided", clue: "Ask HOPE to follow Kaylee's thread to the first lesson." },
    { room: "charity", tier: "deep", clue: "An unseen kindness ties the last knot in Kaylee's thread." },
  ] },
  { person: "Luna", symbol: "moon", theme: "quiet light that guides you home", clues: [
    { room: "living", tier: "starter", clue: "Find Luna's moon sparkle shining over the living launch." },
    { room: "school", tier: "guided", clue: "HOPE points to Luna's moon in the SkySchool margin." },
    { room: "live", tier: "deep", clue: "Four blue stars, then Luna's moon, on a family-safe live." },
  ] },
  { person: "Summer", symbol: "sun-warmth", theme: "warmth, growth, and long bright days", clues: [
    { room: "local", tier: "starter", clue: "Summer's sun sparkle warms the Fayetteville Greenway clue." },
    { room: "community", tier: "guided", clue: "Welcome someone warmly; Summer's sun lights the thread." },
    { room: "games", tier: "deep", clue: "A patient, sunny move — Summer's warmth wins slowly." },
  ] },
  { person: "Alexis", symbol: "star-helper", theme: "the helper star who shows up for others", clues: [
    { room: "community", tier: "starter", clue: "Alexis's helper star sparkles where newcomers are welcomed." },
    { room: "shop", tier: "guided", clue: "HOPE finds Alexis's star beside 'built with love'." },
    { room: "language", tier: "deep", clue: "Help someone say a first hello; Alexis's star bridges over." },
  ] },
  { person: "Avigail", symbol: "grace", theme: "grace in every small lesson", clues: [
    { room: "school", tier: "starter", clue: "Avigail's grace sparkle rings with the SkySchool bell." },
    { room: "hope", tier: "guided", clue: "Ask HOPE for a graceful second try — Avigail's clue." },
    { room: "charity", tier: "deep", clue: "Grace given quietly is Avigail's deepest thread." },
  ] },
  { person: "Skye", symbol: "sky", theme: "big sky, bigger dreams", clues: [
    { room: "living", tier: "starter", clue: "Skye's sky sparkle is the bluest corner of the launch." },
    { room: "local", tier: "guided", clue: "Mount Sequoyah sky — HOPE guides you to Skye's clue." },
    { room: "language", tier: "deep", clue: "One sky over Fayetteville and Asia: Skye's bridge clue." },
  ] },
  { person: "Isabella-Jane", symbol: "promise", theme: "a promise kept, chapter by chapter", clues: [
    { room: "living", tier: "starter", clue: "Isabella-Jane's promise sparkle sits beside 4444." },
    { room: "school", tier: "guided", clue: "Teach a lesson back; Isabella-Jane's promise grows." },
    { room: "charity", tier: "deep", clue: "The Kindness Ledger keeps Isabella-Jane's promise last." },
  ] },
];

export function personTrail(person: string) {
  return PERSON_TRAILS.find((p) => p.person === person);
}
export function cluesForTier(tier: EggTier) {
  return PERSON_TRAILS.flatMap((p) =>
    p.clues.filter((c) => c.tier === tier).map((c) => ({ person: p.person, symbol: p.symbol, ...c })),
  );
}

/** Bigger chapter celebrations: story payoff and karma, never loot. */
export const CHAPTER_CELEBRATIONS = STORY_CHAPTERS.map((c) => ({
  chapter: c.chapter,
  title: c.title,
  celebration: `Chapter ${c.chapter} complete: ${c.title}. ${c.theme} The blue trail glows a little brighter because you walked it.`,
  karma: 44,
}));

/** Progress map: every room, its starter sparkle, and trail state. */
export function progressMap(roomsVisited: string[]) {
  const visited = new Set(roomsVisited);
  return LEGACY_ROOMS.map((room) => ({
    room,
    visited: visited.has(room),
    starterEggId: `starter-${room}`,
    personClues: PERSON_TRAILS.flatMap((p) =>
      p.clues.filter((c) => c.room === room).map((c) => `${p.person} (${p.symbol})`),
    ),
  }));
}

/** Gentle next hint: always kind, never frustrating, starter first. */
export function gentleNextHint(roomsVisited: string[], foundEggIds: string[] = []): string {
  const nextRoom = LEGACY_ROOMS.find((r) => !roomsVisited.includes(r));
  if (!nextRoom) return "You walked the whole blue trail. Rest, celebrate, and teach someone else the way.";
  if (foundEggIds.length === 0)
    return `Start easy: tap the big blue sparkle in ${nextRoom}. It is meant to be found in your first minute.`;
  return `HOPE can guide you: the ${nextRoom} sparkle is waiting, and there is no timer and no wrong way.`;
}

/**
 * Dad Mode — legacy experience.
 * If something happens to the founder, his kids still have his guidance,
 * story, and love in the ecosystem. HOPE is a clearly disclosed AI guide
 * carrying his written legacy letter and values. HOPE is NOT the founder,
 * never impersonates him as alive, and never claims to be him.
 * Grief-safe, gentle tone. First names/symbols only, no ages/dates,
 * no public kid profiles, no personal data. Preview stores nothing.
 */
export const DAD_MODE_DISCLOSURE =
  "HOPE is an AI guide, not Dad. Dad wrote these letters and lessons while building this place with love, and HOPE carries his words so you can find them whenever you need them.";

export const DAD_LEGACY_LETTER = {
  title: "To My Kids — This Is For You",
  lines: [
    "One day, I hope you look back at everything I'm building and understand there was a reason behind it all.",
    "I didn't just want to build a website. I wanted to create a place filled with imagination, learning, creativity, technology, family, and opportunity.",
    "Look closely at 4444. Follow the blue. See what HOPE AI has to teach you. Discover something new in SkySchool. Explore every corner.",
    "But the biggest secret isn't hidden in a screen or in code. It's the reason I started building in the first place: YOU.",
    "An idea can become something real. Imagination can become a world. Mistakes can become lessons. You can make your own mark without having to be perfect.",
    "Just keep learning. Keep growing. Keep believing in yourselves.",
    "I love you more than any project, platform, or creation could ever explain. One family. One vision. One legacy. — Dad",
  ],
} as const;

/** Dad letters per person trail: first names/symbols only. */
export const DAD_LETTERS = PERSON_TRAILS.map((p) => ({
  person: p.person,
  symbol: p.symbol,
  title: `For ${p.person} — follow the ${p.symbol}`,
  letter: `${p.person}, your ${p.symbol} thread is hidden through this whole place because ${p.theme} is part of our family's story. Whenever you find one of your clues, remember: Dad built this with love, you are believed in, and you never have to be perfect to make your mark. Follow the blue, keep learning, be kind. — Dad's words, carried by HOPE`,
}));

/** Milestone unlocks: generic life moments, no ages or dates. */
export const DAD_MILESTONES = [
  { id: "first-day-school", label: "First day of school", note: "New rooms are just blue trails you haven't walked yet. Be brave, be kind, ask questions. Dad is proud of you for walking in." },
  { id: "hard-day", label: "A hard day", note: "Hard days are chapters, not the whole story. Breathe, rest, tell a trusted grown-up, and remember you are loved on the hard days most of all." },
  { id: "proud-moment", label: "A proud moment", note: "You did that. Not luck — you. Celebrate, thank the people who helped, and teach someone else how. That's the Kindness Ledger growing." },
  { id: "birthday", label: "Birthday", note: "Another trip around the sun, another chapter of you. Four corners of home are celebrating wherever you open this. Happy birthday, with love." },
  { id: "graduation", label: "Graduation", note: "You finished a whole trail. Now the map gets bigger and that's a good thing. Keep learning, keep growing, keep believing in yourself." },
  { id: "miss-you", label: "When you miss me", note: "Missing someone means love is still working. Follow the blue thread, read a letter, do one kind thing nobody sees. That is exactly what Dad would ask." },
  { id: "big-decision", label: "A big decision", note: "Slow down like a chess player. Look at the whole board, ask HOPE why, ask a trusted person, then move with kindness and courage." },
  { id: "new-city", label: "A new place", note: "Fayetteville roots travel well. Find the local sparkle, say hello first, and home will start growing around you." },
] as const;

/** Daily dad note rotation: deterministic, gentle, years of variety with eggs. */
export const DAD_DAILY_NOTES = [
  "Keep learning. Keep growing. Keep believing in yourself.",
  "Curiosity is a superpower. Ask why, then ask why again.",
  "Patience wins more games — and more days — than rushing.",
  "Do one kind thing nobody sees. That's the real ledger.",
  "Mistakes can become lessons. You don't have to be perfect.",
  "Follow the blue. Home is a thread, not just a place.",
  "Teach one thing today. You learn it twice that way.",
  "Say hello first. Bridges start with one brave word.",
  "4444: four corners of home, wherever you open this.",
  "Imagination can become a world. Start with one small build.",
  "Rest is part of the trail too. No timer, no wrong way.",
  "You are loved more than any project could ever explain.",
] as const;
export function dadNoteForDay(dayIndex: number) {
  const i = ((dayIndex % DAD_DAILY_NOTES.length) + DAD_DAILY_NOTES.length) % DAD_DAILY_NOTES.length;
  return DAD_DAILY_NOTES[i];
}

/** Chess and life lessons from Dad, carried by HOPE. */
export const DAD_LESSONS = [
  { id: "chess-patience", title: "Chess: patience", lesson: "Wait one move longer than feels comfortable. Look at the whole board before you move — in chess and in life." },
  { id: "chess-lose-well", title: "Chess: lose well", lesson: "Shake hands, study the game, come back stronger. Losing a game never makes you a loser." },
  { id: "kindness-first", title: "Kindness first", lesson: "Welcome someone new before you post about yourself. The trail lights up where kindness lands." },
  { id: "build-in-public", title: "Build honestly", lesson: "Tell the truth about what's finished and what isn't. Honest builders earn trust that hype never can." },
  { id: "fayetteville-roots", title: "Fayetteville roots", lesson: "Dickson, the Square, the Greenway, Mount Sequoyah — know where you're from, then carry it kindly wherever you go." },
  { id: "kaylee-thread", title: "Kaylee's blue thread", lesson: "For Kaylee, and for all the kids: this place was built with love, so you can explore, learn, and dream bigger — one clue at a time." },
] as const;

/**
 * Egg coverage audit: enough eggs and experience for years.
 * Counts every findable item and checks starter+guided+deep coverage
 * per person and starter coverage per room.
 */
export function eggCoverageAudit() {
  const personClues = PERSON_TRAILS.flatMap((p) => p.clues);
  const byTier = {
    starter: STARTER_EGGS.length + personClues.filter((c) => c.tier === "starter").length,
    guided: personClues.filter((c) => c.tier === "guided").length,
    deep: personClues.filter((c) => c.tier === "deep").length + BLUE_TRAIL_DEEP.length,
  };
  const totalFindable =
    LEGACY_EGGS.length + STARTER_EGGS.length + personClues.length +
    BLUE_TRAIL.length + BLUE_TRAIL_DEEP.length + FOUR_FOURS.length +
    DAD_LETTERS.length + DAD_MILESTONES.length + DAD_LESSONS.length + DAD_DAILY_NOTES.length;
  const errors: string[] = [];
  for (const p of PERSON_TRAILS) {
    for (const tier of ["starter", "guided", "deep"] as const) {
      if (!p.clues.some((c) => c.tier === tier)) errors.push(`${p.person} missing ${tier} clue`);
    }
  }
  for (const room of LEGACY_ROOMS) {
    if (!STARTER_EGGS.some((e) => e.room === room)) errors.push(`room ${room} missing starter egg`);
  }
  if (totalFindable < 100) errors.push("not enough eggs for years of discovery");
  if (DAD_LETTERS.length !== PERSON_TRAILS.length) errors.push("dad letter missing for a person trail");
  return { totalFindable, byTier, rooms: LEGACY_ROOMS.length, people: PERSON_TRAILS.length, errors };
}

/**
 * Trusted guardian / parent controls for Dad Mode: fail closed.
 * A trusted guardian can pause Dad Mode, hide milestone notes, or
 * export the vault. Nothing here creates a public kid profile.
 */
export interface DadModeControls {
  guardianApproved: boolean;
  dadModeEnabled: boolean;
  milestoneNotesEnabled: boolean;
  publicKidProfile: boolean;
  locationSharing: boolean;
  storesDataInPreview: boolean;
}
export const SAFE_DAD_MODE_CONTROLS: DadModeControls = {
  guardianApproved: true,
  dadModeEnabled: true,
  milestoneNotesEnabled: true,
  publicKidProfile: false,
  locationSharing: false,
  storesDataInPreview: false,
};
export function validateDadModeControls(c: DadModeControls): string[] {
  const errors: string[] = [];
  if (c.dadModeEnabled && !c.guardianApproved) errors.push("dad mode requires trusted guardian approval");
  if (c.publicKidProfile) errors.push("public kid profiles are never allowed");
  if (c.locationSharing) errors.push("location sharing is never allowed");
  if (c.storesDataInPreview) errors.push("preview must store nothing");
  return errors;
}

/** Vault export: the whole legacy, portable, no personal data. */
export function dadModeVaultExport() {
  return {
    disclosure: DAD_MODE_DISCLOSURE,
    letter: DAD_LEGACY_LETTER,
    dadLetters: DAD_LETTERS,
    milestones: DAD_MILESTONES,
    lessons: DAD_LESSONS,
    coverage: eggCoverageAudit(),
    storesData: false,
  };
}
