/**
 * In-memory, test-only rewards ledger prototype.
 *
 * This is deliberately NOT wired to HTTP routes or production persistence.
 * A process-local map is not safe for multi-instance production use; production
 * requires a transactional database uniqueness constraint and atomic cap checks.
 * Points are fictional and have no cash/token value.
 */
export type RewardStatus = "pending" | "approved" | "rejected" | "reversed";

export type ActivityCode =
  | "learning_lesson_complete"
  | "community_helpful_post"
  | "language_exchange_session"
  | "bug_report_accepted";

export interface ActivityPolicy {
  points: number;
  dailyCap: number;
}

export interface RewardEvent {
  eventId: string;
  idempotencyKey: string;
  accountRef: string;
  activityCode: ActivityCode;
  pointsDelta: number;
  status: RewardStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewerRef: string | null;
  reasonCode: string | null;
  reversesEventId: string | null;
}

export interface SubmitRewardInput {
  idempotencyKey: string;
  accountRef: string;
  activityCode: string;
  /** Untrusted client value. The ledger never uses it to calculate points. */
  pointsDelta?: number;
}

const DEFAULT_POLICY: Readonly<Record<ActivityCode, ActivityPolicy>> = Object.freeze({
  learning_lesson_complete: { points: 10, dailyCap: 3 },
  community_helpful_post: { points: 5, dailyCap: 5 },
  language_exchange_session: { points: 15, dailyCap: 2 },
  bug_report_accepted: { points: 20, dailyCap: 2 },
});

const SAFE_REF = /^[a-zA-Z0-9_-]{3,80}$/;
const SAFE_KEY = /^[a-zA-Z0-9:_-]{8,120}$/;
const DAY_MS = 86_400_000;

export class RewardsSimulationLedger {
  private readonly events = new Map<string, RewardEvent>();
  private readonly idempotency = new Map<string, string>();
  private sequence = 0;

  constructor(
    private readonly policy: Readonly<Record<ActivityCode, ActivityPolicy>> = DEFAULT_POLICY,
    private readonly now: () => Date = () => new Date(),
  ) {
    for (const [code, rule] of Object.entries(policy)) {
      if (!Number.isSafeInteger(rule.points) || rule.points <= 0 ||
          !Number.isSafeInteger(rule.dailyCap) || rule.dailyCap <= 0) {
        throw new Error(`Invalid policy for ${code}`);
      }
    }
  }

  submit(input: SubmitRewardInput): { event: RewardEvent; duplicate: boolean } {
    if (!input || typeof input !== "object") throw new Error("invalid_input");
    if (typeof input.idempotencyKey !== "string" || !SAFE_KEY.test(input.idempotencyKey)) {
      throw new Error("invalid_idempotency_key");
    }
    if (typeof input.accountRef !== "string" || !SAFE_REF.test(input.accountRef)) {
      throw new Error("invalid_account_ref");
    }
    if (!Object.hasOwn(this.policy, input.activityCode)) throw new Error("unknown_activity");
    const activityCode = input.activityCode as ActivityCode;
    const priorId = this.idempotency.get(input.idempotencyKey);
    if (priorId) return { event: this.clone(this.events.get(priorId)!), duplicate: true };

    const timestamp = this.now();
    if (!(timestamp instanceof Date) || !Number.isFinite(timestamp.getTime())) throw new Error("invalid_clock");
    const dayStart = Date.UTC(timestamp.getUTCFullYear(), timestamp.getUTCMonth(), timestamp.getUTCDate());
    const countToday = [...this.events.values()].filter((event) =>
      event.accountRef === input.accountRef &&
      event.activityCode === activityCode &&
      Date.parse(event.createdAt) >= dayStart &&
      event.status !== "rejected" &&
      event.status !== "reversed"
    ).length;
    if (countToday >= this.policy[activityCode].dailyCap) throw new Error("daily_cap_exceeded");

    const event: RewardEvent = {
      eventId: `sim_${++this.sequence}`,
      idempotencyKey: input.idempotencyKey,
      accountRef: input.accountRef,
      activityCode,
      pointsDelta: this.policy[activityCode].points,
      status: "pending",
      createdAt: timestamp.toISOString(),
      reviewedAt: null,
      reviewerRef: null,
      reasonCode: null,
      reversesEventId: null,
    };
    this.events.set(event.eventId, event);
    this.idempotency.set(event.idempotencyKey, event.eventId);
    return { event: this.clone(event), duplicate: false };
  }

  review(eventId: string, decision: "approve" | "reject", reviewerRef: string, reasonCode: string): RewardEvent {
    if (!SAFE_REF.test(reviewerRef) || !/^[a-z0-9_:-]{2,64}$/i.test(reasonCode)) throw new Error("invalid_review_metadata");
    const event = this.events.get(eventId);
    if (!event) throw new Error("event_not_found");
    if (event.status !== "pending") throw new Error("event_not_pending");
    event.status = decision === "approve" ? "approved" : "rejected";
    event.reviewedAt = this.now().toISOString();
    event.reviewerRef = reviewerRef;
    event.reasonCode = reasonCode;
    return this.clone(event);
  }

  reverse(eventId: string, reviewerRef: string, reasonCode: string): RewardEvent {
    if (!SAFE_REF.test(reviewerRef) || !/^[a-z0-9_:-]{2,64}$/i.test(reasonCode)) throw new Error("invalid_review_metadata");
    const original = this.events.get(eventId);
    if (!original) throw new Error("event_not_found");
    if (original.status !== "approved") throw new Error("event_not_approved");
    if ([...this.events.values()].some((event) => event.reversesEventId === eventId)) {
      throw new Error("already_reversed");
    }
    const timestamp = this.now().toISOString();
    const reversal: RewardEvent = {
      eventId: `sim_${++this.sequence}`,
      idempotencyKey: `reversal:${eventId}`,
      accountRef: original.accountRef,
      activityCode: original.activityCode,
      pointsDelta: -original.pointsDelta,
      status: "reversed",
      createdAt: timestamp,
      reviewedAt: timestamp,
      reviewerRef,
      reasonCode,
      reversesEventId: eventId,
    };
    original.status = "reversed";
    original.reviewedAt = timestamp;
    original.reviewerRef = reviewerRef;
    original.reasonCode = reasonCode;
    this.events.set(reversal.eventId, reversal);
    return this.clone(reversal);
  }

  history(accountRef: string): RewardEvent[] {
    if (!SAFE_REF.test(accountRef)) throw new Error("invalid_account_ref");
    return [...this.events.values()]
      .filter((event) => event.accountRef === accountRef)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.eventId.localeCompare(b.eventId))
      .map((event) => this.clone(event));
  }

  approvedBalance(accountRef: string): number {
    return this.history(accountRef)
      .filter((event) => event.status === "approved" || (event.status === "reversed" && event.pointsDelta < 0))
      .reduce((total, event) => total + event.pointsDelta, 0);
  }

  exportPseudonymous(): RewardEvent[] {
    return [...this.events.values()].map((event) => this.clone(event));
  }

  private clone(event: RewardEvent): RewardEvent {
    return { ...event };
  }
}

export const rewardsSimulationPolicy = DEFAULT_POLICY;
