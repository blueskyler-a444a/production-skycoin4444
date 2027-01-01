/**
 * Engaging-but-ethical retention + utility for Skycoin4444.
 * Guardrails: no dark patterns, no gambling, no pay-to-win, no punitive
 * streak loss (grace days), leaderboards rank contribution never
 * spending, rewards tie to real utility, notifications respect user
 * controls/quiet hours/caps, credit spending has caps + cooldowns.
 * Simulated/testnet credits only.
 */

export type QuestKind = "learning" | "charity" | "marketplace" | "agent-task" | "social";
export type Quest = { id: string; kind: QuestKind; title: string; rewardCredits: number; target: number };

export const QUEST_POOL: Quest[] = [
  { id: "school-quiz", kind: "learning", title: "Pass a Sky School quiz", rewardCredits: 10, target: 1 },
  { id: "hope-brief", kind: "learning", title: "Read your HOPE daily brief", rewardCredits: 2, target: 1 },
  { id: "charity-pledge", kind: "charity", title: "Make a modeled charity pledge", rewardCredits: 8, target: 1 },
  { id: "market-review", kind: "marketplace", title: "Review a marketplace listing", rewardCredits: 5, target: 2 },
  { id: "agent-task", kind: "agent-task", title: "Complete an agent task", rewardCredits: 12, target: 1 },
  { id: "welcome-newcomer", kind: "social", title: "Welcome a newcomer", rewardCredits: 6, target: 1 },
  { id: "paper-recap", kind: "learning", title: "Review a paper-trading recap", rewardCredits: 4, target: 1 },
  { id: "coop-contribute", kind: "social", title: "Contribute to the co-op goal", rewardCredits: 8, target: 1 },
];

/** Deterministic daily quest set (same for everyone that day: fair). */
export function dailyQuests(dateIso: string, count = 3): Quest[] {
  let state = 0;
  for (const ch of dateIso) state = (state * 31 + ch.charCodeAt(0)) >>> 0;
  state = state || 1;
  const pool = [...QUEST_POOL];
  const picked: Quest[] = [];
  while (picked.length < Math.min(count, pool.length)) {
    state = (state * 1664525 + 1013904223) >>> 0;
    picked.push(pool.splice(state % pool.length, 1)[0]!);
  }
  return picked;
}

export type QuestProgress = { questId: string; progress: number; completed: boolean; rewardClaimed: boolean };

export class QuestBoard {
  private progress = new Map<string, QuestProgress>();
  constructor(private quests: Quest[]) {}
  advance(questId: string, amount = 1): QuestProgress {
    const quest = this.quests.find((q) => q.id === questId);
    if (!quest) throw new Error(`Unknown quest ${questId}`);
    const record = this.progress.get(questId) ?? { questId, progress: 0, completed: false, rewardClaimed: false };
    record.progress = Math.min(quest.target, record.progress + amount);
    record.completed = record.progress >= quest.target;
    this.progress.set(questId, record);
    return record;
  }
  claim(questId: string): number {
    const quest = this.quests.find((q) => q.id === questId);
    const record = this.progress.get(questId);
    if (!quest || !record?.completed || record.rewardClaimed) return 0;
    record.rewardClaimed = true;
    return quest.rewardCredits;
  }
  completionPct(): number {
    if (!this.quests.length) return 0;
    return Math.round((this.quests.filter((q) => this.progress.get(q.id)?.completed).length / this.quests.length) * 100);
  }
}

/** Streaks with weekly grace day: one missed day never wipes progress. */
export class GraceStreak {
  private lastDay: string | null = null;
  private graceLeft = 1;
  private graceWeek: string | null = null;
  streak = 0;
  recordActivity(dateIso: string): { streak: number; usedGrace: boolean } {
    const day = dateIso.slice(0, 10);
    const week = day.slice(0, 7) + "-w" + Math.ceil(Number(day.slice(8, 10)) / 7);
    if (this.graceWeek !== week) {
      this.graceWeek = week;
      this.graceLeft = 1;
    }
    if (this.lastDay === day) return { streak: this.streak, usedGrace: false };
    if (!this.lastDay) {
      this.streak = 1;
      this.lastDay = day;
      return { streak: this.streak, usedGrace: false };
    }
    const gapDays = Math.round((Date.parse(day) - Date.parse(this.lastDay)) / 86_400_000);
    let usedGrace = false;
    if (gapDays === 1) this.streak += 1;
    else if (gapDays === 2 && this.graceLeft > 0) {
      this.graceLeft -= 1;
      this.streak += 1;
      usedGrace = true;
    } else if (gapDays > 0) this.streak = 1;
    this.lastDay = day;
    return { streak: this.streak, usedGrace };
  }
}

export type Contribution = { userId: string; learning: number; charity: number; marketplace: number; agentTasks: number; social: number; spending: number };

/** Leaderboard by contribution. Spending deliberately excluded. */
export function contributionLeaderboard(entries: Contribution[]): Array<{ userId: string; score: number }> {
  return entries
    .map((e) => ({ userId: e.userId, score: e.learning * 3 + e.charity * 3 + e.marketplace * 2 + e.agentTasks * 2 + e.social }))
    .sort((a, b) => b.score - a.score);
}

export const BADGES = [
  { id: "first-quest", label: "First Quest", metric: "quests", threshold: 1 },
  { id: "week-streak", label: "Week of Showing Up", metric: "streak", threshold: 7 },
  { id: "charity-champion", label: "Charity Champion", metric: "charity", threshold: 10 },
  { id: "scholar", label: "Sky Scholar", metric: "learning", threshold: 25 },
  { id: "agent-whisperer", label: "Agent Whisperer", metric: "agentTasks", threshold: 10 },
] as const;

