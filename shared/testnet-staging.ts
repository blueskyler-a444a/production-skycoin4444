/**
 * Testnet staging plan scaffolding for Skycoin4444.
 *
 * Plan + guardrails only. This module deploys nothing, connects to no
 * database, holds no secrets, and moves no money. Staging is Sepolia
 * testnet + simulated credits only. Production, payments, payouts,
 * custody, minting/transfers and mainnet stay gated behind Skyler's
 * explicit approval plus security and legal review.
 */

export type EnvironmentId = "local" | "ci" | "staging-testnet" | "production-gated";

export type EnvironmentPlan = {
  id: EnvironmentId;
  purpose: string;
  data: string;
  chain: string;
  credits: string;
  whoCanDeploy: string;
  status: string;
};

export const ENVIRONMENTS: EnvironmentPlan[] = [
  {
    id: "local",
    purpose: "Developer machine; mock/deterministic mode, no LLM keys required",
    data: "Seeded fixtures only; never copy staging/production data down",
    chain: "none (simulated) or Sepolia read-only",
    credits: "simulated",
    whoCanDeploy: "developer",
    status: "exists today (process-local state in stacked PRs)",
  },
  {
    id: "ci",
    purpose: "Typecheck, lint, unit/static tests, DB-backed suite with ephemeral MySQL",
    data: "Ephemeral test database, destroyed after run",
    chain: "none; chain calls mocked",
    credits: "simulated",
    whoCanDeploy: "automatic on PR; merge stays with Skyler",
    status: "partial — DB-backed suite must go green in CI before staging",
  },
  {
    id: "staging-testnet",
    purpose: "Public test site: real accounts that persist, honest TESTNET/SIMULATION labels",
    data: "Staging-only MySQL; synthetic users; resettable",
    chain: "Ethereum Sepolia testnet only (SKY444T); faucet, no real value",
    credits: "simulated; never presented as real money; no cash-out",
    whoCanDeploy: "Skyler approves each staging deploy; manual promotion",
    status: "planned — not deployed; this PR is the plan",
  },
  {
    id: "production-gated",
    purpose: "Real users and real value — only after every gate below passes",
    data: "Production database; backups, PITR, access logging",
    chain: "mainnet only after audit + legal + Skyler's written go-ahead",
    credits: "real money only after payments/legal/accounting verified",
    whoCanDeploy: "Skyler only, with rollback plan rehearsed",
    status: "gated — do not deploy",
  },
];

/** Sepolia chain id. Staging must never point at mainnet (1). */
export const SEPOLIA_CHAIN_ID = 11155111;

export type StagingConfig = {
  environment: EnvironmentId;
  chainId: number;
  simulatedCredits: boolean;
  realMoneyEnabled: boolean;
  paymentsEnabled: boolean;
  custodyEnabled: boolean;
  mintingEnabled: boolean;
  /** Names only — never secret values in code, docs, or logs. */
  secretNamesPresent: string[];
  publicTestnetLabel: boolean;
};

export const REQUIRED_STAGING_SECRET_NAMES = [
  "DATABASE_URL",
  "JWT_SECRET",
  "SESSION_SECRET",
  "SEPOLIA_RPC_URL",
] as const;

/**
 * Fail-closed validation for a staging-testnet config. Returns problems;
 * empty array means the config is allowed to be *considered* for staging.
 * It never authorizes a deploy by itself — Skyler approves deploys.
 */
export function validateStagingConfig(config: StagingConfig): string[] {
  const problems: string[] = [];
  if (config.environment !== "staging-testnet") {
    problems.push(`environment must be staging-testnet, got ${config.environment}`);
  }
  if (config.chainId !== SEPOLIA_CHAIN_ID) {
    problems.push(`chainId must be Sepolia (${SEPOLIA_CHAIN_ID}), got ${config.chainId} — mainnet is gated`);
  }
  if (!config.simulatedCredits) problems.push("staging credits must be simulated");
  if (config.realMoneyEnabled) problems.push("real money must stay disabled in staging");
  if (config.paymentsEnabled) problems.push("payments/payouts must stay disabled until legal + accounting verified");
  if (config.custodyEnabled) problems.push("wallet custody must stay disabled until security review");
  if (config.mintingEnabled) problems.push("token minting/transfers must stay disabled in staging");
  if (!config.publicTestnetLabel) problems.push("public staging must show TESTNET/SIMULATION labels");
  for (const name of REQUIRED_STAGING_SECRET_NAMES) {
    if (!config.secretNamesPresent.includes(name)) {
      problems.push(`missing secret (name only): ${name}`);
    }
  }
  return problems;
}

export type HostingOption = {
  name: string;
  fits: string;
  watchOuts: string;
  costCategory: string;
};

