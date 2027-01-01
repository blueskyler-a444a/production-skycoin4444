/**
 * Outside-box upgrades, as DEPTH within existing locked areas
 * (SCOPE_LOCK.md change control: no new areas without Skyler approval;
 * these deepen Games Arcade, HOPE, Events/Local, Family, Identity,
 * Creator Studio, Agents, and the design system).
 *
 * Zero gambling. Simulated/testnet credits only. Digital twin and
 * agent companions are private by default; HOPE-to-HOPE negotiation
 * always ends at human approval.
 */

/* SkyGaming universe (depth in Games Arcade + SkySchool + SkyLive) */

export function chessCoachAnalysis(input: { moves: number; blunders: number; inaccuracies: number; bestMovePct: number }) {
  const accuracy = Math.max(0, Math.min(100, Math.round(input.bestMovePct - input.blunders * 4 - input.inaccuracies * 1.5)));
  return {
    accuracyPct: accuracy,
    coachNote:
      input.blunders >= 3
        ? "HOPE coach: slow down on tactical shots — review the blunder positions together in SkySchool."
        : input.inaccuracies >= 5
          ? "HOPE coach: solid game; tighten endgame technique with a 10-minute lesson."
          : "HOPE coach: clean game. Ready for a stronger opponent?",
    karmaEarned: Math.min(25, 5 + Math.floor(accuracy / 10)),
    replayId: `replay:chess:${input.moves}:${accuracy}`,
    spectating: "SkyLive spectating available with player consent; chat moderated.",
  };
}

export function skillMatchmaking(players: Array<{ userId: string; rating: number }>, maxGap = 200) {
  const sorted = [...players].sort((a, b) => a.rating - b.rating);
  const pairs: Array<{ a: string; b: string; ratingGap: number }> = [];
  const used = new Set<string>();
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    if (used.has(a.userId)) continue;
    const b = sorted.slice(i + 1).find((c) => !used.has(c.userId) && Math.abs(c.rating - a.rating) <= maxGap);
    if (b) {
      pairs.push({ a: a.userId, b: b.userId, ratingGap: Math.abs(b.rating - a.rating) });
      used.add(a.userId);
      used.add(b.userId);
    }
  }
  return { pairs, waiting: sorted.filter((p) => !used.has(p.userId)).map((p) => p.userId) };
}

export function seasonalTournament(input: { name: string; entrants: number; charityPoolCredits: number }) {
  return {
    name: input.name,
    entrants: Math.max(0, input.entrants),
    prizes: "karma, badges, rare cosmetic collectibles, and charity pool directed by winners",
    charityPoolCredits: Math.max(0, input.charityPoolCredits),
    gambling: "zero — no entry stakes, no cash-out, no chance-based prizes",
    creatorGames: "Creator-made games list in the shop; revenue share in simulated credits.",
    coOp: "Co-op quests allow labeled agent teammates inside policy caps.",
  };
}

/* Digital twin + HOPE-to-HOPE negotiation (depth in HOPE + Identity) */

export type DigitalTwin = {
  userId: string;
  goals: string[];
  skills: string[];
  busyHours: number[]; // local hours 0-23, private
  shareWithHopeNegotiation: boolean;
};

export function twinSummary(twin: DigitalTwin) {
  return {
    userId: twin.userId,
    goals: twin.goals,
    skills: twin.skills,
    privacy: "Twin model is private by default; only approved summaries leave the device layer.",
    negotiationEnabled: twin.shareWithHopeNegotiation,
  };
}

export function hopeToHopeNegotiation(input: {
  topic: "scheduling" | "service" | "study-group";
  twinA: DigitalTwin;
  twinB: DigitalTwin;
  proposedHour: number;
}) {
  const bothConsent = input.twinA.shareWithHopeNegotiation && input.twinB.shareWithHopeNegotiation;
  const conflict = input.twinA.busyHours.includes(input.proposedHour) || input.twinB.busyHours.includes(input.proposedHour);
  return {
    topic: input.topic,
    proposedHour: input.proposedHour,
    status: !bothConsent ? "blocked-no-consent" : conflict ? "counter-propose" : "ready-for-human-approval",
    requiresHumanApproval: true,
    disclosure: "Both HOPEs labeled as AI agents; no agreement binds until both humans approve.",
  };
}

