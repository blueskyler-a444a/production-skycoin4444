/**
 * Wave 1 depth — lawful version.
 * Shop, Identity, HOPE, SkyCommunity + SkyChat, SkySchool, Agents, Charity.
 * Testnet / simulated credits only. No gambling, pumping, fake engagement,
 * payments, custody, minting, or mainnet. Mainnet stays gated (PR #271).
 * Persistence here is scaffolding: repository interfaces + in-memory
 * implementations + migration plan. No production DB is touched.
 */

export const WAVE1_AREAS = [
  "shop",
  "identity",
  "hope",
  "community",
  "skychat",
  "skyschool",
  "agents",
  "charity",
] as const;
export type Wave1Area = (typeof WAVE1_AREAS)[number];

export type TrustLabel = "live" | "beta" | "simulation" | "unavailable";

export interface AreaDepth {
  area: Wave1Area;
  workflow: string[];
  permissions: string[];
  notifications: string[];
  mobile: string;
  qualityMetric: string;
  definitionOfDone: string[];
  status: { implemented: boolean; tested: boolean; deployed: boolean; operational: boolean };
  trustLabel: TrustLabel;
}

const dod = (extra: string[]): string[] => [
  "workflow completes end to end in simulation",
  "permissions enforced server-side",
  "notifications respect quiet hours and caps",
  "mobile layout verified, 44px touch targets",
  "empty/loading/error/success states present",
  "tests cover happy path and guardrails",
  ...extra,
];

