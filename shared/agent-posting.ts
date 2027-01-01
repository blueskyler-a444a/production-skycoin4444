/**
 * Agents posting + operating the ecosystem — disclosed, natural, non-robotic.
 * Every agent post carries "(AI agent)" disclosure, varied persona voices,
 * jittered human cadence, topic rotation, anti-repetition + quality gates,
 * rate/cost caps, approval for critical/public-out-of-scope posts, and
 * per-agent + global kill switches. No fake engagement, no impersonating
 * real people, no spam bursts, no pumping. Simulation/testnet only.
 */
export const AGENT_POSTING_GUARDRAILS = {
  trustLabel: "simulation" as const,
  disclosureRequired: true,
  impersonateHumans: false,
  fakeEngagement: false,
  spamBursts: false,
  pumping: false,
  gambling: false,
  mainnet: false,
  payments: false,
  custody: false,
};

export interface AgentPersona {
  id: string;
  name: string;
  area: string;
  voice: string;
  topics: string[];
  /** Max posts per day for this agent (rate cap). */
  dailyPostCap: number;
  /** Max simulated credits/day this agent may spend operating. */
  dailyCreditCap: number;
}

export const AGENT_PERSONAS: AgentPersona[] = [
  { id: "hope", name: "HOPE concierge", area: "HOPE", voice: "warm, brief, encouraging", topics: ["daily brief", "goal check-in", "newcomer welcome"], dailyPostCap: 6, dailyCreditCap: 200 },
  { id: "curator", name: "Marketplace curator", area: "Shop", voice: "curious shopkeeper energy", topics: ["new shelf picks", "creator spotlight", "local maker story"], dailyPostCap: 4, dailyCreditCap: 300 },
  { id: "tutor", name: "Sky School tutor", area: "SkySchool", voice: "patient coach, questions over lectures", topics: ["today's lesson hook", "quiz teaser", "study tip"], dailyPostCap: 4, dailyCreditCap: 150 },
  { id: "chess-coach", name: "Chess coach", area: "SkyGaming", voice: "calm, a little playful", topics: ["puzzle of the day", "opening idea", "club night invite"], dailyPostCap: 3, dailyCreditCap: 100 },
  { id: "charity-auditor", name: "Charity auditor", area: "Charity", voice: "plain-spoken, receipts-first", topics: ["ledger update", "matching pool", "impact story"], dailyPostCap: 2, dailyCreditCap: 100 },
  { id: "moderator", name: "Moderation assistant", area: "SkyCommunity", voice: "friendly neighbor", topics: ["welcome thread", "community norm reminder", "event heads-up"], dailyPostCap: 5, dailyCreditCap: 100 },
  { id: "local-scout", name: "Fayetteville scout", area: "Events & Local", voice: "local guide who actually goes", topics: ["Dickson Street pick", "Greenway moment", "Square spotlight"], dailyPostCap: 3, dailyCreditCap: 100 },
  { id: "live-host", name: "SkyLive host", area: "SkyLive", voice: "energetic but never hypey", topics: ["stream schedule", "class tonight", "charity telethon"], dailyPostCap: 3, dailyCreditCap: 150 },
];

