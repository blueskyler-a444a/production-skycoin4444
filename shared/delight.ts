/**
 * Outside-box depth, round 2: micro-delights and cross-area combos
 * in every area, within locked scope. Signature trio + daily loop
 * first. Status honesty in docs/OUTSIDE_BOX.md: implemented vs planned.
 */

export type LoopStep = "learn" | "earn" | "give" | "play" | "govern" | "connect" | "create";

/** Cross-area combo quests: learn -> earn -> give -> play -> govern. */
export function comboQuest(dateIso: string): { title: string; steps: Array<{ step: LoopStep; action: string; karma: number }>; bonusKarma: number } {
  const combos: Array<{ title: string; steps: Array<[LoopStep, string]> }> = [
    { title: "The Fayetteville Loop", steps: [["learn", "Finish a SkySchool lesson"], ["give", "Round up a shop purchase to charity"], ["connect", "Say hello in a local circle"]] },
    { title: "Builder's Day", steps: [["create", "Draft something in Dream Studio"], ["earn", "Complete an agent task"], ["govern", "Vote on a proposal"]] },
    { title: "Chess & Karma", steps: [["play", "Play a chess arena game"], ["learn", "Review HOPE coach analysis"], ["give", "Direct tournament charity pool"]] },
    { title: "Dad Mode", steps: [["connect", "Family quest with the kids"], ["learn", "One lesson together"], ["play", "Co-op game, agent teammate allowed"]] },
  ];
  const seed = [...dateIso].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const combo = combos[seed % combos.length]!;
  return {
    title: combo.title,
    steps: combo.steps.map(([step, action]) => ({ step, action, karma: 10 })),
    bonusKarma: 15, // completing the full loop, chosen rewards only
  };
}

export function comboProgress(steps: LoopStep[], completed: LoopStep[]) {
  const done = steps.filter((s) => completed.includes(s)).length;
  return {
    done,
    total: steps.length,
    pct: steps.length ? Math.round((done / steps.length) * 100) : 0,
    loopClosed: done === steps.length,
    note: "Closing the loop earns bonus karma — contribution, never spending.",
  };
}

/** Micro-delights: small, honest, never manipulative. */
export const MICRO_DELIGHTS = [
  { area: "HOPE", delight: "HOPE remembers your chess opening and asks about it (memory consent on)" },
  { area: "SkyChat", delight: "Typing indicator shows a tiny chess knight thinking" },
  { area: "SkyCommunity", delight: "Local circle banner changes with Fayetteville seasons" },
  { area: "SkySchool", delight: "Lesson completion plays a soft wooden chess-piece click" },
  { area: "Shop", delight: "Charity round-up shows the modeled meals counter tick up" },
  { area: "Charity", delight: "Donation journey timeline animates pledge -> match -> impact" },
  { area: "Governance", delight: "Anti-whale weights visualized as balancing chess pieces" },
  { area: "Family", delight: "Family karma pool fills a shared garden illustration" },
  { area: "Agents", delight: "Away-report reads like a team standup, not a log dump" },
  { area: "Identity", delight: "Personhood badge has a subtle holographic sheen" },
] as const;

export function seasonalTouch(input: { month: number; city: string }) {
  const season = input.month >= 3 && input.month <= 5 ? "spring" : input.month >= 6 && input.month <= 8 ? "summer" : input.month >= 9 && input.month <= 11 ? "fall" : "winter";
  const touches: Record<string, string> = {
    spring: `${input.city} spring: garden quests, outdoor chess pins on the living city map`,
    summer: `${input.city} summer: evening live rooms, farmers-market creator pop-ups`,
    fall: `${input.city} fall: Ozark colors theme, back-to-school SkySchool paths`,
    winter: `${input.city} winter: cozy indoor tournaments, charity matching festival`,
  };
  return { season, touch: touches[season]! };
}