export const WAVE1_DEPTH: AreaDepth[] = [
  {
    area: "shop",
    workflow: ["search", "filter", "cart", "checkout in simulated credits", "entitlement lands in its room", "refund in credits"],
    permissions: ["buyer", "seller", "admin"],
    notifications: ["order confirmed", "entitlement ready", "refund issued"],
    mobile: "search first, category chips, one-tap cart",
    qualityMetric: "checkout completion rate and time to first purchase",
    definitionOfDone: dod(["mixed cart fee/charity split reconciles exactly", "spending caps and cooldowns enforced"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "identity",
    workflow: ["passkey or PGP sign-in", "2-of-3 social recovery drill", "personhood tier", "selective disclosure", "reputation passport"],
    permissions: ["self", "guardian", "verifier"],
    notifications: ["new sign-in", "recovery requested", "credential issued"],
    mobile: "one-tap sign-in, no seed-phrase fear",
    qualityMetric: "sign-in success rate and recovery drill completion",
    definitionOfDone: dod(["no government ID required for personhood tiers", "disclosure reveals predicate only"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "hope",
    workflow: ["daily brief", "next best action", "sourced research", "document analysis", "memory with consent"],
    permissions: ["self", "agent with scoped grant"],
    notifications: ["daily brief ready", "away report"],
    mobile: "voice and text, large type, reduced motion respected",
    qualityMetric: "eval pass rate >= 95%, zero safety violations, groundedness",
    definitionOfDone: dod(["memory off by default, export/delete works", "sensitive data routes on-device"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "community",
    workflow: ["faces-first feed", "post", "react", "comment", "report", "appeal"],
    permissions: ["member", "moderator", "admin"],
    notifications: ["reply", "mention", "moderation outcome"],
    mobile: "warm feed, real people first, agents labeled",
    qualityMetric: "meaningful replies per active member, report resolution time",
    definitionOfDone: dod(["AI agents always disclosed, never impersonate people", "no fake engagement, ever"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "skychat",
    workflow: ["channels per room", "threads", "pins", "voice notes with transcripts", "HOPE summarize/translate", "block/report"],
    permissions: ["member", "channel moderator", "admin"],
    notifications: ["mention", "thread reply", "quiet hours respected"],
    mobile: "presence, typing, read receipts, low-power mode",
    qualityMetric: "message delivery rate and p95 latency budget",
    definitionOfDone: dod(["forward-secret design documented", "spam bursts rate-limited"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "skyschool",
    workflow: ["skill tree", "lesson", "quiz", "certificate", "language exchange", "tutor agent"],
    permissions: ["learner", "teacher", "parent for kids"],
    notifications: ["lesson reminder", "certificate earned", "streak grace day"],
    mobile: "progress first, five-minute lessons",
    qualityMetric: "lesson completion and quiz mastery, not time-on-app",
    definitionOfDone: dod(["kid-safe defaults, no public kid profiles", "certificates verifiable"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "agents",
    workflow: ["mission control", "scoped grants", "routine actions within caps", "critical actions need human approval", "signed receipts", "kill switches"],
    permissions: ["owner", "agent with session key", "auditor"],
    notifications: ["approval requested", "receipt issued", "budget cap hit"],
    mobile: "approve or deny in one tap, full context shown",
    qualityMetric: "task completion, approval latency, cost per task",
    definitionOfDone: dod(["custody/mainnet/mint/payout scopes never issued", "per-agent and global kill switches work"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
  {
    area: "charity",
    workflow: ["choose cause", "give in simulated credits", "matching", "public ledger", "impact report"],
    permissions: ["donor", "charity admin", "auditor"],
    notifications: ["gift confirmed", "match applied", "impact update"],
    mobile: "transparent totals, one-tap give with cap",
    qualityMetric: "ledger reconciliation exactness, donor retention",
    definitionOfDone: dod(["every credit traceable in public ledger", "no donation pressure dark patterns"]),
    status: { implemented: true, tested: true, deployed: false, operational: false },
    trustLabel: "simulation",
  },
];

export function wave1Audit(): string[] {
  const errors: string[] = [];
  for (const area of WAVE1_AREAS) {
    const row = WAVE1_DEPTH.find((r) => r.area === area);
    if (!row) errors.push(`missing area: ${area}`);
    else {
      if (row.workflow.length < 3) errors.push(`${area}: workflow too thin`);
      if (row.definitionOfDone.length < 6) errors.push(`${area}: definition of done too thin`);
      if (row.status.deployed || row.status.operational)
        errors.push(`${area}: deployed/operational must stay false until staging is approved`);
      if (row.trustLabel !== "simulation") errors.push(`${area}: trust label must be simulation in Wave 1`);
    }
  }
  return errors;
}

/** Screen contracts: what each Wave 1 screen must render and handle. */
export interface ScreenContract {
  area: Wave1Area;
  screen: string;
  primaryAction: string;
  states: ("loading" | "empty" | "error" | "success")[];
  accessibility: string[];
  trustLabelShown: true;
}

export const WAVE1_SCREENS: ScreenContract[] = WAVE1_AREAS.flatMap((area) => [
  {
    area,
    screen: `${area}-home`,
    primaryAction: "complete the area's core workflow",
    states: ["loading", "empty", "error", "success"],
    accessibility: ["44px touch targets", "visible focus", "reduced motion", "large text", "screen-reader labels"],
    trustLabelShown: true as const,
  },
  {
    area,
    screen: `${area}-detail`,
    primaryAction: "inspect, act, and see a receipt",
    states: ["loading", "empty", "error", "success"],
    accessibility: ["44px touch targets", "visible focus", "reduced motion", "large text", "screen-reader labels"],
    trustLabelShown: true as const,
  },
]);

export function screenContractAudit(screens: ScreenContract[] = WAVE1_SCREENS): string[] {
  const errors: string[] = [];
  for (const s of screens) {
    for (const state of ["loading", "empty", "error", "success"] as const)
      if (!s.states.includes(state)) errors.push(`${s.screen}: missing ${state} state`);
    if (!s.trustLabelShown) errors.push(`${s.screen}: trust label required`);
    if (s.accessibility.length < 4) errors.push(`${s.screen}: accessibility contract too thin`);
  }
  return errors;
}

/**
 * Persistence scaffolding. Interfaces first; in-memory implementation for
 * tests and demo; SQL migration plan documented, never executed here.
 */
export interface LedgerEntry {
  id: string;
  area: Wave1Area;
  kind: "earn" | "spend" | "give" | "burn" | "treasury" | "refund";
  amountCredits: number;
  reason: string;
  at: number;
}

export interface Wave1Repository {
  appendLedger(entry: LedgerEntry): Promise<void>;
  ledgerFor(area: Wave1Area): Promise<LedgerEntry[]>;
  balanceCredits(): Promise<number>;
}

export class InMemoryWave1Repository implements Wave1Repository {
  private entries: LedgerEntry[] = [];
  async appendLedger(entry: LedgerEntry): Promise<void> {
    if (!Number.isFinite(entry.amountCredits) || entry.amountCredits <= 0)
      throw new Error("amountCredits must be positive");
    if (!entry.reason.trim()) throw new Error("every ledger entry needs a public reason");
    this.entries.push({ ...entry });
  }
  async ledgerFor(area: Wave1Area): Promise<LedgerEntry[]> {
    return this.entries.filter((e) => e.area === area).map((e) => ({ ...e }));
  }
  async balanceCredits(): Promise<number> {
    return this.entries.reduce((sum, e) => {
      const sign = e.kind === "earn" || e.kind === "refund" ? 1 : -1;
      return sum + sign * e.amountCredits;
    }, 0);
  }
}

export const PERSISTENCE_PLAN = {
  executed: false,
  productionDbTouched: false,
  tables: [
    "wave1_ledger (id, area, kind, amount_credits, reason, created_at)",
    "wave1_entitlements (id, user_id, area, item_id, source_order_id)",
    "wave1_agent_grants (id, agent_id, scope, cap_credits, expires_at, revoked_at)",
    "wave1_receipts (id, area, hash, prev_hash, payload_json, created_at)",
    "wave1_notifications (id, user_id, area, kind, quiet_hours_respected, sent_at)",
  ],
  rules: [
    "ledger is source of truth; balances are derived, never edited directly",
    "checkout is transactional and all-or-nothing",
    "migrations backward-compatible; restore drill before staging",
    "least-privilege DB user; secrets per environment, names only in docs",
    "staging deploy only after Skyler approves hosting, domain, budget",
  ],
} as const;

/** Guardrails that must hold for every Wave 1 action. */
export interface Wave1Action {
  area: Wave1Area;
  simulatedCredits: boolean;
  realMoney: boolean;
  gambling: boolean;
  pumping: boolean;
  fakeEngagement: boolean;
  mainnet: boolean;
  agentDisclosed: boolean;
}

export function validateWave1Action(action: Wave1Action): string[] {
  const errors: string[] = [];
  if (!action.simulatedCredits) errors.push("Wave 1 is simulated credits only");
  if (action.realMoney) errors.push("real money is gated");
  if (action.gambling) errors.push("gambling is never built");
  if (action.pumping) errors.push("token pumping is never built");
  if (action.fakeEngagement) errors.push("fake engagement is never built");
  if (action.mainnet) errors.push("mainnet is gated behind the readiness board");
  if ((action.area === "agents" || action.area === "community") && !action.agentDisclosed)
    errors.push("AI agents must be disclosed");
  return errors;
}
