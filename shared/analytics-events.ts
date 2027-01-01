/**
 * Product analytics event taxonomy for Skycoin4444.
 * Privacy-preserving by design: events carry no free-text, no emails,
 * no wallet addresses; reporting is aggregate-only with k-anonymity
 * suppression (see aggregateAnalytics in engagement-plus).
 * No fake metrics: every event maps to a real user action.
 */

export const ANALYTICS_EVENTS = {
  "onboarding.started": { area: "identity", metric: "activation" },
  "onboarding.completed": { area: "identity", metric: "activation" },
  "identity.personhood_claimed": { area: "identity", metric: "activation" },
  "shop.viewed": { area: "shop", metric: "activation" },
  "shop.search": { area: "shop", metric: "utility-circulation" },
  "shop.checkout_completed": { area: "shop", metric: "utility-circulation" },
  "shop.refund": { area: "shop", metric: "utility-circulation" },
  "quest.completed": { area: "rewards", metric: "retention" },
  "streak.grace_used": { area: "rewards", metric: "retention" },
  "badge.earned": { area: "rewards", metric: "retention" },
  "school.lesson_completed": { area: "sky-school", metric: "learning-completion" },
  "school.quiz_passed": { area: "sky-school", metric: "learning-completion" },
  "charity.pledge": { area: "charity", metric: "charity-impact" },
  "charity.match": { area: "charity", metric: "charity-impact" },
  "agent.task_completed": { area: "agents", metric: "utility-circulation" },
  "agent.approval_decided": { area: "agents", metric: "trust" },
  "paper_trade.filled": { area: "money", metric: "utility-circulation" },
  "governance.vote_cast": { area: "governance", metric: "trust" },
  "moderation.appeal_decided": { area: "trust-safety", metric: "trust" },
  "hope.brief_read": { area: "agents", metric: "retention" },
} as const;

export type AnalyticsEventName = keyof typeof ANALYTICS_EVENTS;

const FORBIDDEN_PROP_KEYS = ["email", "password", "seed", "privateKey", "walletAddress", "freeText", "messageBody"];

export type AnalyticsEvent = {
  name: AnalyticsEventName;
  area: string;
  metric: string;
  /** Numeric or boolean props only: no free text leaves the client. */
  props: Record<string, number | boolean>;
  at: number;
};

export function makeEvent(
  name: AnalyticsEventName,
  props: Record<string, number | boolean> = {},
  at = Date.now(),
): AnalyticsEvent {
  const spec = ANALYTICS_EVENTS[name];
  if (!spec) throw new Error(`Unknown analytics event ${name}`);
  for (const key of Object.keys(props)) {
    if (FORBIDDEN_PROP_KEYS.includes(key)) throw new Error(`Analytics prop ${key} is forbidden (privacy).`);
    const value = props[key];
    if (typeof value !== "number" && typeof value !== "boolean") {
      throw new Error(`Analytics prop ${key} must be number|boolean, got ${typeof value}.`);
    }
  }
  return { name, area: spec.area, metric: spec.metric, props, at };
}

export const SUCCESS_METRICS = [
  { id: "activation", label: "Activation", definition: "% of new members completing onboarding + first quest within 24h" },
  { id: "retention", label: "Retention", definition: "D7/D30 return rate; streaks with grace, never punitive" },
  { id: "utility-circulation", label: "Utility circulation", definition: "Credits spent on real utility (shop, courses, HOPE, agent tasks) per active member" },
  { id: "charity-impact", label: "Charity impact", definition: "Modeled pledges + treasury matches, hash-chained and auditable" },
  { id: "learning-completion", label: "Learning completion", definition: "Course/quiz completion rate and skill-tree progress" },
  { id: "trust", label: "Trust", definition: "Approval/appeal decision times, scam detection precision, log verification" },
] as const;

export const PERFORMANCE_BUDGETS = {
  /** Largest contentful paint on mid-tier mobile, ms. */
  lcpMs: 2500,
  /** Interaction to next paint, ms. */
  inpMs: 200,
  /** Cumulative layout shift. */
  cls: 0.1,
  /** Initial JS bundle, KB gzip. */
  initialJsKb: 250,
} as const;