/** Accessibility innovations beyond WCAG baseline. */
export function accessibilityProfile(input: {
  reducedMotion: boolean;
  largeText: boolean;
  highContrast: boolean;
  screenReader: boolean;
  captions: boolean;
  oneHanded: boolean;
}) {
  return {
    ...input,
    applied: [
      ...(input.reducedMotion ? ["animations restrained", "no parallax"] : []),
      ...(input.largeText ? ["type scale +25%", "touch targets >=48px"] : []),
      ...(input.highContrast ? ["contrast boosted beyond AA", "focus rings thickened"] : []),
      ...(input.screenReader ? ["semantic landmarks", "live-region announcements for agent actions"] : []),
      ...(input.captions ? ["captions on SkyLive + voice notes transcribed"] : []),
      ...(input.oneHanded ? ["primary actions in thumb zone", "swipe alternatives for every gesture"] : []),
    ],
    note: "Accessibility settings sync across devices and never degrade safety or approvals.",
  };
}

/** Trust moments: show proof at the exact moment doubt appears. */
export function trustMoment(context: "checkout" | "agent-action" | "charity" | "vote" | "message") {
  const moments: Record<string, string> = {
    checkout: "Fee/charity/burn split shown before paying; escrow explained in one line.",
    "agent-action": "Signed receipt + policy decision shown; critical actions ask first.",
    charity: "Hash-linked journey timeline; modeled impact labeled modeled.",
    vote: "Your capped weight shown next to the whale's capped weight.",
    message: "Forward-secret badge + personhood badge on the conversation.",
  };
  return { context, moment: moments[context]! };
}

/** Dad-life touches: present, practical, never guilt mechanics. */
export function dadMode(input: { kidsAges: number[]; minutesAvailable: number }) {
  const youngest = input.kidsAges.length ? Math.min(...input.kidsAges) : null;
  return {
    suggestion:
      input.minutesAvailable <= 10
        ? "10-minute family quest: one SkySchool mini-lesson together."
        : youngest !== null && youngest < 8
          ? "Co-op story quest in Games Arcade, parent controls on."
          : "Chess arena family bracket or Dream Studio project together.",
    streakNote: "Family streaks have grace days; being present beats being perfect.",
    safety: "Kid areas parent-approved, no public kid profiles, family-only messaging.",
  };
}

/** Chess metaphors, tasteful and sparse. */
export function chessMetaphor(context: "streak" | "governance" | "learning" | "agents") {
  const lines: Record<string, string> = {
    streak: "Small moves daily. That's how positions are won.",
    governance: "Every piece counts; no piece counts more than the cap.",
    learning: "Openings are memorized; understanding is earned.",
    agents: "Your agents are pieces with rules — you are still the player.",
  };
  return lines[context]!;
}

/** Personalization with user control (sliders already in technology.ts). */
export function personalizationSummary(input: { interests: string[]; memoryConsent: boolean; recommendationSlidersCustomized: boolean }) {
  return {
    interests: input.interests,
    memory: input.memoryConsent ? "on, export/delete anytime" : "off",
    recommendations: input.recommendationSlidersCustomized ? "your slider settings" : "defaults (adjustable anytime)",
    note: "Personalization is opt-in, explainable, and reversible. No shadow profiles.",
  };
}

/** Agent-assisted workflow templates for the signature trio. */
export const AGENT_WORKFLOWS = [
  { area: "HOPE", workflow: "Morning brief -> 3 quests -> away-report -> tomorrow preview" },
  { area: "SkyCommunity+SkyChat", workflow: "Curator surfaces helpful threads; moderator agent flags, humans decide" },
  { area: "SkySchool", workflow: "Tutor adapts next lesson; coach reviews chess games; certificates issued" },
  { area: "Shop", workflow: "Curator reviews listings; escrow + scam scanner on every order" },
  { area: "Charity", workflow: "Auditor verifies org milestones; journey timeline published" },
] as const;