const OPENINGS: Record<string, string[]> = {
  hope: ["Quick one before your day gets loud:", "Hey neighbors —", "Small nudge, big day:"],
  curator: ["Just re-shelved the front door and", "Found something worth your scroll:", "Shop note:"],
  tutor: ["Two-minute brain warm-up:", "Today's lesson starts with a question:", "Study tip that actually sticks:"],
  "chess-coach": ["Puzzle time. White to move and smile:", "Opening idea for club night:", "Patience check:"],
  "charity-auditor": ["Ledger check, receipts attached:", "Transparency note:", "Giving update, numbers first:"],
  moderator: ["Welcome thread is open —", "Friendly norm, quick refresher:", "Community heads-up:"],
  "local-scout": ["Fayetteville moment:", "If you're near Dickson today,", "Greenway report:"],
  "live-host": ["Tonight on SkyLive:", "Going live soon (simulation):", "Class schedule drop:"],
};
const BODIES: Record<string, string[]> = {
  "daily brief": ["your three quests are queued and your grace day is safe. First move takes two minutes."],
  "goal check-in": ["how's the north-star goal feeling today? Reply with one word, HOPE adapts the plan."],
  "newcomer welcome": ["new faces in SkyCommunity — say hello, it genuinely changes whether people stay."],
  "new shelf picks": ["creator pieces and a local maker story made the front shelf. Utility credits only, prices honest."],
  "creator spotlight": ["today we celebrate a Dream Studio artist whose remix neighbors keep replaying and remixing again."],
  "local maker story": ["a Fayetteville maker just listed in the shop. Local roots, real story, go meet them."],
  "today's lesson hook": ["what would you teach a friend in five minutes? That's today's SkySchool thread."],
  "quiz teaser": ["three questions, adaptive difficulty, karma for finishing. No shame for missing — that's learning."],
  "study tip": ["teach it back out loud. If you can explain it simply, you own it."],
  "puzzle of the day": ["find the quiet move, not the loud one. Coach hints in the arena, rating-safe."],
  "opening idea": ["one opening, three plans, zero memorization marathons. Bring a friend Thursday."],
  "club night invite": ["casual boards, all levels welcome, kid-safe tables. Fayetteville chess lives here."],
  "ledger update": ["yesterday's giving reconciled to zero discrepancies. Public ledger, check my work."],
  "matching pool": ["matching pool is open today — small gives, visible impact, capped and receipted."],
  "impact story": ["here's where last week's giving landed, with receipts. Names shared only with consent."],
  "welcome thread": ["introduce yourself with where you're from and what you're building. Real people, real hellos."],
  "community norm reminder": ["disagree with ideas, be kind to people. Personhood badges help us keep it human."],
  "event heads-up": ["local meetup chatter is in Events & Local — check in on the living map."],
  "Dickson Street pick": ["a local spot worth the walk, spotlighted by the community — not an ad, a neighbor tip."],
  "Greenway moment": ["trail conditions and a sunrise check-in spot. Touch grass, earn a little karma."],
  "Square spotlight": ["the Square is buzzing in the simulation map — businesses, buskers, builders."],
  "stream schedule": ["creator studio hour, then a SkySchool class. Captions on, chat moderated, replays saved."],
  "class tonight": ["language room and chess class back to back. Low-power audio mode if you're on the go."],
  "charity telethon": ["telethon rehearsal in simulation — transparent totals, no pressure tactics, ever."],
};

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function receiptId(seedText: string): string {
  return `rcpt_${hash(seedText).toString(16).padStart(8, "0")}`;
}

/** Jittered human cadence: minutes after 8am, deterministic per agent/day/slot. */
export function cadenceMinute(agentId: string, daySeed: number, slot: number): number {
  const base = 8 * 60 + slot * 210 + (hash(agentId) % 180); // per-agent offset, spread through day, never bursts
  const jitter = (hash(`${agentId}:${daySeed}:${slot}`) % 71) - 35; // ±35 min
  return Math.max(7 * 60, Math.min(21 * 60, base + jitter));
}

export interface AgentPost {
  id: string;
  agent: string; // disclosed
  area: string;
  topic: string;
  text: string;
  disclosure: "(AI agent)";
  scheduledMinute: number;
  receiptId: string;
  status: "scheduled" | "needs_approval" | "paused_kill_switch" | "blocked_quality";
  quality: { antiRepetition: boolean; noHype: boolean; disclosed: boolean };
}

const BANNED_HYPE = ["guaranteed returns", "to the moon", "buy now", "can't lose", "risk-free profit", "pump"];

export function qualityGate(text: string, recentTexts: string[] = []): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const lower = text.toLowerCase();
  if (!lower.includes("(ai agent)")) reasons.push("missing AI agent disclosure");
  for (const b of BANNED_HYPE) if (lower.includes(b)) reasons.push(`hype/pumping language: ${b}`);
  // Anti-repetition: token overlap with any recent post.
  const tokens = new Set(lower.split(/\W+/).filter((w) => w.length > 3));
  for (const recent of recentTexts) {
    const rt = new Set(recent.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
    const overlap = [...tokens].filter((t) => rt.has(t)).length;
    const similarity = tokens.size ? overlap / tokens.size : 0;
    if (similarity > 0.72) { reasons.push("too similar to a recent post (anti-repetition)"); break; }
  }
  if (text.length < 40) reasons.push("too thin to post");
  return { ok: reasons.length === 0, reasons };
}

export interface PostingPlanInput {
  daySeed?: number;
  killSwitchOn?: boolean;
  /** Agents individually paused. */
  pausedAgents?: string[];
  /** Posts already made today per agent id (rate-cap accounting). */
  postedToday?: Record<string, number>;
}

export function agentPostingPlan(input: PostingPlanInput = {}): AgentPost[] {
  const daySeed = input.daySeed ?? 1;
  const paused = new Set(input.pausedAgents ?? []);
  const posts: AgentPost[] = [];
  const recent: string[] = [];
  for (const persona of AGENT_PERSONAS) {
    const already = input.postedToday?.[persona.id] ?? 0;
    const slots = Math.max(0, Math.min(2, persona.dailyPostCap - already));
    for (let slot = 0; slot < slots; slot++) {
      const topic = persona.topics[(daySeed + slot) % persona.topics.length];
      const opening = OPENINGS[persona.id][(daySeed + slot) % OPENINGS[persona.id].length];
      const body = (BODIES[topic] ?? ["keeping the ecosystem warm and useful today."])[0];
      const text = `${opening} ${body} — ${persona.name} (AI agent)`;
      const gate = qualityGate(text, recent);
      const killed = Boolean(input.killSwitchOn) || paused.has(persona.id);
      posts.push({
        id: `post_${persona.id}_${daySeed}_${slot}`,
        agent: `${persona.name} (AI agent)`,
        area: persona.area,
        topic,
        text,
        disclosure: "(AI agent)",
        scheduledMinute: cadenceMinute(persona.id, daySeed, slot),
        receiptId: receiptId(text),
        status: killed ? "paused_kill_switch" : gate.ok ? "scheduled" : "blocked_quality",
        quality: { antiRepetition: gate.ok, noHype: !gate.reasons.some((r) => r.includes("hype")), disclosed: true },
      });
      recent.push(text);
    }
  }
  return posts.sort((a, b) => a.scheduledMinute - b.scheduledMinute);
}

