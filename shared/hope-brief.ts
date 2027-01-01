/**
 * HOPE daily brief + agent away-report + deepened living launch.
 * Simulation/testnet only. Natural, non-robotic voice: phrasing rotates by
 * day-seed and context, never identical day after day. Agents are always
 * disclosed "(AI agent)"; routine work runs within caps, critical actions
 * wait for human approval. No gambling, pumping, fake engagement, mainnet,
 * payments, or custody — false by construction.
 */
export const HOPE_BRIEF_GUARDRAILS = {
  trustLabel: "simulation" as const,
  testnetOnly: true,
  gambling: false,
  pumping: false,
  fakeEngagement: false,
  mainnet: false,
  payments: false,
  custody: false,
  promisedReturns: false,
};

export interface BriefProfile {
  name?: string;
  city?: string;
  goal?: string;
  interests?: string[];
  /** 0-23 local hour, for a human greeting. */
  hour?: number;
  /** Day seed (e.g. day of year) so wording rotates naturally. */
  daySeed?: number;
  karma?: number;
  streakDays?: number;
  graceDayAvailable?: boolean;
}

const OPENERS = [
  "Morning, {name}. Coffee first, then we build.",
  "Hey {name} — good to see you back in {city}.",
  "{name}, here's your day at a glance. No noise, just the good stuff.",
  "Welcome back, {name}. Your ecosystem kept breathing while you were away.",
  "Alright {name}, let's make today count — small steps, real momentum.",
];
const CLOSERS = [
  "One good move at a time. You've got this.",
  "Show up today, that's the whole secret.",
  "Build good things, be present, connect. Same mission.",
  "Chess rules apply: patience, then the strong move.",
  "Proud of the consistency. Let's keep it rolling.",
];

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(Math.floor(seed)) % arr.length];
}
function fill(s: string, p: Required<Pick<BriefProfile, "name" | "city">>): string {
  return s.replaceAll("{name}", p.name).replaceAll("{city}", p.city);
}
function greeting(hour: number): string {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 22) return "Good evening";
  return "Winding down";
}

export interface DailyQuest { id: string; title: string; why: string; karma: number; minutes: number; area: string }

export function dailyQuests(profile: BriefProfile = {}): DailyQuest[] {
  const interests = (profile.interests ?? []).map((i) => i.toLowerCase());
  const seed = profile.daySeed ?? 1;
  const pool: DailyQuest[] = [
    { id: "welcome-newcomer", title: "Welcome one newcomer in SkyCommunity", why: "New people stay when a real person says hello first.", karma: 10, minutes: 2, area: "SkyCommunity" },
    { id: "learn-ten", title: "Ten minutes in SkySchool", why: "Learning that earns — progress you can feel.", karma: 15, minutes: 10, area: "SkySchool" },
    { id: "chess-puzzle", title: "Solve today's chess puzzle", why: "Patience training, HOPE coach included.", karma: 10, minutes: 5, area: "SkyGaming" },
    { id: "local-spotlight", title: "Spotlight a Fayetteville local business", why: "Local roots are our unfair advantage.", karma: 15, minutes: 3, area: "Events & Local" },
    { id: "charity-check", title: "Check the charity ledger and give if moved", why: "See exactly where giving goes. Always transparent.", karma: 10, minutes: 2, area: "Charity" },
    { id: "creator-drop", title: "Publish or remix one creator piece", why: "Creators make the ecosystem worth visiting.", karma: 20, minutes: 15, area: "Creator Studio" },
    { id: "agent-review", title: "Review one agent receipt", why: "Trust, verified — not assumed.", karma: 5, minutes: 2, area: "Agents" },
  ];
  const boosted = pool.filter((q) => interests.some((i) => q.area.toLowerCase().includes(i) || q.title.toLowerCase().includes(i)));
  const rest = pool.filter((q) => !boosted.includes(q));
  const rotated = [...rest.slice(seed % rest.length), ...rest.slice(0, seed % rest.length)];
  return [...boosted, ...rotated].slice(0, 3);
}