export function earnedBadges(metrics: Record<string, number>): string[] {
  return BADGES.filter((b) => (metrics[b.metric] ?? 0) >= b.threshold).map((b) => b.id);
}

export type SeasonalEvent = { id: string; name: string; startsOn: string; endsOn: string; rewardMultiplier: number };

export function activeEvent(events: SeasonalEvent[], dateIso: string): SeasonalEvent | null {
  const day = dateIso.slice(0, 10);
  return events.find((e) => day >= e.startsOn && day <= e.endsOn) ?? null;
}

export class CoopGoal {
  contributed = 0;
  constructor(readonly target: number, readonly label: string) {}
  contribute(amount: number): { total: number; pct: number; reached: boolean } {
    if (!(amount > 0)) throw new Error("Contribution must be positive.");
    this.contributed += amount;
    return { total: this.contributed, pct: Math.min(100, Math.round((this.contributed / this.target) * 100)), reached: this.contributed >= this.target };
  }
}

export type NotificationPrefs = {
  enabled: boolean;
  categories: Record<string, boolean>;
  quietStartHour: number;
  quietEndHour: number;
  maxPerDay: number;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  categories: { quests: true, charity: true, marketplace: true, agents: true },
  quietStartHour: 22,
  quietEndHour: 8,
  maxPerDay: 5,
};

export function shouldNotify(prefs: NotificationPrefs, category: string, localHour: number, sentToday: number): boolean {
  if (!prefs.enabled || prefs.categories[category] === false) return false;
  if (sentToday >= prefs.maxPerDay) return false;
  const { quietStartHour: start, quietEndHour: end } = prefs;
  const inQuiet = start <= end ? localHour >= start && localHour < end : localHour >= start || localHour < end;
  return !inQuiet;
}

/** Spending caps + cooldown: anti-dark-pattern guardrail for credits. */
export class SpendGuard {
  private spentToday = 0;
  private day: string | null = null;
  private lastSpendAt = 0;
  constructor(private dailyCap: number, private cooldownMs: number) {}
  trySpend(amount: number, nowMs: number): { ok: boolean; reason?: string } {
    const day = new Date(nowMs).toISOString().slice(0, 10);
    if (this.day !== day) {
      this.day = day;
      this.spentToday = 0;
    }
    if (!(amount > 0)) return { ok: false, reason: "Amount must be positive." };
    if (this.spentToday + amount > this.dailyCap) return { ok: false, reason: `Daily spending cap of ${this.dailyCap} credits reached.` };
    if (this.lastSpendAt && nowMs - this.lastSpendAt < this.cooldownMs) return { ok: false, reason: "Cooldown between spends is active." };
    this.spentToday += amount;
    this.lastSpendAt = nowMs;
    return { ok: true };
  }
}

export function hopeDailyBrief(input: { name: string; quests: Quest[]; streak: number; coopPct: number; eventName?: string | null }): string {
  const lines = [
    `Morning, ${input.name}. You're on a ${input.streak}-day streak (grace days have your back).`,
    `Today's quests: ${input.quests.map((q) => q.title).join("; ")}.`,
    `Co-op goal is ${input.coopPct}% there — every contribution counts the same.`,
  ];
  if (input.eventName) lines.push(`Seasonal event running: ${input.eventName}.`);
  lines.push("— HOPE Concierge (AI agent)");
  return lines.join(" ");
}

export type EcosystemItem = { id: string; kind: string; title: string; body: string };

export function searchEcosystem(items: EcosystemItem[], query: string): EcosystemItem[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return items
    .map((item) => {
      const haystack = `${item.title} ${item.body} ${item.kind}`.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? (item.title.toLowerCase().includes(term) ? 2 : 1) : 0), 0);
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}

export function personalDashboard(input: { questsDone: number; questsTotal: number; streak: number; badges: string[]; credits: number; contributionScore: number }) {
  return {
    ...input,
    questPct: input.questsTotal ? Math.round((input.questsDone / input.questsTotal) * 100) : 0,
    nextBadgeHint: BADGES.find((b) => !input.badges.includes(b.id))?.label ?? "All badges earned",
  };
}

/** Privacy-preserving analytics: aggregates only, small groups suppressed. */
export function aggregateAnalytics(events: Array<{ cohort: string; value: number }>, kAnonymity = 5): Record<string, { count: number; total: number } | "suppressed"> {
  const groups = new Map<string, { count: number; total: number }>();
  for (const event of events) {
    const group = groups.get(event.cohort) ?? { count: 0, total: 0 };
    group.count += 1;
    group.total += event.value;
    groups.set(event.cohort, group);
  }
  const out: Record<string, { count: number; total: number } | "suppressed"> = {};
  for (const [cohort, group] of groups) out[cohort] = group.count >= kAnonymity ? group : "suppressed";
  return out;
}

/** Autonomous treasury policy simulation: compare fee-split policies. */
export function simulateTreasuryPolicy(input: { dailyVolume: number; days: number; feePct: number; charityShareOfFee: number; burnShareOfFee: number }): { treasury: number; charity: number; burned: number } {
  const fees = input.dailyVolume * input.days * input.feePct;
  const charity = fees * input.charityShareOfFee;
  const burned = fees * input.burnShareOfFee;
  return { treasury: fees - charity - burned, charity, burned };
}