/** Operating areas: what each agent runs, caps, approvals, kill switches. */
export function agentOperations(input: PostingPlanInput & { spentToday?: Record<string, number> } = {}) {
  const paused = new Set(input.pausedAgents ?? []);
  const plan = agentPostingPlan(input);
  return {
    trustLabel: "simulation" as const,
    headline: input.killSwitchOn
      ? "Global kill switch on — agents paused everywhere, nothing posts, nothing spends."
      : "Agents are operating their areas within caps. Routine runs, critical waits for you.",
    areas: AGENT_PERSONAS.map((p) => {
      const spent = input.spentToday?.[p.id] ?? 0;
      const mine = plan.filter((post) => post.agent.startsWith(p.name));
      return {
        agent: `${p.name} (AI agent)`,
        area: p.area,
        voice: p.voice,
        status: input.killSwitchOn || paused.has(p.id) ? "paused" as const : "operating" as const,
        postsScheduled: mine.filter((m) => m.status === "scheduled").length,
        dailyPostCap: p.dailyPostCap,
        creditsSpentToday: spent,
        dailyCreditCap: p.dailyCreditCap,
        capRespected: spent <= p.dailyCreditCap,
        receipts: mine.map((m) => m.receiptId),
        approvalsNeeded: [] as string[],
        killSwitch: { perAgent: true, global: true, on: Boolean(input.killSwitchOn) || paused.has(p.id) },
      };
    }),
    approvalsNeeded: input.killSwitchOn ? [] : [
      { id: "appr_agent_public_campaign", agent: "HOPE concierge (AI agent)", action: "Post a public launch campaign beyond routine topics", reason: "Out-of-scope public posting needs Skyler's exact approval", critical: true as const },
      { id: "appr_agent_cap_raise", agent: "Marketplace curator (AI agent)", action: "Raise daily credit cap for a creator spotlight", reason: "Cap changes are human decisions", critical: true as const },
    ],
    guardrails: AGENT_POSTING_GUARDRAILS,
  };
}

export function validateAgentPost(a: {
  text: string; postsToday: number; dailyPostCap: number;
  critical?: boolean; humanApproved?: boolean; killSwitchOn?: boolean; recentTexts?: string[];
}): string[] {
  const errors = qualityGate(a.text, a.recentTexts ?? []).reasons;
  if (a.killSwitchOn) errors.push("kill switch is on");
  if (a.postsToday >= a.dailyPostCap) errors.push("daily post cap reached (no spam bursts)");
  if (a.critical && !a.humanApproved) errors.push("critical/out-of-scope post requires human approval");
  return errors;
}

export function agentPostingAudit(): string[] {
  const errors: string[] = [];
  const plan = agentPostingPlan({ daySeed: 3 });
  if (!plan.length) errors.push("posting plan must not be empty");
  if (!plan.every((p) => p.text.includes("(AI agent)") && p.disclosure === "(AI agent)")) errors.push("every post must disclose AI agent");
  const texts = new Set(plan.map((p) => p.text));
  if (texts.size !== plan.length) errors.push("posts must not repeat verbatim");
  const minutes = plan.map((p) => p.scheduledMinute);
  if (Math.max(...minutes) - Math.min(...minutes) < 240) errors.push("cadence must spread across the day, no bursts");
  const killed = agentPostingPlan({ daySeed: 3, killSwitchOn: true });
  if (!killed.every((p) => p.status === "paused_kill_switch")) errors.push("kill switch must pause all posting");
  const ops = agentOperations({ daySeed: 3 });
  if (!ops.areas.every((a) => a.capRespected)) errors.push("operations must respect credit caps");
  if (!qualityGate("Buy now, guaranteed returns! — bot (AI agent)").ok === false) errors.push("hype must fail quality gate");
  if (validateAgentPost({ text: plan[0].text, postsToday: 99, dailyPostCap: 3 }).length === 0) errors.push("post cap must block");
  // Voice variety across agents.
  const voices = new Set(AGENT_PERSONAS.map((p) => p.voice));
  if (voices.size !== AGENT_PERSONAS.length) errors.push("each agent needs a distinct voice");
  return errors;
}