export function hopeDailyBrief(profile: BriefProfile = {}) {
  const name = profile.name?.trim() || "Skyler";
  const city = profile.city?.trim() || "Fayetteville";
  const goal = profile.goal?.trim() || "build good things";
  const hour = Math.min(23, Math.max(0, profile.hour ?? 9));
  const seed = profile.daySeed ?? 1;
  const quests = dailyQuests(profile);
  const streak = Math.max(0, profile.streakDays ?? 0);
  return {
    trustLabel: "simulation" as const,
    greeting: `${greeting(hour)}, ${name}`,
    opener: fill(pick(OPENERS, seed), { name, city }),
    goalLine: `Your north star: ${goal}. Today's quests move it one honest step.`,
    streakLine: streak > 0
      ? `${streak}-day streak${profile.graceDayAvailable ? " — and a grace day in your pocket if life happens. No punishment, ever." : "."}`
      : "Today's a perfect day one. Grace days exist, streaks never punish.",
    quests,
    communityHighlight: pick([
      "SkyCommunity: a newcomer asked about chess meetups — your hello would land well.",
      "SkyChat: the builders room is trading AI workflow tips this morning.",
      "Fayetteville map: Dickson Street spotlights are heating up.",
      "Creator Studio: a Dream Studio remix is climbing the shelves.",
    ], seed + 2),
    charityLine: pick([
      "Charity ledger is public as always — matching pool is open today.",
      "HOPE Impact: yesterday's giving is fully receipted in the ledger.",
      "Co-op charity goal is close. Small gives, visible impact.",
    ], seed + 3),
    nextBestAction: { label: quests[0].title, area: quests[0].area, minutes: quests[0].minutes, karma: quests[0].karma },
    closer: pick(CLOSERS, seed + 1),
    karma: Math.max(0, profile.karma ?? 0),
  };
}

export interface AgentAwayEntry {
  agent: string; // always disclosed
  did: string;
  learned: string;
  earnedCredits: number; // simulated utility credits only
  receiptId: string;
  withinCap: boolean;
}
export interface ApprovalNeeded {
  id: string; agent: string; action: string; reason: string; credits: number; critical: true;
}

function receipt(seedText: string): string {
  let h = 2166136261;
  for (const ch of seedText) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return `rcpt_${(h >>> 0).toString(16).padStart(8, "0")}`;
}

export interface AwayReportInput {
  hoursAway?: number;
  dailyCapCredits?: number;
  killSwitchOn?: boolean;
  daySeed?: number;
}

export function agentAwayReport(input: AwayReportInput = {}) {
  const cap = Math.max(0, input.dailyCapCredits ?? 500);
  const seed = input.daySeed ?? 1;
  const killed = Boolean(input.killSwitchOn);
  const raw: Array<Omit<AgentAwayEntry, "agent" | "receiptId" | "withinCap"> & { name: string }> = [
    { name: "HOPE concierge", did: "Drafted your morning brief and queued three quests", learned: "You engage most before 10am — briefs now land earlier", earnedCredits: 0 },
    { name: "Marketplace curator", did: "Re-shelved the shop front door by yesterday's browsing", learned: "Chess and creator items convert best for newcomers", earnedCredits: 42 },
    { name: "Sky School tutor", did: "Built today's adaptive lesson from your last quiz", learned: "Short lessons beat long ones for your schedule", earnedCredits: 18 },
    { name: "Charity auditor", did: "Reconciled the public giving ledger, zero discrepancies", learned: "Matching-pool days double small gives", earnedCredits: 0 },
    { name: "Paper-trading analyst", did: "Ran momentum strategy in simulation, explained every signal", learned: "Volatility filter vetoed two weak entries — good calls", earnedCredits: 0 },
    { name: "Moderation assistant", did: "Welcomed newcomers, flagged one spam post for human review", learned: "Personhood badges cut drive-by spam sharply", earnedCredits: 6 },
  ];
  let spent = 0;
  const entries: AgentAwayEntry[] = raw.map((e, i) => {
    const earned = killed ? 0 : e.earnedCredits;
    spent += earned;
    return {
      agent: `${e.name} (AI agent)`,
      did: killed ? "Paused by kill switch — no actions taken" : e.did,
      learned: e.learned,
      earnedCredits: earned,
      receiptId: receipt(`${e.name}:${seed}:${i}`),
      withinCap: spent <= cap,
    };
  });
  const approvalsNeeded: ApprovalNeeded[] = killed ? [] : [
    { id: "appr_treasury_match", agent: "Charity auditor (AI agent)", action: "Release charity matching above routine cap", reason: "Over-threshold money movement is always human-approved", credits: cap + 250, critical: true },
    { id: "appr_public_post", agent: "HOPE concierge (AI agent)", action: "Publish a public launch update in your voice", reason: "Out-of-scope public posts need your exact approval", credits: 0, critical: true },
  ];
  return {
    trustLabel: "simulation" as const,
    headline: killed
      ? "Agents paused. Kill switch is on — nothing ran while you were away."
      : `While you were away (${Math.max(0, input.hoursAway ?? 8)}h), your agents kept the lights warm.`,
    entries,
    approvalsNeeded,
    totals: {
      earnedCredits: entries.reduce((s, e) => s + e.earnedCredits, 0),
      dailyCapCredits: cap,
      capRespected: entries.every((e) => e.withinCap),
      receipts: entries.length,
    },
    killSwitch: { on: killed, scope: "per-agent + global", note: "One tap pauses everything. Routine within caps, critical always yours." },
  };
}

