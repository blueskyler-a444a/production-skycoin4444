/**
 * Consolidated infrastructure hubs for Skycoin4444.
 *
 * Five unified hubs sit behind the distinct rooms (Shop front door,
 * Social, Sky School, Charity, Governance):
 * - Identity: PGP + passkeys (roadmap) + ZK-style credentials +
 *   personhood + reputation = one ID.
 * - Money: wallet + paper trading + treasury + prediction markets +
 *   escrow = one finance hub, one balance/ledger (the economy module).
 * - Agents: HOPE + specialists + agent marketplace + escrow/reputation
 *   = one workforce console.
 * - Trust & Safety: moderation + scam/bot detection + appeals = one
 *   safety center with transparent hash-chained logs.
 * - Rewards: karma + badges + quests + streaks + leaderboards = one
 *   progression system.
 *
 * This module is a facade over the existing domain modules; existing
 * APIs keep working. Simulated/testnet only.
 */
import { AgentEscrow, botScore, PaperPredictionMarket, PersonhoodRegistry, scamScore, TransparencyLog } from "./frontier";
import { createEcosystemAgents, type AgentRuntime } from "./agent-runtime";
import { EcosystemEconomy } from "./living-ecosystem";
import { createPaperPortfolio, paperSummary, type PaperPortfolio } from "./paper-trading";
import { contributionLeaderboard, dailyQuests, earnedBadges, GraceStreak, QuestBoard, type Contribution } from "./engagement-plus";
import { UnifiedShop } from "./unified-shop";

export const HUBS = [
  { id: "identity", label: "Identity", includes: ["pgp", "passkeys", "zk-credentials", "personhood", "reputation"] },
  { id: "money", label: "Money", includes: ["wallet", "paper-trading", "treasury", "prediction-markets", "escrow"] },
  { id: "agents", label: "Agents", includes: ["hope", "specialists", "agent-marketplace", "escrow", "reputation"] },
  { id: "trust-safety", label: "Trust & Safety", includes: ["moderation", "scam-detection", "bot-detection", "appeals", "transparent-logs"] },
  { id: "rewards", label: "Rewards", includes: ["karma", "badges", "quests", "streaks", "leaderboards"] },
] as const;

export const ROOMS = [
  { id: "shop", label: "Shop", note: "One front door: unified catalog, cart, checkout." },
  { id: "social", label: "Social", note: "Feed, boards, messaging, federation roadmap." },
  { id: "sky-school", label: "Sky School", note: "Courses, quizzes, tutor agent." },
  { id: "charity", label: "Charity", note: "Pledges, matching, transparency ledger." },
  { id: "governance", label: "Governance", note: "DAO proposals, anti-whale tally, treasury policy." },
] as const;

export class IdentityHub {
  readonly personhood = new PersonhoodRegistry();
  private reputations = new Map<string, number>();
  /** One ID view: personhood + reputation (+ PGP/passkey refs when linked). */
  profile(userId: string, linked: { pgpFingerprint?: string; passkeyId?: string } = {}) {
    return {
      userId,
      pgpFingerprint: linked.pgpFingerprint ?? null,
      passkeyId: linked.passkeyId ?? null,
      reputation: this.reputations.get(userId) ?? 0.5,
    };
  }
  setReputation(userId: string, score: number): void {
    this.reputations.set(userId, Math.max(0, Math.min(1, score)));
  }
}

export class MoneyHub {
  readonly economy = new EcosystemEconomy();
  readonly escrow = new AgentEscrow();
  readonly predictionMarket = new PaperPredictionMarket();
  readonly paperPortfolio: PaperPortfolio = createPaperPortfolio();
  /** One balance view across wallet/escrow/paper (simulated credits). */
  balanceView(userId: string, prices: Record<string, number> = {}) {
    return {
      walletCredits: this.economy.balance(userId),
      paper: paperSummary(this.paperPortfolio, prices),
      treasury: this.economy.dashboard(),
    };
  }
}

export class AgentsHub {
  readonly runtime: AgentRuntime = createEcosystemAgents();
  constructor(private escrow: AgentEscrow) {}
  console() {
    return {
      agents: this.runtime.listAgents(),
      pendingApprovals: this.runtime.pendingApprovals(),
      auditTail: this.runtime.audit.slice(-20),
    };
  }
  reputation(agentId: string): number {
    return this.escrow.reputation(agentId);
  }
}

export class TrustSafetyHub {
  readonly log = new TransparencyLog();
  private appeals = new Map<string, { action: string; status: "open" | "upheld" | "overturned" }>();
  private counter = 0;

  triage(text: string): { scam: ReturnType<typeof scamScore>; action: "allow" | "flag" | "hide" } {
    const scam = scamScore(text);
    const action = scam.score >= 0.66 ? "hide" : scam.score >= 0.34 ? "flag" : "allow";
    this.log.append(`triage:${action}:${scam.score.toFixed(2)}`);
    return { scam, action };
  }
  botCheck(signals: Parameters<typeof botScore>[0]) {
    return botScore(signals);
  }
  recordModeration(action: string, rule: string): string {
    return this.log.append(`moderation:${action}:${rule}`);
  }
  appeal(action: string): string {
    const id = `appeal-${++this.counter}`;
    this.appeals.set(id, { action, status: "open" });
    this.log.append(`appeal-open:${id}:${action}`);
    return id;
  }
  decideAppeal(id: string, overturn: boolean): { status: string } {
    const appeal = this.appeals.get(id);
    if (!appeal) throw new Error(`Unknown appeal ${id}`);
    appeal.status = overturn ? "overturned" : "upheld";
    this.log.append(`appeal-decided:${id}:${appeal.status}`);
    return appeal;
  }
  verifyLog(): boolean {
    return this.log.verify();
  }
}

export class RewardsHub {
  readonly streak = new GraceStreak();
  board(dateIso: string): QuestBoard {
    return new QuestBoard(dailyQuests(dateIso));
  }
  progression(input: { metrics: Record<string, number>; contributions: Contribution[] }) {
    return {
      badges: earnedBadges(input.metrics),
      leaderboard: contributionLeaderboard(input.contributions),
      streak: this.streak.streak,
    };
  }
}

/** The whole consolidated architecture, composed. */
export class EcosystemHubs {
  readonly identity = new IdentityHub();
  readonly money = new MoneyHub();
  readonly agents = new AgentsHub(this.money.escrow);
  readonly trustSafety = new TrustSafetyHub();
  readonly rewards = new RewardsHub();
  readonly shop = new UnifiedShop(this.money.economy);

  architecture() {
    return { hubs: HUBS, rooms: ROOMS, frontDoor: "shop" };
  }
}
