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

export function legacyAudit(): string[] {
  const errors: string[] = [];
  if (LEGACY_EGGS.length < 4) errors.push("too few eggs");
  if (new Set(LEGACY_EGGS.map((e) => e.id)).size !== LEGACY_EGGS.length) errors.push("duplicate egg ids");
  return errors;
}