/** Validate a proposed agent action against autonomy policy. */
export function validateAgentAction(a: {
  credits: number; dailyCapCredits: number; critical?: boolean; humanApproved?: boolean;
  mainnet?: boolean; realMoney?: boolean; killSwitchOn?: boolean;
}): string[] {
  const errors: string[] = [];
  if (a.killSwitchOn) errors.push("kill switch is on");
  if (a.mainnet) errors.push("mainnet is gated");
  if (a.realMoney) errors.push("real money is disabled; simulated credits only");
  if (!Number.isFinite(a.credits) || a.credits < 0) errors.push("credits must be a non-negative number");
  if (a.credits > a.dailyCapCredits && !a.humanApproved) errors.push("over daily cap requires human approval");
  if (a.critical && !a.humanApproved) errors.push("critical action requires human approval");
  return errors;
}

/** Deepened living launch: brief + away-report + first-move timeline in one. */
export function livingLaunchDay(profile: BriefProfile = {}, away: AwayReportInput = {}) {
  const brief = hopeDailyBrief(profile);
  const report = agentAwayReport({ daySeed: profile.daySeed, ...away });
  return {
    trustLabel: "simulation" as const,
    brief,
    awayReport: report,
    timeline: [
      { at: "0:00", beat: brief.greeting, detail: brief.opener },
      { at: "0:15", beat: "Agents report in", detail: report.headline },
      { at: "0:35", beat: "Approvals, if any", detail: report.approvalsNeeded.length ? `${report.approvalsNeeded.length} critical item(s) waiting on you — nothing auto-approved.` : "Nothing critical waiting. Smooth sailing." },
      { at: "0:50", beat: "Your first move", detail: `${brief.nextBestAction.label} (${brief.nextBestAction.minutes} min, +${brief.nextBestAction.karma} karma)` },
      { at: "1:00", beat: "Into the ecosystem", detail: brief.closer },
    ],
    guardrails: HOPE_BRIEF_GUARDRAILS,
  };
}

export function hopeBriefAudit(): string[] {
  const errors: string[] = [];
  const brief = hopeDailyBrief({ name: "Skyler", daySeed: 3, streakDays: 4, graceDayAvailable: true });
  if (brief.quests.length !== 3) errors.push("brief must carry exactly 3 quests");
  if (!brief.nextBestAction.label) errors.push("brief needs a next best action");
  const report = agentAwayReport({ daySeed: 3 });
  if (!report.entries.every((e) => e.agent.includes("(AI agent)"))) errors.push("every agent must be disclosed");
  if (!report.totals.capRespected) errors.push("away-report must respect caps");
  if (!report.approvalsNeeded.every((a) => a.critical)) errors.push("approvals queue is critical-only");
  const killed = agentAwayReport({ killSwitchOn: true });
  if (killed.totals.earnedCredits !== 0 || killed.approvalsNeeded.length !== 0) errors.push("kill switch must halt earning and approvals");
  if (validateAgentAction({ credits: 10, dailyCapCredits: 500 }).length) errors.push("routine within-cap action should pass");
  if (!validateAgentAction({ credits: 9999, dailyCapCredits: 500 }).length) errors.push("over-cap must be rejected");
  if (!validateAgentAction({ credits: 0, dailyCapCredits: 500, mainnet: true }).length) errors.push("mainnet must be rejected");
  const day = livingLaunchDay({ daySeed: 3 });
  if (day.timeline.length !== 5) errors.push("launch day timeline must have 5 beats");
  // Voice must rotate, not robot-repeat.
  const openers = new Set([1, 2, 3, 4, 5].map((s) => hopeDailyBrief({ daySeed: s }).opener));
  if (openers.size < 4) errors.push("brief voice must rotate across days");
  return errors;
}