/** Comparison only — no sign-ups, no spending, no recommendation locked in. */
export const HOSTING_OPTIONS: HostingOption[] = [
  {
    name: "Single VPS (e.g. Hetzner/DigitalOcean class)",
    fits: "Cheapest staging: app + MySQL + reverse proxy on one box; full control",
    watchOuts: "You own patching, backups, TLS, monitoring; single point of failure",
    costCategory: "low fixed monthly",
  },
  {
    name: "PaaS (e.g. Railway/Render/Fly.io class)",
    fits: "Fastest staging: git deploy, managed DB add-on, preview envs, TLS included",
    watchOuts: "Usage pricing can surprise; check MySQL + websocket/SkyLive limits",
    costCategory: "low-to-medium usage-based",
  },
  {
    name: "Cloud (AWS/GCP/Azure class)",
    fits: "Production path: managed MySQL, CDN, object storage, observability",
    watchOuts: "Most complex; set billing alerts and budgets before any resource exists",
    costCategory: "medium, scales with use",
  },
  {
    name: "Static demo host (current Space / static export)",
    fits: "Public test site for the demo only; zero backend risk",
    watchOuts: "No persistent accounts; must keep SIMULATION labeling",
    costCategory: "free-to-low",
  },
];

export type PersistenceDesign = {
  domain: string;
  tables: string;
  notes: string;
};

/** Persistence design for state that is process-local in the stacked PRs. */
export const PERSISTENCE_DESIGN: PersistenceDesign[] = [
  { domain: "paper-trading", tables: "paper_portfolios, paper_orders, paper_fills, paper_audit_log", notes: "Append-only audit; idempotency keys on orders; simulated credits only" },
  { domain: "agents", tables: "agent_runs, agent_audit_log, agent_approvals, agent_budgets", notes: "Tiered autonomy caps enforced in DB transactions; kill-switch flag row" },
  { domain: "shop", tables: "catalog_items, carts, orders, order_lines, entitlements, credit_ledger", notes: "All-or-nothing checkout in one transaction; ledger is source of truth" },
  { domain: "gaming", tables: "game_matches, ratings, season_points, collectible_drops, fair_play_flags", notes: "Elo + provenance hash per drop; anti-cheat flags go to human review" },
  { domain: "sky-live", tables: "streams, stream_chat, polls, clips, stream_health", notes: "Media in object storage later; DB holds metadata only; no stream keys in DB plaintext" },
  { domain: "identity/social/school/charity", tables: "users, sessions, posts, enrollments, charity_ledger", notes: "Existing schema (53 migrations) extended, never forked; charity ledger public-read" },
];

export type Phase = {
  id: string;
  goal: string;
  definitionOfDone: string;
  gate: string;
};

export const PHASES: Phase[] = [
  { id: "0-merge-and-ci", goal: "Skyler reviews/merges #267 -> #268 -> #269 -> this PR; CI green incl. DB suite", definitionOfDone: "Merged main builds; check/lint/shared/static/DB suites pass in CI", gate: "Skyler merges; nothing auto-merges" },
  { id: "1-persistence", goal: "Move paper/agent/shop/gaming/live state from process-local to MySQL", definitionOfDone: "Migrations + repository layer + integration tests; restart loses no state", gate: "Staging DB only; no production DB touched" },
  { id: "2-staging-deploy", goal: "Public testnet staging site with persistent test accounts", definitionOfDone: "HTTPS, TESTNET labels, health checks, backups restoring in a drill, rollback rehearsed", gate: "Skyler approves hosting, domain, and each deploy" },
  { id: "3-hardening", goal: "Security review, dependency audit, rate limits, abuse controls, pentest", definitionOfDone: "Findings triaged; critical/high fixed or explicitly accepted by Skyler", gate: "No real-money surface before this passes" },
  { id: "4-legal-and-money", goal: "Legal counsel on payments, token, privacy, kids, charity; accounting design", definitionOfDone: "Written legal guidance; payments/custody design reviewed", gate: "Payments/payouts/custody/mainnet stay off until done" },
  { id: "5-production", goal: "Production launch in waves with monitoring and support", definitionOfDone: "SLOs, on-call, incident + rollback runbooks, status page", gate: "Skyler's explicit written go-ahead" },
];

export const ROLLBACK_CHECKLIST = [
  "Previous known-good build artifact kept and deployable",
  "Database migrations are backward-compatible (expand, then contract later)",
  "Feature flags can disable new surfaces without a deploy",
  "Agent global kill switch verified before every staging deploy",
  "Rollback drill performed on staging before first public link",
  "Status message template ready; honest labels stay up during incidents",
];

export const COST_CATEGORIES = [
  "hosting compute (staging box or PaaS usage)",
  "managed MySQL + backups/storage",
  "domain registration + DNS",
  "object storage + CDN (SkyLive/media, later)",
  "observability/logging retention",
  "email/push sending (later, with consent controls)",
  "LLM API usage for HOPE (budget-capped per agent/user)",
  "security review / pentest (one-time, before money surfaces)",
  "legal counsel (before payments/token/kids/charity surfaces)",
];

export function stagingAudit() {
  return {
    environments: ENVIRONMENTS.length,
    phases: PHASES.length,
    hostingOptions: HOSTING_OPTIONS.length,
    persistenceDomains: PERSISTENCE_DESIGN.length,
    honestStatus:
      "Plan and guardrails only: nothing deployed, no production database, no payments/payouts/custody/minting/mainnet. Staging goes live only after Skyler approves hosting, domain, and deploy.",
  };
}