/* Living city map (depth in Events & Local) */

export type CityPin = { id: string; kind: "event" | "service" | "chess" | "charity" | "creator-pop-up"; title: string; neighborhood: string; startsAt: number; karmaOnCheckIn: number };

export function livingCityMap(pins: CityPin[], now: number) {
  const upcoming = pins.filter((p) => p.startsAt >= now - 3600000).sort((a, b) => a.startsAt - b.startsAt);
  return {
    city: "Fayetteville, Arkansas",
    pins: upcoming,
    liveNow: upcoming.filter((p) => p.startsAt <= now).length,
    checkInNote: "Personhood check-in earns karma; exact live location is never broadcast.",
  };
}

/* Time capsule & legacy (depth in Family & Kids + Identity) */

export type TimeCapsule = { id: string; authorId: string; title: string; unlockAt: number; recipients: string[]; sealed: boolean };

export function capsuleStatus(capsule: TimeCapsule, now: number, requesterId: string) {
  const isRecipient = capsule.recipients.includes(requesterId) || capsule.authorId === requesterId;
  return {
    id: capsule.id,
    title: capsule.title,
    unlocked: now >= capsule.unlockAt,
    canOpen: isRecipient && now >= capsule.unlockAt,
    note: "Milestone letters and family vault memories; verified recipients only, sealed until unlock.",
  };
}

/* Dream studio (depth in Creator Studio + Shop) */

export function dreamStudioDraft(input: { kind: "app" | "course" | "game" | "business"; description: string }) {
  const title = input.description.trim().split(/\s+/).slice(0, 6).join(" ") || "Untitled dream";
  return {
    kind: input.kind,
    workingTitle: title,
    agentDraftSteps: [
      "HOPE clarifies audience and goal (human approves)",
      "Specialist agents draft outline/prototype (labeled, audited)",
      "Creator reviews, edits, sets price in simulated credits",
      "List in shop with trust label: simulation/beta as applicable",
    ],
    ownership: "Creator owns the work; platform share per business model; no IP claims by agents.",
  };
}

/* Reputation passport (depth in Identity & ZK) */

export function reputationPassport(input: { userId: string; score01: number; personhoodTier: string; badges: string[] }) {
  const band = input.score01 >= 0.9 ? "pillar" : input.score01 >= 0.7 ? "trusted" : input.score01 >= 0.45 ? "building" : "new";
  return {
    userId: input.userId,
    band,
    personhoodTier: input.personhoodTier,
    badges: input.badges,
    proof: "Selectively disclosable commitment proof of band (ZK upgrade path phase 1+ for circuit proofs).",
    portability: "Exportable manifest; other instances can verify without seeing raw history.",
  };
}

/* Ambient mode (depth in design system) */

export function ambientMode(input: { localHour: number; season: "spring" | "summer" | "fall" | "winter"; weather: "clear" | "rain" | "snow" | "storm"; reducedMotion: boolean }) {
  const night = input.localHour >= 21 || input.localHour < 6;
  return {
    theme: night ? "midnight" : "deep-navy",
    accent: input.season === "fall" ? "#F59E0B" : input.season === "winter" ? "#38BDF8" : input.season === "spring" ? "#22C55E" : "#2E7CF6",
    motion: input.reducedMotion || night ? "restrained" : "smooth",
    sound: night ? "off-by-default" : "subtle-opt-in",
    haptics: "completion-only",
    weatherNote: input.weather === "storm" ? "Storm mode: local event pins show safety notices first." : null,
  };
}

/* Agent companions (depth in Agents + HOPE) */

export type AgentCompanion = { id: string; name: string; personality: string; memoryConsent: boolean; memories: string[] };

export function companionReply(companion: AgentCompanion, userText: string) {
  return {
    companion: `${companion.name} (AI agent)`,
    personality: companion.personality,
    reply: `(${companion.personality}) Noted: ${userText.slice(0, 120)}`,
    remembered: companion.memoryConsent,
    memoryNote: companion.memoryConsent
      ? "Memory on with consent; export/delete anytime."
      : "Memory off; nothing stored beyond this conversation.",
    boundaries: "Companions never impersonate real people, never manipulate, and escalate to humans for consequential actions.",
  };
}
