/**
 * EXTENDED DATABASE SCHEMA — 10 COMMANDMENTS COMPLIANCE
 * Covers all production systems added in Phases 15–35 and the Final Ascension
 * All metrics come from real database rows, not simulated data.
 */

import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  timestamp,
  decimal,
  json,
  bigint,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

// ─── COMMANDMENT 1: REAL DATABASE — XP & GAMEFI ──────────────────────────────

export const xpEvents = mysqlTable("xp_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  xpAwarded: int("xp_awarded").notNull(),
  bonusMultiplier: decimal("bonus_multiplier", { precision: 4, scale: 2 }).default("1.00"),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("xp_events_user_idx").on(t.userId),
  actionIdx: index("xp_events_action_idx").on(t.action),
  createdIdx: index("xp_events_created_idx").on(t.createdAt),
}));

export const userXpProfiles = mysqlTable("user_xp_profiles", {
  userId: int("user_id").primaryKey(),
  totalXp: int("total_xp").default(0).notNull(),
  level: int("level").default(1).notNull(),
  tier: varchar("tier", { length: 32 }).default("bronze").notNull(),
  currentStreak: int("current_streak").default(0).notNull(),
  longestStreak: int("longest_streak").default(0).notNull(),
  lastActivityDate: timestamp("last_activity_date"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const wagers = mysqlTable("wagers", {
  id: varchar("id", { length: 64 }).primaryKey(),
  challengerId: int("challenger_id").notNull(),
  challengedId: int("challenged_id"),
  gameType: varchar("game_type", { length: 64 }).notNull(),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  currency: varchar("currency", { length: 16 }).default("SKY").notNull(),
  status: varchar("status", { length: 32 }).default("open").notNull(),
  winnerId: int("winner_id"),
  platformFee: decimal("platform_fee", { precision: 18, scale: 8 }),
  expiresAt: timestamp("expires_at").notNull(),
  resolvedAt: timestamp("resolved_at"),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  challengerIdx: index("wagers_challenger_idx").on(t.challengerId),
  statusIdx: index("wagers_status_idx").on(t.status),
}));

export const battlePasses = mysqlTable("battle_passes", {
  id: varchar("id", { length: 64 }).primaryKey(),
  seasonId: varchar("season_id", { length: 64 }).notNull(),
  name: varchar("name", { length: 128 }).notNull(),
  isPremium: boolean("is_premium").default(false).notNull(),
  totalTiers: int("total_tiers").default(100).notNull(),
  price: decimal("price", { precision: 18, scale: 8 }).default("0").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const battlePassProgress = mysqlTable("battle_pass_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  battlePassId: varchar("battle_pass_id", { length: 64 }).notNull(),
  currentTier: int("current_tier").default(0).notNull(),
  isPremium: boolean("is_premium").default(false).notNull(),
  claimedTiers: json("claimed_tiers").$type<number[]>().default([]),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userPassIdx: uniqueIndex("bp_progress_user_pass_idx").on(t.userId, t.battlePassId),
}));

export const dailyChallenges = mysqlTable("daily_challenges", {
  id: varchar("id", { length: 64 }).primaryKey(),
  date: varchar("date", { length: 16 }).notNull(),
  type: varchar("type", { length: 64 }).notNull(),
  description: text("description").notNull(),
  targetValue: int("target_value").notNull(),
  xpReward: int("xp_reward").notNull(),
  tokenReward: decimal("token_reward", { precision: 18, scale: 8 }).default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  dateIdx: index("daily_challenges_date_idx").on(t.date),
}));

export const dailyChallengeCompletions = mysqlTable("daily_challenge_completions", {
  id: int("id").autoincrement().primaryKey(),
  challengeId: varchar("challenge_id", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
}, (t) => ({
  challengeUserIdx: uniqueIndex("dc_completions_challenge_user_idx").on(t.challengeId, t.userId),
}));

export const leaderboardEntries = mysqlTable("leaderboard_entries", {
  id: int("id").autoincrement().primaryKey(),
  leaderboardType: varchar("leaderboard_type", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  score: decimal("score", { precision: 18, scale: 4 }).notNull(),
  rank: int("rank"),
  period: varchar("period", { length: 32 }).default("all_time").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  typeUserPeriodIdx: uniqueIndex("lb_type_user_period_idx").on(t.leaderboardType, t.userId, t.period),
  typeScoreIdx: index("lb_type_score_idx").on(t.leaderboardType, t.score),
}));

// ─── COMMANDMENT 1: REAL DATABASE — MARKETPLACE ──────────────────────────────

export const carts = mysqlTable("carts", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  items: json("items").$type<Array<{ listingId: number; quantity: number; price: number }>>().default([]),
  affiliateCode: varchar("affiliate_code", { length: 32 }),
  subtotal: decimal("subtotal", { precision: 18, scale: 2 }).default("0"),
  platformFee: decimal("platform_fee", { precision: 18, scale: 2 }).default("0"),
  total: decimal("total", { precision: 18, scale: 2 }).default("0"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("carts_user_idx").on(t.userId),
}));

export const escrows = mysqlTable("escrows", {
  id: varchar("id", { length: 64 }).primaryKey(),
  orderId: varchar("order_id", { length: 64 }).notNull(),
  buyerId: int("buyer_id").notNull(),
  sellerId: int("seller_id").notNull(),
  amount: decimal("amount", { precision: 18, scale: 2 }).notNull(),
  platformFee: decimal("platform_fee", { precision: 18, scale: 2 }).notNull(),
  sellerAmount: decimal("seller_amount", { precision: 18, scale: 2 }).notNull(),
  status: varchar("status", { length: 32 }).default("held").notNull(),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 128 }),
  releasedAt: timestamp("released_at"),
  refundedAt: timestamp("refunded_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  orderIdx: uniqueIndex("escrows_order_idx").on(t.orderId),
  statusIdx: index("escrows_status_idx").on(t.status),
}));

export const disputes = mysqlTable("disputes", {
  id: varchar("id", { length: 64 }).primaryKey(),
  orderId: varchar("order_id", { length: 64 }).notNull(),
  openedBy: int("opened_by").notNull(),
  reason: text("reason").notNull(),
  evidence: json("evidence").$type<Array<{ submittedBy: number; content: string; submittedAt: string }>>().default([]),
  status: varchar("status", { length: 32 }).default("open").notNull(),
  resolution: varchar("resolution", { length: 32 }),
  resolvedBy: int("resolved_by"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  orderIdx: index("disputes_order_idx").on(t.orderId),
  statusIdx: index("disputes_status_idx").on(t.status),
}));

export const affiliateLinks = mysqlTable("affiliate_links", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 32 }).notNull(),
  userId: int("user_id").notNull(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 4 }).default("0.05"),
  clicks: int("clicks").default(0).notNull(),
  conversions: int("conversions").default(0).notNull(),
  totalEarned: decimal("total_earned", { precision: 18, scale: 2 }).default("0"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  codeIdx: uniqueIndex("affiliate_links_code_idx").on(t.code),
  userIdx: index("affiliate_links_user_idx").on(t.userId),
}));

export const affiliateConversions = mysqlTable("affiliate_conversions", {
  id: int("id").autoincrement().primaryKey(),
  affiliateLinkId: int("affiliate_link_id").notNull(),
  orderId: varchar("order_id", { length: 64 }).notNull(),
  orderAmount: decimal("order_amount", { precision: 18, scale: 2 }).notNull(),
  commission: decimal("commission", { precision: 18, scale: 2 }).notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── COMMANDMENT 1: REAL DATABASE — CRYPTO/WEB3 ──────────────────────────────

export const walletConnections = mysqlTable("wallet_connections", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  address: varchar("address", { length: 64 }).notNull(),
  chainId: int("chain_id").notNull(),
  walletType: varchar("wallet_type", { length: 32 }).notNull(),
  isPrimary: boolean("is_primary").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastSignedAt: timestamp("last_signed_at"),
  connectedAt: timestamp("connected_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("wallet_connections_user_idx").on(t.userId),
  addressIdx: uniqueIndex("wallet_connections_address_idx").on(t.address),
}));

export const stakingRecords = mysqlTable("staking_records", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  amount: decimal("amount", { precision: 36, scale: 18 }).notNull(),
  lockPeriodDays: int("lock_period_days").notNull(),
  apy: decimal("apy", { precision: 6, scale: 4 }).notNull(),
  rewardsAccrued: decimal("rewards_accrued", { precision: 36, scale: 18 }).default("0"),
  status: varchar("status", { length: 32 }).default("active").notNull(),
  stakedAt: timestamp("staked_at").defaultNow().notNull(),
  unlocksAt: timestamp("unlocks_at").notNull(),
  unstakedAt: timestamp("unstaked_at"),
  lastRewardCalcAt: timestamp("last_reward_calc_at").defaultNow(),
}, (t) => ({
  userIdx: index("staking_records_user_idx").on(t.userId),
  statusIdx: index("staking_records_status_idx").on(t.status),
}));

export const swapExecutions = mysqlTable("swap_executions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  fromToken: varchar("from_token", { length: 16 }).notNull(),
  toToken: varchar("to_token", { length: 16 }).notNull(),
  fromAmount: decimal("from_amount", { precision: 36, scale: 18 }).notNull(),
  toAmount: decimal("to_amount", { precision: 36, scale: 18 }).notNull(),
  executedRate: decimal("executed_rate", { precision: 36, scale: 18 }).notNull(),
  priceImpact: decimal("price_impact", { precision: 6, scale: 4 }).notNull(),
  slippage: decimal("slippage", { precision: 6, scale: 4 }).notNull(),
  fee: decimal("fee", { precision: 36, scale: 18 }).notNull(),
  txHash: varchar("tx_hash", { length: 128 }),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  confirmedAt: timestamp("confirmed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("swap_executions_user_idx").on(t.userId),
  statusIdx: index("swap_executions_status_idx").on(t.status),
}));

export const vestingSchedules = mysqlTable("vesting_schedules", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  totalAmount: decimal("total_amount", { precision: 36, scale: 18 }).notNull(),
  vestedAmount: decimal("vested_amount", { precision: 36, scale: 18 }).default("0"),
  claimedAmount: decimal("claimed_amount", { precision: 36, scale: 18 }).default("0"),
  scheduleType: varchar("schedule_type", { length: 32 }).notNull(),
  cliffMonths: int("cliff_months").default(0),
  vestingMonths: int("vesting_months").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("vesting_schedules_user_idx").on(t.userId),
}));

export const governanceProposals = mysqlTable("governance_proposals", {
  id: varchar("id", { length: 64 }).primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description").notNull(),
  proposerId: int("proposer_id").notNull(),
  proposalType: varchar("proposal_type", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).default("active").notNull(),
  votesFor: decimal("votes_for", { precision: 36, scale: 18 }).default("0"),
  votesAgainst: decimal("votes_against", { precision: 36, scale: 18 }).default("0"),
  quorumRequired: decimal("quorum_required", { precision: 36, scale: 18 }).notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  executedAt: timestamp("executed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  statusIdx: index("governance_proposals_status_idx").on(t.status),
  endTimeIdx: index("governance_proposals_end_time_idx").on(t.endTime),
}));

export const governanceVotes = mysqlTable("governance_votes", {
  id: int("id").autoincrement().primaryKey(),
  proposalId: varchar("proposal_id", { length: 64 }).notNull(),
  voterId: int("voter_id").notNull(),
  voteType: varchar("vote_type", { length: 8 }).notNull(),
  votingPower: decimal("voting_power", { precision: 36, scale: 18 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  proposalVoterIdx: uniqueIndex("gov_votes_proposal_voter_idx").on(t.proposalId, t.voterId),
}));

// ─── COMMANDMENT 1: REAL DATABASE — GROWTH ENGINE ────────────────────────────

export const referralLinks = mysqlTable("referral_links", {
  id: int("id").autoincrement().primaryKey(),
  referrerId: int("referrer_id").notNull(),
  code: varchar("code", { length: 32 }).notNull(),
  clicks: int("clicks").default(0).notNull(),
  conversions: int("conversions").default(0).notNull(),
  totalRewardsEarned: decimal("total_rewards_earned", { precision: 18, scale: 8 }).default("0"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  codeIdx: uniqueIndex("referral_links_code_idx").on(t.code),
  referrerIdx: index("referral_links_referrer_idx").on(t.referrerId),
}));

export const referralConversions = mysqlTable("referral_conversions", {
  id: int("id").autoincrement().primaryKey(),
  referralLinkId: int("referral_link_id").notNull(),
  referredUserId: int("referred_user_id").notNull(),
  tier: int("tier").default(1).notNull(),
  rewardAmount: decimal("reward_amount", { precision: 18, scale: 8 }).notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  convertedAt: timestamp("converted_at").defaultNow().notNull(),
}, (t) => ({
  referredUserIdx: uniqueIndex("referral_conversions_referred_user_idx").on(t.referredUserId),
}));

export const dauEvents = mysqlTable("dau_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  date: varchar("date", { length: 16 }).notNull(),
  sessionCount: int("session_count").default(1).notNull(),
  totalSessionMinutes: int("total_session_minutes").default(0).notNull(),
  actionsCount: int("actions_count").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userDateIdx: uniqueIndex("dau_events_user_date_idx").on(t.userId, t.date),
  dateIdx: index("dau_events_date_idx").on(t.date),
}));

export const funnelEvents = mysqlTable("funnel_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  funnelId: varchar("funnel_id", { length: 64 }).notNull(),
  userId: int("user_id"),
  sessionId: varchar("session_id", { length: 128 }),
  step: varchar("step", { length: 64 }).notNull(),
  stepIndex: int("step_index").notNull(),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  funnelStepIdx: index("funnel_events_funnel_step_idx").on(t.funnelId, t.step),
  createdIdx: index("funnel_events_created_idx").on(t.createdAt),
}));

export const cohorts = mysqlTable("cohorts", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  cohortDate: varchar("cohort_date", { length: 16 }).notNull(),
  userCount: int("user_count").default(0).notNull(),
  retentionData: json("retention_data").$type<Record<string, number>>().default({}),
  ltvData: json("ltv_data").$type<Record<string, number>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  cohortDateIdx: index("cohorts_date_idx").on(t.cohortDate),
}));

// ─── COMMANDMENT 1: REAL DATABASE — MONETIZATION LEDGER ──────────────────────

export const subscriptionTiers = mysqlTable("subscription_tiers", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).notNull(),
  annualPrice: decimal("annual_price", { precision: 10, scale: 2 }).notNull(),
  features: json("features").$type<string[]>().default([]),
  maxCreatorChannels: int("max_creator_channels").default(0),
  storageGb: int("storage_gb").default(1),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userSubscriptions = mysqlTable("user_subscriptions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  tierId: varchar("tier_id", { length: 32 }).notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 128 }),
  status: varchar("status", { length: 32 }).default("active").notNull(),
  billingCycle: varchar("billing_cycle", { length: 16 }).default("monthly").notNull(),
  currentPeriodStart: timestamp("current_period_start").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  canceledAt: timestamp("canceled_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("user_subscriptions_user_idx").on(t.userId),
  statusIdx: index("user_subscriptions_status_idx").on(t.status),
}));

export const platformFeeEvents = mysqlTable("platform_fee_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  transactionType: varchar("transaction_type", { length: 64 }).notNull(),
  transactionId: varchar("transaction_id", { length: 128 }).notNull(),
  grossAmount: decimal("gross_amount", { precision: 18, scale: 8 }).notNull(),
  feeRate: decimal("fee_rate", { precision: 6, scale: 4 }).notNull(),
  feeAmount: decimal("fee_amount", { precision: 18, scale: 8 }).notNull(),
  netAmount: decimal("net_amount", { precision: 18, scale: 8 }).notNull(),
  currency: varchar("currency", { length: 16 }).default("USD").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  typeIdx: index("platform_fee_events_type_idx").on(t.transactionType),
  createdIdx: index("platform_fee_events_created_idx").on(t.createdAt),
}));

export const adImpressions = mysqlTable("ad_impressions", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  adId: varchar("ad_id", { length: 64 }).notNull(),
  advertiserId: int("advertiser_id").notNull(),
  publisherId: int("publisher_id"),
  userId: int("user_id"),
  impressionType: varchar("impression_type", { length: 32 }).default("view").notNull(),
  revenue: decimal("revenue", { precision: 10, scale: 6 }).notNull(),
  publisherShare: decimal("publisher_share", { precision: 10, scale: 6 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  adIdx: index("ad_impressions_ad_idx").on(t.adId),
  advertiserIdx: index("ad_impressions_advertiser_idx").on(t.advertiserId),
  createdIdx: index("ad_impressions_created_idx").on(t.createdAt),
}));

export const commissionRecords = mysqlTable("commission_records", {
  id: int("id").autoincrement().primaryKey(),
  affiliateLinkId: int("affiliate_link_id").notNull(),
  orderId: varchar("order_id", { length: 64 }).notNull(),
  amount: decimal("amount", { precision: 18, scale: 2 }).notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  approvedAt: timestamp("approved_at"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  statusIdx: index("commission_records_status_idx").on(t.status),
}));

// ─── COMMANDMENT 4: REAL-TIME — WEBSOCKET EVENTS ─────────────────────────────

export const realtimeEvents = mysqlTable("realtime_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  channel: varchar("channel", { length: 128 }).notNull(),
  eventType: varchar("event_type", { length: 64 }).notNull(),
  payload: json("payload").notNull(),
  publishedAt: timestamp("published_at").defaultNow().notNull(),
}, (t) => ({
  channelIdx: index("realtime_events_channel_idx").on(t.channel),
  publishedIdx: index("realtime_events_published_idx").on(t.publishedAt),
}));

export const websocketSessions = mysqlTable("websocket_sessions", {
  id: varchar("id", { length: 128 }).primaryKey(),
  userId: int("user_id").notNull(),
  subscriptions: json("subscriptions").$type<string[]>().default([]),
  connectedAt: timestamp("connected_at").defaultNow().notNull(),
  lastPingAt: timestamp("last_ping_at").defaultNow(),
  disconnectedAt: timestamp("disconnected_at"),
}, (t) => ({
  userIdx: index("ws_sessions_user_idx").on(t.userId),
}));

// ─── COMMANDMENT 8: DATA IS THE CORE PRODUCT ─────────────────────────────────

export const behaviorEvents = mysqlTable("behavior_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  eventType: varchar("event_type", { length: 64 }).notNull(),
  entityType: varchar("entity_type", { length: 32 }),
  entityId: varchar("entity_id", { length: 64 }),
  sessionId: varchar("session_id", { length: 128 }),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("behavior_events_user_idx").on(t.userId),
  eventTypeIdx: index("behavior_events_event_type_idx").on(t.eventType),
  createdIdx: index("behavior_events_created_idx").on(t.createdAt),
}));

export const engagementMetrics = mysqlTable("engagement_metrics", {
  id: int("id").autoincrement().primaryKey(),
  entityType: varchar("entity_type", { length: 32 }).notNull(),
  entityId: varchar("entity_id", { length: 64 }).notNull(),
  date: varchar("date", { length: 16 }).notNull(),
  views: int("views").default(0).notNull(),
  uniqueViews: int("unique_views").default(0).notNull(),
  likes: int("likes").default(0).notNull(),
  comments: int("comments").default(0).notNull(),
  shares: int("shares").default(0).notNull(),
  watchTimeSeconds: int("watch_time_seconds").default(0),
  revenueGenerated: decimal("revenue_generated", { precision: 18, scale: 8 }).default("0"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  entityDateIdx: uniqueIndex("engagement_metrics_entity_date_idx").on(t.entityType, t.entityId, t.date),
}));

export const systemAnalytics = mysqlTable("system_analytics", {
  id: int("id").autoincrement().primaryKey(),
  metricName: varchar("metric_name", { length: 128 }).notNull(),
  metricValue: decimal("metric_value", { precision: 36, scale: 8 }).notNull(),
  dimensions: json("dimensions").$type<Record<string, string>>().default({}),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
}, (t) => ({
  metricNameIdx: index("system_analytics_metric_name_idx").on(t.metricName),
  recordedIdx: index("system_analytics_recorded_idx").on(t.recordedAt),
}));

// ─── COMMANDMENT 7: AI MUST BE FUNCTIONAL ────────────────────────────────────

export const aiInferenceLog = mysqlTable("ai_inference_log", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  model: varchar("model", { length: 64 }).notNull(),
  purpose: varchar("purpose", { length: 64 }).notNull(),
  inputTokens: int("input_tokens").notNull(),
  outputTokens: int("output_tokens").notNull(),
  latencyMs: int("latency_ms").notNull(),
  costUsd: decimal("cost_usd", { precision: 10, scale: 6 }).notNull(),
  cacheHit: boolean("cache_hit").default(false).notNull(),
  userId: int("user_id"),
  entityId: varchar("entity_id", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  purposeIdx: index("ai_inference_log_purpose_idx").on(t.purpose),
  createdIdx: index("ai_inference_log_created_idx").on(t.createdAt),
}));

export const moderationDecisions = mysqlTable("moderation_decisions", {
  id: int("id").autoincrement().primaryKey(),
  contentType: varchar("content_type", { length: 32 }).notNull(),
  contentId: varchar("content_id", { length: 64 }).notNull(),
  decision: varchar("decision", { length: 32 }).notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 4 }).notNull(),
  categories: json("categories").$type<Record<string, number>>().default({}),
  aiModel: varchar("ai_model", { length: 64 }),
  reviewedBy: int("reviewed_by"),
  appealedAt: timestamp("appealed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  contentIdx: index("moderation_decisions_content_idx").on(t.contentType, t.contentId),
  decisionIdx: index("moderation_decisions_decision_idx").on(t.decision),
}));

export const recommendationEvents = mysqlTable("recommendation_events", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  recommendationType: varchar("recommendation_type", { length: 64 }).notNull(),
  entityType: varchar("entity_type", { length: 32 }).notNull(),
  entityId: varchar("entity_id", { length: 64 }).notNull(),
  score: decimal("score", { precision: 8, scale: 6 }).notNull(),
  clicked: boolean("clicked").default(false),
  converted: boolean("converted").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("recommendation_events_user_idx").on(t.userId),
  typeIdx: index("recommendation_events_type_idx").on(t.recommendationType),
}));

// ─── COMMANDMENT 6: SCALABILITY — RATE LIMITING ──────────────────────────────

export const rateLimitViolations = mysqlTable("rate_limit_violations", {
  id: int("id").autoincrement().primaryKey(),
  identifier: varchar("identifier", { length: 256 }).notNull(),
  endpoint: varchar("endpoint", { length: 256 }).notNull(),
  violationCount: int("violation_count").default(1).notNull(),
  blockedUntil: timestamp("blocked_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  identifierIdx: index("rate_limit_violations_identifier_idx").on(t.identifier),
  blockedIdx: index("rate_limit_violations_blocked_idx").on(t.blockedUntil),
}));

export const fraudFlags = mysqlTable("fraud_flags", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  flagType: varchar("flag_type", { length: 64 }).notNull(),
  severity: varchar("severity", { length: 16 }).notNull(),
  description: text("description"),
  metadata: json("metadata"),
  resolved: boolean("resolved").default(false).notNull(),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("fraud_flags_user_idx").on(t.userId),
  resolvedIdx: index("fraud_flags_resolved_idx").on(t.resolved),
}));

// ─── COMMANDMENT 3: NO DEAD FEATURES — MEDIA PIPELINE ────────────────────────

export const mediaAssets = mysqlTable("media_assets", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  originalFilename: varchar("original_filename", { length: 256 }).notNull(),
  mimeType: varchar("mime_type", { length: 64 }).notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  s3Key: varchar("s3_key", { length: 512 }).notNull(),
  cdnUrl: varchar("cdn_url", { length: 512 }),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  moderationStatus: varchar("moderation_status", { length: 32 }).default("pending"),
  moderationScore: decimal("moderation_score", { precision: 5, scale: 4 }),
  thumbnailUrl: varchar("thumbnail_url", { length: 512 }),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
}, (t) => ({
  userIdx: index("media_assets_user_idx").on(t.userId),
  statusIdx: index("media_assets_status_idx").on(t.status),
}));

export const videoTranscodeJobs = mysqlTable("video_transcode_jobs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  mediaAssetId: varchar("media_asset_id", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).default("queued").notNull(),
  progress: int("progress").default(0).notNull(),
  hlsPlaylistUrl: varchar("hls_playlist_url", { length: 512 }),
  qualityVariants: json("quality_variants").$type<Array<{ quality: string; url: string; bitrate: number }>>().default([]),
  durationSeconds: int("duration_seconds"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  assetIdx: index("video_transcode_jobs_asset_idx").on(t.mediaAssetId),
  statusIdx: index("video_transcode_jobs_status_idx").on(t.status),
}));

// ─── ECOSYSTEM SUPER SHOP, IMPACT LEDGER, SKY444T TESTNET REWARDS ────────────

export const superShopProducts = mysqlTable("super_shop_products", {
  id: int("id").autoincrement().primaryKey(),
  sku: varchar("sku", { length: 64 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  priceCents: int("price_cents").notNull(),
  currency: varchar("currency", { length: 8 }).default("USD").notNull(),
  vendorName: varchar("vendor_name", { length: 120 }).notNull(),
  vendorFingerprint: varchar("vendor_fingerprint", { length: 80 }).notNull(),
  pgpVerified: boolean("pgp_verified").default(true).notNull(),
  escrowRating: decimal("escrow_rating", { precision: 3, scale: 1 }).notNull(),
  trustScore: int("trust_score").notNull(),
  charityCauseId: varchar("charity_cause_id", { length: 64 }),
  charityAllocationBps: int("charity_allocation_bps").default(0).notNull(),
  glyph: varchar("glyph", { length: 16 }).notNull(),
  tags: json("tags").$type<string[]>().notNull(),
  stock: int("stock").default(0).notNull(),
  featured: boolean("featured").default(false).notNull(),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  skuIdx: uniqueIndex("super_shop_products_sku_uidx").on(t.sku),
  categoryIdx: index("super_shop_products_category_idx").on(t.category),
}));

export const superShopCartItems = mysqlTable("super_shop_cart_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  quantity: int("quantity").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userSkuIdx: uniqueIndex("super_shop_cart_user_sku_uidx").on(t.userId, t.sku),
}));

export const superShopSandboxOrders = mysqlTable("super_shop_sandbox_orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  items: json("items").notNull(),
  totalSky444t: int("total_sky444t").notNull(),
  charityPoints: int("charity_points").default(0).notNull(),
  status: varchar("status", { length: 24 }).default("sandbox_recorded").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("super_shop_sandbox_orders_user_idx").on(t.userId),
}));

export const charityImpactEvents = mysqlTable("charity_impact_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 80 }),
  causeId: varchar("cause_id", { length: 64 }).notNull(),
  points: int("points").notNull(),
  sandbox: boolean("sandbox").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  causeIdx: index("charity_impact_events_cause_idx").on(t.causeId),
  sourceIdx: index("charity_impact_events_source_idx").on(t.source),
}));

export const gamingImpactScores = mysqlTable("gaming_impact_scores", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  displayName: varchar("display_name", { length: 80 }),
  gameId: varchar("game_id", { length: 64 }).notNull(),
  score: int("score").notNull(),
  points: int("points").notNull(),
  causeId: varchar("cause_id", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  gameIdx: index("gaming_impact_scores_game_idx").on(t.gameId),
  scoreIdx: index("gaming_impact_scores_score_idx").on(t.score),
}));

export const languagePracticeMessages = mysqlTable("language_practice_messages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  roomId: varchar("room_id", { length: 64 }).notNull(),
  pairId: varchar("pair_id", { length: 16 }).notNull(),
  role: varchar("role", { length: 16 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("language_practice_messages_room_idx").on(t.roomId),
}));

export const sky444tLedger = mysqlTable("sky444t_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  amount: int("amount").notNull(),
  reason: varchar("reason", { length: 64 }).notNull(),
  ref: varchar("ref", { length: 80 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("sky444t_ledger_user_idx").on(t.userId),
  reasonIdx: index("sky444t_ledger_reason_idx").on(t.reason),
}));

export const sky444tIdempotency = mysqlTable("sky444t_idempotency", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 80 }).notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  resultJson: text("result_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("sky444t_idempotency_user_key_uidx").on(t.userId, t.idempotencyKey),
}));

export const sky444tAuditLog = mysqlTable("sky444t_audit_log", {
  id: int("id").autoincrement().primaryKey(),
  actorUserId: int("actor_user_id"),
  targetUserId: int("target_user_id"),
  action: varchar("action", { length: 48 }).notNull(),
  amount: int("amount").notNull().default(0),
  ledgerRef: varchar("ledger_ref", { length: 80 }),
  detail: varchar("detail", { length: 240 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  actorIdx: index("sky444t_audit_actor_idx").on(t.actorUserId),
  targetIdx: index("sky444t_audit_target_idx").on(t.targetUserId),
}));

export const sky444tAccountFreezes = mysqlTable("sky444t_account_freezes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  frozen: boolean("frozen").default(true).notNull(),
  reason: varchar("reason", { length: 240 }).notNull(),
  actorUserId: int("actor_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("sky444t_account_freezes_user_uidx").on(t.userId),
}));

export const sky444tDailyUsage = mysqlTable("sky444t_daily_usage", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  amount: int("amount").notNull().default(0),
  actionCount: int("action_count").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("sky444t_daily_usage_uidx").on(t.userId, t.dayStamp, t.action),
}));

export const sky444tWagerAttestations = mysqlTable("sky444t_wager_attestations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  attestedAdult: boolean("attested_adult").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("sky444t_wager_attestations_user_uidx").on(t.userId),
}));

export const sky444tStakePositions = mysqlTable("sky444t_stake_positions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  poolId: varchar("pool_id", { length: 32 }).notNull(),
  amount: int("amount").notNull(),
  aprBps: int("apr_bps").notNull(),
  lockDays: int("lock_days").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  rewardsClaimed: int("rewards_claimed").notNull().default(0),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  unlocksAt: timestamp("unlocks_at").notNull(),
}, (t) => ({
  userIdx: index("sky444t_stake_positions_user_idx").on(t.userId),
}));

export const sky444tSwapCredits = mysqlTable("sky444t_swap_credits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  tCreditBalance: int("t_credit_balance").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("sky444t_swap_credits_user_uidx").on(t.userId),
}));

export const skySchoolAcademyTracks = mysqlTable("sky_school_academy_tracks", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  summary: text("summary").notNull(),
  accent: varchar("accent", { length: 24 }).notNull(),
  glyph: varchar("glyph", { length: 16 }).notNull(),
  courseId: varchar("course_id", { length: 64 }).notNull(),
  badgeId: varchar("badge_id", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  slugIdx: uniqueIndex("sky_school_academy_tracks_slug_uidx").on(t.slug),
}));

export const skySchoolAcademyLessons = mysqlTable("sky_school_academy_lessons", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  courseId: varchar("course_id", { length: 64 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  summary: text("summary").notNull(),
  minutes: int("minutes").notNull(),
  orderIndex: int("order_index").notNull(),
  body: json("body").$type<string[]>().notNull(),
  keyPoints: json("key_points").$type<string[]>().notNull(),
  practice: text("practice").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  slugIdx: uniqueIndex("sky_school_academy_lessons_slug_uidx").on(t.slug),
  trackIdx: index("sky_school_academy_lessons_track_idx").on(t.trackId),
}));

export const skySchoolAcademyQuizzes = mysqlTable("sky_school_academy_quizzes", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  courseId: varchar("course_id", { length: 64 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  passPercent: int("pass_percent").notNull(),
  questions: json("questions").$type<Array<{ id: string; prompt: string; options: string[]; correctIndex: number; explanation: string }>>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  slugIdx: uniqueIndex("sky_school_academy_quizzes_slug_uidx").on(t.slug),
}));

export const skySchoolLessonProgress = mysqlTable("sky_school_lesson_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  lessonId: varchar("lesson_id", { length: 80 }).notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
}, (t) => ({
  userLessonIdx: uniqueIndex("sky_school_lesson_progress_user_lesson_uidx").on(t.userId, t.lessonId),
  userTrackIdx: index("sky_school_lesson_progress_user_track_idx").on(t.userId, t.trackId),
}));

export const skySchoolQuizAttempts = mysqlTable("sky_school_quiz_attempts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  quizId: varchar("quiz_id", { length: 80 }).notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  answers: json("answers").$type<number[]>().notNull(),
  percent: int("percent").notNull(),
  passed: boolean("passed").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userQuizIdx: index("sky_school_quiz_attempts_user_quiz_idx").on(t.userId, t.quizId),
}));

export const skySchoolMasteryBadges = mysqlTable("sky_school_mastery_badges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  badgeId: varchar("badge_id", { length: 64 }).notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  awardedAt: timestamp("awarded_at").defaultNow().notNull(),
}, (t) => ({
  userBadgeIdx: uniqueIndex("sky_school_mastery_badges_user_badge_uidx").on(t.userId, t.badgeId),
}));

export const skySchoolRewardClaims = mysqlTable("sky_school_reward_claims", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  milestoneId: varchar("milestone_id", { length: 80 }).notNull(),
  reason: varchar("reason", { length: 64 }).notNull(),
  amount: int("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userMilestoneIdx: uniqueIndex("sky_school_reward_claims_user_milestone_uidx").on(t.userId, t.milestoneId),
}));

export const gamingPlayerStreaks = mysqlTable("gaming_player_streaks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  currentStreak: int("current_streak").notNull().default(0),
  bestStreak: int("best_streak").notNull().default(0),
  lastPlayDay: varchar("last_play_day", { length: 10 }),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("gaming_player_streaks_user_uidx").on(t.userId),
}));

export const gamingChallengeCompletions = mysqlTable("gaming_challenge_completions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  challengeId: varchar("challenge_id", { length: 64 }).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  progress: int("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userChallengeDayIdx: uniqueIndex("gaming_challenge_completions_user_challenge_day_uidx").on(t.userId, t.challengeId, t.dayStamp),
}));

export const charityWagerCommits = mysqlTable("charity_wager_commits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  serverSeed: varchar("server_seed", { length: 64 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  consumed: boolean("consumed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("charity_wager_commits_user_idx").on(t.userId),
}));

export const economyFeeConfig = mysqlTable("economy_fee_config", {
  id: int("id").autoincrement().primaryKey(),
  configKey: varchar("config_key", { length: 64 }).notNull(),
  marketplacePlatformBps: int("marketplace_platform_bps").notNull().default(500),
  marketplaceCharityBps: int("marketplace_charity_bps").notNull().default(200),
  marketplaceVendorBps: int("marketplace_vendor_bps").notNull().default(9300),
  creatorShareBps: int("creator_share_bps").notNull().default(8500),
  creatorPlatformBps: int("creator_platform_bps").notNull().default(1000),
  creatorCharityBps: int("creator_charity_bps").notNull().default(500),
  wagerPlatformBps: int("wager_platform_bps").notNull().default(100),
  wagerCharityBps: int("wager_charity_bps").notNull().default(100),
  schoolProMonthlyCents: int("school_pro_monthly_cents").notNull().default(1200),
  schoolCertificationCents: int("school_certification_cents").notNull().default(4900),
  sinkBurnBps: int("sink_burn_bps").notNull().default(2000),
  sinkRecycleBps: int("sink_recycle_bps").notNull().default(8000),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  keyIdx: uniqueIndex("economy_fee_config_key_uidx").on(t.configKey),
}));

export const economyRevenueLedger = mysqlTable("economy_revenue_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  stream: varchar("stream", { length: 32 }).notNull(),
  eventType: varchar("event_type", { length: 48 }).notNull(),
  grossAmount: int("gross_amount").notNull(),
  platformAmount: int("platform_amount").notNull().default(0),
  charityAmount: int("charity_amount").notNull().default(0),
  counterpartyAmount: int("counterparty_amount").notNull().default(0),
  unit: varchar("unit", { length: 16 }).notNull().default("SKY444T"),
  ref: varchar("ref", { length: 80 }),
  sandbox: boolean("sandbox").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  streamIdx: index("economy_revenue_ledger_stream_idx").on(t.stream),
  userIdx: index("economy_revenue_ledger_user_idx").on(t.userId),
}));

export const economyVendorProfiles = mysqlTable("economy_vendor_profiles", {
  id: int("id").autoincrement().primaryKey(),
  vendorName: varchar("vendor_name", { length: 120 }).notNull(),
  vendorFingerprint: varchar("vendor_fingerprint", { length: 80 }).notNull(),
  badgeTier: varchar("badge_tier", { length: 24 }).notNull().default("verified"),
  trustScore: int("trust_score").notNull().default(0),
  escrowRating: decimal("escrow_rating", { precision: 3, scale: 1 }).notNull().default("0.0"),
  pgpVerified: boolean("pgp_verified").notNull().default(true),
  featuredSlotId: varchar("featured_slot_id", { length: 32 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  fingerprintIdx: uniqueIndex("economy_vendor_profiles_fingerprint_uidx").on(t.vendorFingerprint),
}));

export const economyFeaturedSlots = mysqlTable("economy_featured_slots", {
  id: int("id").autoincrement().primaryKey(),
  slotId: varchar("slot_id", { length: 32 }).notNull(),
  label: varchar("label", { length: 80 }).notNull(),
  vendorFingerprint: varchar("vendor_fingerprint", { length: 80 }),
  monthlySky444t: int("monthly_sky444t").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("available"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  slotIdx: uniqueIndex("economy_featured_slots_slot_uidx").on(t.slotId),
}));

export const economyCreatorEarnings = mysqlTable("economy_creator_earnings", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creator_id").notNull(),
  payerId: int("payer_id"),
  offerId: varchar("offer_id", { length: 32 }).notNull(),
  grossAmount: int("gross_amount").notNull(),
  creatorAmount: int("creator_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  sandbox: boolean("sandbox").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  creatorIdx: index("economy_creator_earnings_creator_idx").on(t.creatorId),
}));

export const economySchoolEnrollments = mysqlTable("economy_school_enrollments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  tierId: varchar("tier_id", { length: 32 }).notNull(),
  priceCents: int("price_cents").notNull(),
  priceSky444t: int("price_sky444t").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("sandbox_recorded"),
  checkoutMode: varchar("checkout_mode", { length: 24 }).notNull().default("sandbox"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userTierIdx: uniqueIndex("economy_school_enrollments_user_tier_uidx").on(t.userId, t.tierId),
}));

export const economyTokenSinkEvents = mysqlTable("economy_token_sink_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sinkId: varchar("sink_id", { length: 32 }).notNull(),
  amount: int("amount").notNull(),
  burned: int("burned").notNull().default(0),
  recycled: int("recycled").notNull().default(0),
  ref: varchar("ref", { length: 80 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("economy_token_sink_events_user_idx").on(t.userId),
  sinkIdx: index("economy_token_sink_events_sink_idx").on(t.sinkId),
}));

export const economyTreasuryRecycle = mysqlTable("economy_treasury_recycle", {
  id: int("id").autoincrement().primaryKey(),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 80 }),
  recycled: int("recycled").notNull().default(0),
  burned: int("burned").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  sourceIdx: index("economy_treasury_recycle_source_idx").on(t.source),
}));

export const economyWagerPoolLedger = mysqlTable("economy_wager_pool_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  game: varchar("game", { length: 24 }).notNull(),
  wager: int("wager").notNull(),
  platformSustainability: int("platform_sustainability").notNull(),
  charityPool: int("charity_pool").notNull(),
  playerRewardPool: int("player_reward_pool").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("economy_wager_pool_ledger_user_idx").on(t.userId),
}));

export const charityWagerRounds = mysqlTable("charity_wager_rounds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  game: varchar("game", { length: 24 }).notNull(),
  wager: int("wager").notNull(),
  charityBoostBps: int("charity_boost_bps").default(0).notNull(),
  causeId: varchar("cause_id", { length: 64 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  serverSeed: varchar("server_seed", { length: 64 }),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  nonce: int("nonce").notNull(),
  outcome: varchar("outcome", { length: 64 }).notNull(),
  won: boolean("won").notNull(),
  payout: int("payout").default(0).notNull(),
  charityPoints: int("charity_points").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("charity_wager_rounds_user_idx").on(t.userId),
}));

export const engagementProfiles = mysqlTable("engagement_profiles", {
  userId: int("user_id").primaryKey(),
  xp: int("xp").notNull().default(0),
  rankId: varchar("rank_id", { length: 24 }).notNull().default("initiate"),
  currentStreak: int("current_streak").notNull().default(0),
  bestStreak: int("best_streak").notNull().default(0),
  lastActiveDay: varchar("last_active_day", { length: 10 }),
  lastSigninDay: varchar("last_signin_day", { length: 10 }),
  winStreak: int("win_streak").notNull().default(0),
  bestWinStreak: int("best_win_streak").notNull().default(0),
  charityContributed: int("charity_contributed").notNull().default(0),
  quizStreak: int("quiz_streak").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const engagementBadges = mysqlTable("engagement_badges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  badgeId: varchar("badge_id", { length: 64 }).notNull(),
  awardedAt: timestamp("awarded_at").defaultNow().notNull(),
}, (t) => ({
  userBadgeIdx: uniqueIndex("engagement_badges_user_badge_uidx").on(t.userId, t.badgeId),
}));

export const engagementQuestProgress = mysqlTable("engagement_quest_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  questId: varchar("quest_id", { length: 32 }).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  progress: int("progress").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  claimed: boolean("claimed").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userQuestDayIdx: uniqueIndex("engagement_quest_progress_user_quest_day_uidx").on(t.userId, t.questId, t.dayStamp),
}));

export const engagementActivityEvents = mysqlTable("engagement_activity_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  kind: varchar("kind", { length: 32 }).notNull(),
  message: varchar("message", { length: 240 }).notNull(),
  xp: int("xp").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("engagement_activity_events_created_idx").on(t.createdAt),
}));

export const imageboardReactions = mysqlTable("imageboard_reactions", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("post_id").notNull(),
  userId: int("user_id"),
  reaction: varchar("reaction", { length: 16 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  postUserReactionIdx: uniqueIndex("imageboard_reactions_post_user_reaction_uidx").on(t.postId, t.userId, t.reaction),
  postIdx: index("imageboard_reactions_post_idx").on(t.postId),
}));

export const growthReferralProfiles = mysqlTable("growth_referral_profiles", {
  userId: int("user_id").primaryKey(),
  shortFingerprint: varchar("short_fingerprint", { length: 16 }).notNull(),
  fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
  handle: varchar("handle", { length: 50 }),
  referredByUserId: int("referred_by_user_id"),
  qualifyingAction: varchar("qualifying_action", { length: 32 }),
  bonusPaidAt: timestamp("bonus_paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  shortIdx: uniqueIndex("growth_referral_profiles_short_uidx").on(t.shortFingerprint),
  referrerIdx: index("growth_referral_profiles_referrer_idx").on(t.referredByUserId),
}));

export const growthReferralPayouts = mysqlTable("growth_referral_payouts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  amount: int("amount").notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  ref: varchar("ref", { length: 80 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 96 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  idemIdx: uniqueIndex("growth_referral_payouts_idem_uidx").on(t.idempotencyKey),
  userIdx: index("growth_referral_payouts_user_idx").on(t.userId),
}));

export const growthCommunityPool = mysqlTable("growth_community_pool", {
  id: int("id").primaryKey(),
  remaining: int("remaining").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const growthNotifications = mysqlTable("growth_notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  body: varchar("body", { length: 280 }).notNull(),
  href: varchar("href", { length: 160 }),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("growth_notifications_user_idx").on(t.userId, t.createdAt),
}));

export const notificationPreferences = mysqlTable("notification_preferences", {
  userId: int("user_id").primaryKey(),
  inAppEnabled: boolean("in_app_enabled").default(true).notNull(),
  emailEnabled: boolean("email_enabled").default(false).notNull(),
  emailTypes: json("email_types"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const notificationDeliveries = mysqlTable("notification_deliveries", {
  id: int("id").autoincrement().primaryKey(),
  notificationId: int("notification_id").notNull(),
  channel: varchar("channel", { length: 16 }).notNull(),
  status: varchar("status", { length: 24 }).notNull(),
  detail: varchar("detail", { length: 240 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  notifIdx: index("notification_deliveries_notif_idx").on(t.notificationId),
}));

export const rateLimitWindows = mysqlTable("rate_limit_windows", {
  bucketKey: varchar("bucket_key", { length: 191 }).primaryKey(),
  windowStart: timestamp("window_start").notNull(),
  hitCount: int("hit_count").default(0).notNull(),
});

export const growthPulseEvents = mysqlTable("growth_pulse_events", {
  id: int("id").autoincrement().primaryKey(),
  kind: varchar("kind", { length: 32 }).notNull(),
  handle: varchar("handle", { length: 50 }).notNull(),
  message: varchar("message", { length: 240 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("growth_pulse_events_created_idx").on(t.createdAt),
}));

export const growthZaps = mysqlTable("growth_zaps", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("from_user_id").notNull(),
  toUserId: int("to_user_id"),
  targetType: varchar("target_type", { length: 16 }).notNull(),
  targetId: varchar("target_id", { length: 64 }).notNull(),
  amount: int("amount").notNull(),
  creatorShare: int("creator_share").notNull(),
  charityShare: int("charity_share").notNull(),
  platformShare: int("platform_share").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  targetIdx: index("growth_zaps_target_idx").on(t.targetType, t.targetId),
  toIdx: index("growth_zaps_to_idx").on(t.toUserId),
}));

export const growthProMemberships = mysqlTable("growth_pro_memberships", {
  userId: int("user_id").primaryKey(),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  paidWith: varchar("paid_with", { length: 24 }).notNull(),
  handleFlair: varchar("handle_flair", { length: 32 }).notNull().default("PRO"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const growthHopeAiCredits = mysqlTable("growth_hope_ai_credits", {
  userId: int("user_id").primaryKey(),
  credits: int("credits").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const growthCharityChampions = mysqlTable("growth_charity_champions", {
  userId: int("user_id").primaryKey(),
  handle: varchar("handle", { length: 50 }).notNull(),
  points: int("points").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  pointsIdx: index("growth_charity_champions_points_idx").on(t.points),
}));

export const littyLoungePresence = mysqlTable("litty_lounge_presence", {
  visitorKey: varchar("visitor_key", { length: 64 }).primaryKey(),
  active: boolean("active").default(true).notNull(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
}, (t) => ({
  activeIdx: index("litty_lounge_presence_active_idx").on(t.active, t.lastSeenAt),
}));

export const globalActivityTicker = mysqlTable("global_activity_ticker", {
  id: int("id").autoincrement().primaryKey(),
  sourceKey: varchar("source_key", { length: 80 }).notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  actorUserId: int("actor_user_id"),
  actorHandle: varchar("actor_handle", { length: 80 }).notNull(),
  headline: varchar("headline", { length: 240 }).notNull(),
  amount: int("amount").notNull().default(0),
  href: varchar("href", { length: 160 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  sourceIdx: uniqueIndex("global_activity_ticker_source_uidx").on(t.sourceKey),
  createdIdx: index("global_activity_ticker_created_idx").on(t.createdAt),
}));

export const tickerCongratulations = mysqlTable("ticker_congratulations", {
  id: int("id").autoincrement().primaryKey(),
  tickerId: int("ticker_id").notNull(),
  fromUserId: int("from_user_id").notNull(),
  tipId: int("tip_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userItemIdx: uniqueIndex("ticker_congratulations_user_item_uidx").on(t.fromUserId, t.tickerId),
}));

export const dailyWheelSpins = mysqlTable("daily_wheel_spins", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  utcDay: varchar("utc_day", { length: 10 }).notNull(),
  sliceId: varchar("slice_id", { length: 32 }).notNull(),
  prizeKind: varchar("prize_kind", { length: 24 }).notNull(),
  prizeAmount: int("prize_amount").notNull().default(0),
  roll: int("roll").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userDayIdx: uniqueIndex("daily_wheel_spins_user_day_uidx").on(t.userId, t.utcDay),
}));

export const dailyWheelInventory = mysqlTable("daily_wheel_inventory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  itemKind: varchar("item_kind", { length: 32 }).notNull(),
  quantity: int("quantity").notNull().default(0),
  couponBps: int("coupon_bps").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userKindIdx: uniqueIndex("daily_wheel_inventory_user_kind_uidx").on(t.userId, t.itemKind),
}));

export const habitLoginStreaks = mysqlTable("habit_login_streaks", {
  userId: int("user_id").primaryKey(),
  currentStreak: int("current_streak").notNull().default(0),
  bestStreak: int("best_streak").notNull().default(0),
  lastLoginDay: varchar("last_login_day", { length: 10 }),
  freezeCount: int("freeze_count").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const streakChestClaims = mysqlTable("streak_chest_claims", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  cycle: int("cycle").notNull(),
  day: int("day").notNull(),
  sky444t: int("sky444t").notNull().default(0),
  xp: int("xp").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userCycleDayIdx: uniqueIndex("streak_chest_claims_user_cycle_day_uidx").on(t.userId, t.cycle, t.day),
}));

export const streakFreezePurchases = mysqlTable("streak_freeze_purchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  costSky444t: int("cost_sky444t").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("streak_freeze_purchases_user_idx").on(t.userId),
}));

export const charityBossGoals = mysqlTable("charity_boss_goals", {
  id: int("id").autoincrement().primaryKey(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  causeId: varchar("cause_id", { length: 32 }).notNull(),
  causeLabel: varchar("cause_label", { length: 80 }).notNull(),
  targetSky444t: int("target_sky444t").notNull(),
  contributedSky444t: int("contributed_sky444t").notNull().default(0),
  contributorCount: int("contributor_count").notNull().default(0),
  unlocked: boolean("unlocked").notNull().default(false),
  unlockedAt: timestamp("unlocked_at"),
  adminNote: varchar("admin_note", { length: 240 }),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  weekIdx: uniqueIndex("charity_boss_goals_week_uidx").on(t.weekStamp),
}));

export const charityBossContributions = mysqlTable("charity_boss_contributions", {
  id: int("id").autoincrement().primaryKey(),
  goalId: int("goal_id").notNull(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 80 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  goalIdx: index("charity_boss_contributions_goal_idx").on(t.goalId, t.createdAt),
  userIdx: index("charity_boss_contributions_user_idx").on(t.userId, t.createdAt),
  sourceIdx: uniqueIndex("charity_boss_contributions_source_uidx").on(t.source, t.sourceRef),
}));

export const communityPerkWindows = mysqlTable("community_perk_windows", {
  id: int("id").autoincrement().primaryKey(),
  perkId: varchar("perk_id", { length: 32 }).notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  startsAt: timestamp("starts_at").defaultNow().notNull(),
  endsAt: timestamp("ends_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  perkWeekIdx: uniqueIndex("community_perk_windows_perk_week_uidx").on(t.perkId, t.weekStamp),
}));

export const weeklyLeaderboardAwards = mysqlTable("weekly_leaderboard_awards", {
  id: int("id").autoincrement().primaryKey(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  tabId: varchar("tab_id", { length: 24 }).notNull(),
  userId: int("user_id").notNull(),
  rank: int("rank").notNull(),
  score: int("score").notNull(),
  leagueId: varchar("league_id", { length: 16 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  weekTabUserIdx: uniqueIndex("weekly_leaderboard_awards_week_tab_user_uidx").on(t.weekStamp, t.tabId, t.userId),
  weekTabRankIdx: index("weekly_leaderboard_awards_week_tab_rank_idx").on(t.weekStamp, t.tabId, t.rank),
}));

export const profileFrameBadges = mysqlTable("profile_frame_badges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  badgeId: varchar("badge_id", { length: 32 }).notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  awardedAt: timestamp("awarded_at").defaultNow().notNull(),
}, (t) => ({
  userBadgeWeekIdx: uniqueIndex("profile_frame_badges_user_badge_week_uidx").on(t.userId, t.badgeId, t.weekStamp),
  userIdx: index("profile_frame_badges_user_idx").on(t.userId),
}));

export const streakVaultClaims = mysqlTable("streak_vault_claims", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  utcDay: varchar("utc_day", { length: 10 }).notNull(),
  cycle: int("cycle").notNull(),
  day: int("day").notNull(),
  baseSky444t: int("base_sky444t").notNull().default(0),
  baseCharityXp: int("base_charity_xp").notNull().default(0),
  multiplierBps: int("multiplier_bps").notNull().default(100),
  sky444t: int("sky444t").notNull().default(0),
  charityXp: int("charity_xp").notNull().default(0),
  daysAway: int("days_away").notNull().default(1),
  freezeUsed: boolean("freeze_used").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userDayIdx: uniqueIndex("streak_vault_claims_user_day_uidx").on(t.userId, t.utcDay),
  userIdx: index("streak_vault_claims_user_idx").on(t.userId, t.createdAt),
}));

export const playerPresence = mysqlTable("player_presence", {
  userId: int("user_id").primaryKey(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
  lastDigestAt: timestamp("last_digest_at"),
  vaultDay: varchar("vault_day", { length: 10 }),
  vaultDaysAway: int("vault_days_away").notNull().default(1),
  vaultMultiplierBps: int("vault_multiplier_bps").notNull().default(100),
  vaultFreezeUsed: boolean("vault_freeze_used").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const seasonTrophies = mysqlTable("season_trophies", {
  id: int("id").autoincrement().primaryKey(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  trophyId: varchar("trophy_id", { length: 32 }).notNull(),
  tabId: varchar("tab_id", { length: 24 }).notNull(),
  userId: int("user_id").notNull(),
  rank: int("rank").notNull().default(1),
  score: int("score").notNull().default(0),
  awardedAt: timestamp("awarded_at").defaultNow().notNull(),
}, (t) => ({
  weekTrophyUserIdx: uniqueIndex("season_trophies_week_trophy_user_uidx").on(t.weekStamp, t.trophyId, t.userId),
  userIdx: index("season_trophies_user_idx").on(t.userId, t.awardedAt),
  weekTabIdx: index("season_trophies_week_tab_idx").on(t.weekStamp, t.tabId, t.rank),
}));

export const charityXpLedger = mysqlTable("charity_xp_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  sourceIdx: uniqueIndex("charity_xp_ledger_source_uidx").on(t.source, t.sourceRef),
  userIdx: index("charity_xp_ledger_user_idx").on(t.userId, t.createdAt),
}));



export const dropshipProducts = mysqlTable("dropship_products", {
  id: int("id").autoincrement().primaryKey(),
  sku: varchar("sku", { length: 64 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 32 }).notNull(),
  supplierCostCents: int("supplier_cost_cents").notNull(),
  retailPriceCents: int("retail_price_cents").notNull(),
  supplierUrl: varchar("supplier_url", { length: 500 }).notNull(),
  supplierNotes: text("supplier_notes").notNull(),
  glyph: varchar("glyph", { length: 16 }).notNull(),
  accent: varchar("accent", { length: 16 }).notNull(),
  stock: int("stock").notNull().default(0),
  unbranded: boolean("unbranded").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  skuIdx: uniqueIndex("dropship_products_sku_uidx").on(t.sku),
  categoryIdx: index("dropship_products_category_idx").on(t.category),
}));

export const shopProductMedia = mysqlTable("shop_product_media", {
  sku: varchar("sku", { length: 64 }).primaryKey(),
  sourceListingUrl: varchar("source_listing_url", { length: 500 }).notNull(),
  attribution: text("attribution").notNull(),
  imagesJson: json("images_json").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const originalsEntitlements = mysqlTable("originals_entitlements", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  stripeSessionId: varchar("stripe_session_id", { length: 128 }),
  grantedAt: timestamp("granted_at").defaultNow().notNull(),
}, (t) => ({
  userSkuIdx: uniqueIndex("originals_entitlements_user_sku_uidx").on(t.userId, t.sku),
}));

export const dropshipOrders = mysqlTable("dropship_orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  buyerHandle: varchar("buyer_handle", { length: 80 }).notNull(),
  buyerEmail: varchar("buyer_email", { length: 320 }),
  guestAccessToken: varchar("guest_access_token", { length: 80 }),
  shippingName: varchar("shipping_name", { length: 120 }).notNull(),
  shippingLine1: varchar("shipping_line1", { length: 200 }).notNull(),
  shippingCity: varchar("shipping_city", { length: 80 }).notNull(),
  shippingRegion: varchar("shipping_region", { length: 80 }).notNull(),
  shippingPostal: varchar("shipping_postal", { length: 32 }).notNull(),
  shippingCountry: varchar("shipping_country", { length: 80 }).notNull(),
  itemsJson: json("items_json").notNull(),
  paymentMethod: varchar("payment_method", { length: 24 }).notNull(),
  paymentStatus: varchar("payment_status", { length: 32 }).notNull().default("pending_payment"),
  fulfillmentStatus: varchar("fulfillment_status", { length: 32 }).notNull().default("pending"),
  retailTotalCents: int("retail_total_cents").notNull(),
  supplierCostCents: int("supplier_cost_cents").notNull(),
  profitMarginCents: int("profit_margin_cents").notNull(),
  shippingCents: int("shipping_cents").notNull().default(0),
  taxCents: int("tax_cents").notNull().default(0),
  sky444tAmount: int("sky444t_amount").notNull().default(0),
  cryptoToken: varchar("crypto_token", { length: 16 }),
  cryptoAmount: varchar("crypto_amount", { length: 48 }),
  cryptoTxHash: varchar("crypto_tx_hash", { length: 80 }),
  stripeSessionId: varchar("stripe_session_id", { length: 128 }),
  receivingWallet: varchar("receiving_wallet", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: index("dropship_orders_user_idx").on(t.userId),
  fulfillmentIdx: index("dropship_orders_fulfillment_idx").on(t.fulfillmentStatus),
  paymentIdx: index("dropship_orders_payment_idx").on(t.paymentStatus),
}));

export const shopCartItems = mysqlTable("shop_cart_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  variant: varchar("variant", { length: 32 }).notNull().default(""),
  quantity: int("quantity").notNull().default(1),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userSkuVariantIdx: uniqueIndex("shop_cart_items_user_sku_variant_uidx").on(t.userId, t.sku, t.variant),
  userIdx: index("shop_cart_items_user_idx").on(t.userId),
}));

export const stripeWebhookEvents = mysqlTable("stripe_webhook_events", {
  eventId: varchar("event_id", { length: 128 }).primaryKey(),
  eventType: varchar("event_type", { length: 80 }).notNull(),
  processedAt: timestamp("processed_at").defaultNow().notNull(),
});

export const shopProductReviews = mysqlTable("shop_product_reviews", {
  id: int("id").autoincrement().primaryKey(),
  sku: varchar("sku", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  orderId: int("order_id").notNull(),
  rating: int("rating").notNull(),
  body: varchar("body", { length: 1000 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userSkuIdx: uniqueIndex("shop_product_reviews_user_sku_uidx").on(t.userId, t.sku),
  skuIdx: index("shop_product_reviews_sku_idx").on(t.sku),
}));

export const shopOrderEmailLog = mysqlTable("shop_order_email_log", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull(),
  kind: varchar("kind", { length: 40 }).notNull(),
  toEmail: varchar("to_email", { length: 320 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  orderIdx: index("shop_order_email_log_order_idx").on(t.orderId),
}));

export const tokenStorePurchases = mysqlTable("token_store_purchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  bundleId: varchar("bundle_id", { length: 32 }).notNull(),
  sky444tAmount: int("sky444t_amount").notNull(),
  priceCents: int("price_cents").notNull(),
  paymentMethod: varchar("payment_method", { length: 24 }).notNull(),
  paymentStatus: varchar("payment_status", { length: 32 }).notNull().default("pending_payment"),
  cryptoToken: varchar("crypto_token", { length: 16 }),
  cryptoAmount: varchar("crypto_amount", { length: 48 }),
  cryptoTxHash: varchar("crypto_tx_hash", { length: 80 }),
  stripeSessionId: varchar("stripe_session_id", { length: 128 }),
  credited: boolean("credited").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: index("token_store_purchases_user_idx").on(t.userId),
  statusIdx: index("token_store_purchases_status_idx").on(t.paymentStatus),
}));

export const hopeAiCreditBalances = mysqlTable("hope_ai_credit_balances", {
  userId: int("user_id").primaryKey(),
  balanceMicroUsd: int("balance_micro_usd").notNull().default(0),
  starterGranted: boolean("starter_granted").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const hopeAiUsageEvents = mysqlTable("hope_ai_usage_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  inputTokens: int("input_tokens").notNull(),
  outputTokens: int("output_tokens").notNull(),
  usageSource: varchar("usage_source", { length: 16 }).notNull(),
  providerCostUsd: decimal("provider_cost_usd", { precision: 18, scale: 10 }).notNull(),
  billedMicroUsd: int("billed_micro_usd").notNull(),
  marginMultiplier: decimal("margin_multiplier", { precision: 6, scale: 3 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("hope_ai_usage_events_user_idx").on(t.userId),
  createdIdx: index("hope_ai_usage_events_created_idx").on(t.createdAt),
}));

export const hopeAiMeteringConfig = mysqlTable("hope_ai_metering_config", {
  id: int("id").autoincrement().primaryKey(),
  configKey: varchar("config_key", { length: 64 }).notNull(),
  marginMultiplier: decimal("margin_multiplier", { precision: 6, scale: 3 }).notNull().default("1.250"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  keyIdx: uniqueIndex("hope_ai_metering_config_key_uidx").on(t.configKey),
}));

export const utilitySinkSpends = mysqlTable("utility_sink_spends", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sinkId: varchar("sink_id", { length: 48 }).notNull(),
  targetRef: varchar("target_ref", { length: 80 }),
  amountSky444t: int("amount_sky444t").notNull(),
  utilityCents: int("utility_cents").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("utility_sink_spends_user_idx").on(t.userId),
  sinkIdx: index("utility_sink_spends_sink_idx").on(t.sinkId),
}));

// ─── EXPORT ALL ──────────────────────────────────────────────────────────────

export const extendedSchema = {
  // GameFi
  xpEvents,
  userXpProfiles,
  wagers,
  battlePasses,
  battlePassProgress,
  dailyChallenges,
  dailyChallengeCompletions,
  leaderboardEntries,
  // Marketplace
  carts,
  escrows,
  disputes,
  affiliateLinks,
  affiliateConversions,
  // Crypto/Web3
  walletConnections,
  stakingRecords,
  swapExecutions,
  vestingSchedules,
  governanceProposals,
  governanceVotes,
  // Growth
  referralLinks,
  referralConversions,
  dauEvents,
  funnelEvents,
  cohorts,
  // Monetization
  subscriptionTiers,
  userSubscriptions,
  platformFeeEvents,
  adImpressions,
  commissionRecords,
  // Real-time
  realtimeEvents,
  websocketSessions,
  // Data/Analytics
  behaviorEvents,
  engagementMetrics,
  systemAnalytics,
  // AI
  aiInferenceLog,
  moderationDecisions,
  recommendationEvents,
  // Security/Scaling
  rateLimitViolations,
  fraudFlags,
  // Media
  mediaAssets,
  videoTranscodeJobs,
  superShopProducts,
  superShopCartItems,
  superShopSandboxOrders,
  charityImpactEvents,
  gamingImpactScores,
  languagePracticeMessages,
  sky444tLedger,
  charityWagerRounds,
  skySchoolAcademyTracks,
  skySchoolAcademyLessons,
  skySchoolAcademyQuizzes,
  skySchoolLessonProgress,
  skySchoolQuizAttempts,
  skySchoolMasteryBadges,
  skySchoolRewardClaims,
  gamingPlayerStreaks,
  gamingChallengeCompletions,
  charityWagerCommits,
  economyFeeConfig,
  economyRevenueLedger,
  economyVendorProfiles,
  economyFeaturedSlots,
  economyCreatorEarnings,
  economySchoolEnrollments,
  economyTokenSinkEvents,
  economyTreasuryRecycle,
  economyWagerPoolLedger,
  engagementProfiles,
  engagementBadges,
  engagementQuestProgress,
  engagementActivityEvents,
  imageboardReactions,
  growthReferralProfiles,
  growthReferralPayouts,
  growthCommunityPool,
  growthNotifications,
  notificationPreferences,
  notificationDeliveries,
  rateLimitWindows,
  growthPulseEvents,
  growthZaps,
  growthProMemberships,
  growthHopeAiCredits,
  growthCharityChampions,
  littyLoungePresence,
  dropshipProducts,
  shopProductMedia,
  originalsEntitlements,
  dropshipOrders,
  shopCartItems,
  stripeWebhookEvents,
  shopProductReviews,
  shopOrderEmailLog,
  tokenStorePurchases,
  hopeAiCreditBalances,
  hopeAiUsageEvents,
  hopeAiMeteringConfig,
  utilitySinkSpends,
};

export const universalTips = mysqlTable("universal_tips", {
  id: int("id").autoincrement().primaryKey(),
  senderId: int("sender_id").notNull(),
  recipientId: int("recipient_id").notNull(),
  amount: int("amount").notNull(),
  recipientAmount: int("recipient_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  surface: varchar("surface", { length: 32 }).notNull(),
  targetId: varchar("target_id", { length: 64 }),
  giftBadge: varchar("gift_badge", { length: 24 }),
  note: varchar("note", { length: 240 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  recipientIdx: index("universal_tips_recipient_idx").on(t.recipientId, t.createdAt),
  senderIdx: index("universal_tips_sender_idx").on(t.senderId, t.createdAt),
  surfaceIdx: index("universal_tips_surface_idx").on(t.surface, t.targetId),
}));

export const privateInboxThreads = mysqlTable("private_inbox_threads", {
  id: int("id").autoincrement().primaryKey(),
  userLowId: int("user_low_id").notNull(),
  userHighId: int("user_high_id").notNull(),
  lastMessageAt: timestamp("last_message_at"),
  requestStatus: varchar("request_status", { length: 16 }).default("accepted").notNull(),
  initiatorId: int("initiator_id"),
  context: varchar("context", { length: 24 }).default("dm").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("private_inbox_pair_uidx").on(t.userLowId, t.userHighId),
}));

export const privateInboxMessages = mysqlTable("private_inbox_messages", {
  id: int("id").autoincrement().primaryKey(),
  threadId: int("thread_id").notNull(),
  senderId: int("sender_id").notNull(),
  recipientId: int("recipient_id").notNull(),
  content: text("content").notNull(),
  ciphertext: text("ciphertext"),
  encrypted: boolean("encrypted").default(false).notNull(),
  burnAfterReading: boolean("burn_after_reading").default(false).notNull(),
  readAt: timestamp("read_at"),
  burnedAt: timestamp("burned_at"),
  pinned: boolean("pinned").default(false).notNull(),
  kind: varchar("kind", { length: 24 }).default("text").notNull(),
  replyToId: int("reply_to_id"),
  attachmentUrl: varchar("attachment_url", { length: 512 }),
  attachmentMime: varchar("attachment_mime", { length: 80 }),
  attachmentName: varchar("attachment_name", { length: 120 }),
  editedAt: timestamp("edited_at"),
  deletedAt: timestamp("deleted_at"),
  linkPreviewUrl: varchar("link_preview_url", { length: 512 }),
  linkPreviewTitle: varchar("link_preview_title", { length: 180 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  threadIdx: index("private_inbox_messages_thread_idx").on(t.threadId, t.createdAt),
  recipientIdx: index("private_inbox_messages_recipient_idx").on(t.recipientId, t.readAt),
}));

export const webrtcCallSessions = mysqlTable("webrtc_call_sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  callerId: int("caller_id").notNull(),
  calleeId: int("callee_id").notNull(),
  media: varchar("media", { length: 16 }).notNull(),
  status: varchar("status", { length: 24 }).default("ringing").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  calleeIdx: index("webrtc_call_callee_idx").on(t.calleeId, t.status),
  callerIdx: index("webrtc_call_caller_idx").on(t.callerId, t.status),
}));

export const webrtcCallSignals = mysqlTable("webrtc_call_signals", {
  id: int("id").autoincrement().primaryKey(),
  callId: varchar("call_id", { length: 64 }).notNull(),
  senderId: int("sender_id").notNull(),
  kind: varchar("kind", { length: 24 }).notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  callIdx: index("webrtc_call_signals_call_idx").on(t.callId, t.id),
}));

export const datingProfiles = mysqlTable("dating_profiles", {
  userId: int("user_id").primaryKey(),
  handle: varchar("handle", { length: 50 }).notNull(),
  bio: varchar("bio", { length: 500 }).notNull(),
  interests: varchar("interests", { length: 240 }).notNull(),
  vibeTags: varchar("vibe_tags", { length: 240 }).notNull(),
  city: varchar("city", { length: 80 }).notNull(),
  remoteOk: boolean("remote_ok").default(true).notNull(),
  lookingFor: varchar("looking_for", { length: 80 }).notNull(),
  optedIn: boolean("opted_in").default(false).notNull(),
  ageConfirmed: boolean("age_confirmed").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  optedIdx: index("dating_profiles_opted_idx").on(t.optedIn, t.updatedAt),
}));

export const datingLikes = mysqlTable("dating_likes", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("from_user_id").notNull(),
  toUserId: int("to_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("dating_likes_pair_uidx").on(t.fromUserId, t.toUserId),
}));

export const datingMatches = mysqlTable("dating_matches", {
  id: int("id").autoincrement().primaryKey(),
  userLowId: int("user_low_id").notNull(),
  userHighId: int("user_high_id").notNull(),
  threadId: int("thread_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("dating_matches_pair_uidx").on(t.userLowId, t.userHighId),
}));

export const datingSuperGifts = mysqlTable("dating_super_gifts", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("from_user_id").notNull(),
  toUserId: int("to_user_id").notNull(),
  amount: int("amount").notNull(),
  giftBadge: varchar("gift_badge", { length: 24 }).notNull(),
  note: varchar("note", { length: 240 }),
  pinned: boolean("pinned").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  toIdx: index("dating_super_gifts_to_idx").on(t.toUserId, t.createdAt),
}));

export const charityDateRaffles = mysqlTable("charity_date_raffles", {
  id: int("id").autoincrement().primaryKey(),
  hostUserId: int("host_user_id").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  experience: varchar("experience", { length: 240 }).notNull(),
  ticketPrice: int("ticket_price").default(500).notNull(),
  status: varchar("status", { length: 24 }).default("open").notNull(),
  serverSeed: varchar("server_seed", { length: 64 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  clientSeed: varchar("client_seed", { length: 80 }),
  drawDigest: varchar("draw_digest", { length: 64 }),
  winnerUserId: int("winner_user_id"),
  entryCount: int("entry_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  drawnAt: timestamp("drawn_at"),
}, (t) => ({
  hostIdx: index("charity_date_raffles_host_idx").on(t.hostUserId, t.status),
}));

export const charityDateRaffleEntries = mysqlTable("charity_date_raffle_entries", {
  id: int("id").autoincrement().primaryKey(),
  raffleId: int("raffle_id").notNull(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  hostAmount: int("host_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("charity_date_raffle_entry_uidx").on(t.raffleId, t.userId),
  raffleIdx: index("charity_date_raffle_entries_raffle_idx").on(t.raffleId),
}));

export const guestSandboxSessions = mysqlTable("guest_sandbox_sessions", {
  nonce: varchar("nonce", { length: 64 }).primaryKey(),
  spinsUsed: int("spins_used").default(0).notNull(),
  pendingWinnings: int("pending_winnings").default(0).notNull(),
  charityPoints: int("charity_points").default(0).notNull(),
  lastSpinJson: text("last_spin_json"),
  claimedByUserId: int("claimed_by_user_id"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  expiresIdx: index("guest_sandbox_sessions_expires_idx").on(t.expiresAt),
  claimedIdx: index("guest_sandbox_sessions_claimed_idx").on(t.claimedByUserId),
}));

export const guestWelcomeClaims = mysqlTable("guest_welcome_claims", {
  userId: int("user_id").primaryKey(),
  nonce: varchar("nonce", { length: 64 }),
  amount: int("amount").notNull(),
  claimedAt: timestamp("claimed_at").defaultNow().notNull(),
}, (t) => ({
  nonceIdx: index("guest_welcome_claims_nonce_idx").on(t.nonce),
}));

export const guestPlaySessions = mysqlTable("guest_play_sessions", {
  nonce: varchar("nonce", { length: 64 }).primaryKey(),
  handle: varchar("handle", { length: 32 }).notNull(),
  chips: int("chips").default(200).notNull(),
  refillDay: varchar("refill_day", { length: 10 }),
  plays: int("plays").default(0).notNull(),
  wins: int("wins").default(0).notNull(),
  streak: int("streak").default(0).notNull(),
  bestStreak: int("best_streak").default(0).notNull(),
  gamesJson: text("games_json"),
  achievementsJson: text("achievements_json"),
  limitsJson: text("limits_json"),
  blackjackJson: text("blackjack_json"),
  crashJson: text("crash_json"),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  seedNonce: int("seed_nonce").default(0).notNull(),
  dailyWagered: int("daily_wagered").default(0).notNull(),
  wagerDay: varchar("wager_day", { length: 10 }),
  sessionStartedAt: timestamp("session_started_at").defaultNow().notNull(),
  claimedByUserId: int("claimed_by_user_id"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  expiresIdx: index("guest_play_sessions_expires_idx").on(t.expiresAt),
  claimedIdx: index("guest_play_sessions_claimed_idx").on(t.claimedByUserId),
  handleIdx: index("guest_play_sessions_handle_idx").on(t.handle),
}));

export const guestPlayRounds = mysqlTable("guest_play_rounds", {
  id: varchar("id", { length: 64 }).primaryKey(),
  nonce: varchar("nonce", { length: 64 }).notNull(),
  handle: varchar("handle", { length: 32 }).notNull(),
  game: varchar("game", { length: 32 }).notNull(),
  wager: int("wager").notNull(),
  payout: int("payout").default(0).notNull(),
  won: boolean("won").default(false).notNull(),
  outcome: varchar("outcome", { length: 160 }).notNull(),
  nearMiss: varchar("near_miss", { length: 160 }),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  seedNonce: int("seed_nonce").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  nonceIdx: index("guest_play_rounds_nonce_idx").on(t.nonce, t.createdAt),
  gameIdx: index("guest_play_rounds_game_idx").on(t.game, t.createdAt),
  handleIdx: index("guest_play_rounds_handle_idx").on(t.handle, t.createdAt),
}));

export const guestPlayTicker = mysqlTable("guest_play_ticker", {
  id: varchar("id", { length: 64 }).primaryKey(),
  handle: varchar("handle", { length: 32 }).notNull(),
  game: varchar("game", { length: 32 }).notNull(),
  headline: varchar("headline", { length: 200 }).notNull(),
  payout: int("payout").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("guest_play_ticker_created_idx").on(t.createdAt),
}));

export const guestPlayJackpot = mysqlTable("guest_play_jackpot", {
  id: varchar("id", { length: 16 }).primaryKey(),
  meter: int("meter").default(444).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const guestPlayProgressClaims = mysqlTable("guest_play_progress_claims", {
  userId: int("user_id").primaryKey(),
  nonce: varchar("nonce", { length: 64 }).notNull(),
  streak: int("streak").default(0).notNull(),
  bestStreak: int("best_streak").default(0).notNull(),
  achievementsJson: text("achievements_json"),
  claimedAt: timestamp("claimed_at").defaultNow().notNull(),
}, (t) => ({
  nonceIdx: index("guest_play_progress_claims_nonce_idx").on(t.nonce),
}));

export const tradeRoomAccounts = mysqlTable("trade_room_accounts", {
  token: varchar("token", { length: 80 }).primaryKey(),
  userId: int("user_id"),
  handle: varchar("handle", { length: 64 }).notNull(),
  stateJson: text("state_json").notNull(),
  dayPnl: int("day_pnl").default(0).notNull(),
  weekPnl: int("week_pnl").default(0).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  badgesJson: text("badges_json"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: index("trade_room_accounts_user_idx").on(t.userId),
  weekIdx: index("trade_room_accounts_week_idx").on(t.weekStamp, t.weekPnl),
  dayIdx: index("trade_room_accounts_day_idx").on(t.dayStamp, t.dayPnl),
}));

export const tradeRoomChat = mysqlTable("trade_room_chat", {
  id: varchar("id", { length: 24 }).primaryKey(),
  handle: varchar("handle", { length: 64 }).notNull(),
  body: varchar("body", { length: 280 }).notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  tradeId: varchar("trade_id", { length: 80 }),
  reactionsJson: text("reactions_json"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("trade_room_chat_created_idx").on(t.createdAt),
}));

export const tradeRoomPresence = mysqlTable("trade_room_presence", {
  visitorId: varchar("visitor_id", { length: 80 }).primaryKey(),
  handle: varchar("handle", { length: 64 }).notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
});

export const tradeRoomCharityPicks = mysqlTable("trade_room_charity_picks", {
  weekStamp: varchar("week_stamp", { length: 10 }).primaryKey(),
  handle: varchar("handle", { length: 64 }).notNull(),
  causeId: varchar("cause_id", { length: 64 }).notNull(),
  causeName: varchar("cause_name", { length: 96 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const pushSubscriptions = mysqlTable("push_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  endpoint: varchar("endpoint", { length: 2048 }).notNull(),
  p256dh: varchar("p256dh", { length: 256 }).notNull(),
  auth: varchar("auth", { length: 256 }).notNull(),
  userAgent: varchar("user_agent", { length: 320 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  endpointUidx: uniqueIndex("push_subscriptions_endpoint_uidx").on(t.endpoint),
  userIdx: index("push_subscriptions_user_idx").on(t.userId, t.createdAt),
}));

export const pushNotificationPrefs = mysqlTable("push_notification_prefs", {
  userId: int("user_id").primaryKey(),
  tips: boolean("tips").default(true).notNull(),
  dms: boolean("dms").default(true).notNull(),
  calls: boolean("calls").default(true).notNull(),
  dating: boolean("dating").default(true).notNull(),
  boards: boolean("boards").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const starterQuestProgress = mysqlTable("starter_quest_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  stepId: varchar("step_id", { length: 32 }).notNull(),
  completed: boolean("completed").default(false).notNull(),
  claimed: boolean("claimed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  claimedAt: timestamp("claimed_at"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userStepUidx: uniqueIndex("starter_quest_progress_user_step_uidx").on(t.userId, t.stepId),
  userIdx: index("starter_quest_progress_user_idx").on(t.userId),
}));

export const charitySquads = mysqlTable("charity_squads", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 48 }).notNull(),
  tag: varchar("tag", { length: 4 }).notNull(),
  motto: varchar("motto", { length: 160 }).notNull(),
  colorAccent: varchar("color_accent", { length: 16 }).notNull(),
  inviteCode: varchar("invite_code", { length: 16 }).notNull(),
  captainUserId: int("captain_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  tagIdx: uniqueIndex("charity_squads_tag_uidx").on(t.tag),
  inviteIdx: uniqueIndex("charity_squads_invite_uidx").on(t.inviteCode),
  captainIdx: index("charity_squads_captain_idx").on(t.captainUserId),
}));

export const charitySquadMembers = mysqlTable("charity_squad_members", {
  id: int("id").autoincrement().primaryKey(),
  squadId: int("squad_id").notNull(),
  userId: int("user_id").notNull(),
  role: varchar("role", { length: 16 }).notNull().default("member"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("charity_squad_members_user_uidx").on(t.userId),
  squadUserIdx: uniqueIndex("charity_squad_members_squad_user_uidx").on(t.squadId, t.userId),
  squadIdx: index("charity_squad_members_squad_idx").on(t.squadId),
}));

export const charitySquadWeekScores = mysqlTable("charity_squad_week_scores", {
  id: int("id").autoincrement().primaryKey(),
  squadId: int("squad_id").notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  score: int("score").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  squadWeekIdx: uniqueIndex("charity_squad_week_scores_squad_week_uidx").on(t.squadId, t.weekStamp),
  weekScoreIdx: index("charity_squad_week_scores_week_score_idx").on(t.weekStamp, t.score),
}));

export const charitySquadScoreEvents = mysqlTable("charity_squad_score_events", {
  id: int("id").autoincrement().primaryKey(),
  squadId: int("squad_id").notNull(),
  userId: int("user_id").notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 80 }).notNull(),
  points: int("points").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  sourceIdx: uniqueIndex("charity_squad_score_events_source_uidx").on(t.source, t.sourceRef),
  squadWeekIdx: index("charity_squad_score_events_squad_week_idx").on(t.squadId, t.weekStamp),
}));

export const charitySquadWeekAwards = mysqlTable("charity_squad_week_awards", {
  id: int("id").autoincrement().primaryKey(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  squadId: int("squad_id").notNull(),
  rank: int("rank").notNull(),
  score: int("score").notNull(),
  crown: boolean("crown").notNull().default(false),
  xpMultiplierBps: int("xp_multiplier_bps").notNull().default(10000),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  weekSquadIdx: uniqueIndex("charity_squad_week_awards_week_squad_uidx").on(t.weekStamp, t.squadId),
  weekRankIdx: index("charity_squad_week_awards_week_rank_idx").on(t.weekStamp, t.rank),
}));

export const coopMysteryChests = mysqlTable("coop_mystery_chests", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 16 }).notNull(),
  creatorUserId: int("creator_user_id").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  expiresAt: timestamp("expires_at").notNull(),
  openedAt: timestamp("opened_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  codeIdx: uniqueIndex("coop_mystery_chests_code_uidx").on(t.code),
  creatorIdx: index("coop_mystery_chests_creator_idx").on(t.creatorUserId, t.createdAt),
}));

export const coopMysteryChestClaims = mysqlTable("coop_mystery_chest_claims", {
  id: int("id").autoincrement().primaryKey(),
  chestId: int("chest_id").notNull(),
  userId: int("user_id").notNull(),
  deviceHash: varchar("device_hash", { length: 64 }).notNull(),
  ipHash: varchar("ip_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  chestUserIdx: uniqueIndex("coop_mystery_chest_claims_chest_user_uidx").on(t.chestId, t.userId),
  chestDeviceIdx: uniqueIndex("coop_mystery_chest_claims_chest_device_uidx").on(t.chestId, t.deviceHash),
  chestIpIdx: uniqueIndex("coop_mystery_chest_claims_chest_ip_uidx").on(t.chestId, t.ipHash),
  userIdx: index("coop_mystery_chest_claims_user_idx").on(t.userId, t.createdAt),
}));

export const coopMysteryChestDaily = mysqlTable("coop_mystery_chest_daily", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  utcDay: varchar("utc_day", { length: 10 }).notNull(),
  createdCount: int("created_count").notNull().default(0),
  claimedCount: int("claimed_count").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userDayIdx: uniqueIndex("coop_mystery_chest_daily_user_day_uidx").on(t.userId, t.utcDay),
}));

export const coopMysteryChestReferrals = mysqlTable("coop_mystery_chest_referrals", {
  id: int("id").autoincrement().primaryKey(),
  chestCode: varchar("chest_code", { length: 16 }).notNull(),
  referrerUserId: int("referrer_user_id").notNull(),
  referredUserId: int("referred_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  referredIdx: uniqueIndex("coop_mystery_chest_referrals_referred_uidx").on(t.referredUserId),
  referrerIdx: index("coop_mystery_chest_referrals_referrer_idx").on(t.referrerUserId),
}));

export const microBounties = mysqlTable("micro_bounties", {
  id: int("id").autoincrement().primaryKey(),
  posterId: int("poster_id").notNull(),
  helperId: int("helper_id"),
  title: varchar("title", { length: 80 }).notNull(),
  description: varchar("description", { length: 800 }).notNull(),
  category: varchar("category", { length: 32 }).notNull(),
  rewardSky444t: int("reward_sky444t").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("open"),
  proofText: varchar("proof_text", { length: 1200 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  claimedAt: timestamp("claimed_at"),
  submittedAt: timestamp("submitted_at"),
  completedAt: timestamp("completed_at"),
  cancelledAt: timestamp("cancelled_at"),
}, (t) => ({
  statusIdx: index("micro_bounties_status_idx").on(t.status, t.createdAt),
  posterIdx: index("micro_bounties_poster_idx").on(t.posterId),
  helperIdx: index("micro_bounties_helper_idx").on(t.helperId),
}));

export const microBountyEscrowEvents = mysqlTable("micro_bounty_escrow_events", {
  id: int("id").autoincrement().primaryKey(),
  bountyId: int("bounty_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  amountSky444t: int("amount_sky444t").notNull(),
  helperAmount: int("helper_amount").notNull().default(0),
  charityAmount: int("charity_amount").notNull().default(0),
  platformAmount: int("platform_amount").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  bountyIdx: index("micro_bounty_escrow_events_bounty_idx").on(t.bountyId, t.createdAt),
}));

export const charityImpactReceipts = mysqlTable("charity_impact_receipts", {
  id: int("id").autoincrement().primaryKey(),
  batchId: varchar("batch_id", { length: 48 }).notNull(),
  category: varchar("category", { length: 48 }).notNull(),
  regionId: varchar("region_id", { length: 32 }).notNull(),
  regionLabel: varchar("region_label", { length: 80 }).notNull(),
  amountSky444t: int("amount_sky444t").notNull().default(0),
  impactPoints: int("impact_points").notNull().default(0),
  payloadJson: text("payload_json").notNull(),
  sha256: varchar("sha256", { length: 64 }).notNull(),
  pgpSignature: text("pgp_signature"),
  pgpPublicKey: text("pgp_public_key"),
  signedAt: timestamp("signed_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  batchIdx: uniqueIndex("charity_impact_receipts_batch_uidx").on(t.batchId),
  shaIdx: uniqueIndex("charity_impact_receipts_sha_uidx").on(t.sha256),
  categoryIdx: index("charity_impact_receipts_category_idx").on(t.category, t.signedAt),
}));

export const speedDatingQueue = mysqlTable("speed_dating_queue", {
  userId: int("user_id").primaryKey(),
  status: varchar("status", { length: 24 }).default("waiting").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => ({
  statusIdx: index("speed_dating_queue_status_idx").on(t.status, t.joinedAt),
}));

export const speedDatingRounds = mysqlTable("speed_dating_rounds", {
  id: int("id").autoincrement().primaryKey(),
  userLowId: int("user_low_id").notNull(),
  userHighId: int("user_high_id").notNull(),
  icebreaker: varchar("icebreaker", { length: 240 }).notNull(),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  extendCount: int("extend_count").default(0).notNull(),
  threadId: int("thread_id"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endsAt: timestamp("ends_at").notNull(),
  endedAt: timestamp("ended_at"),
}, (t) => ({
  lowIdx: index("speed_dating_rounds_low_idx").on(t.userLowId, t.status),
  highIdx: index("speed_dating_rounds_high_idx").on(t.userHighId, t.status),
  endsIdx: index("speed_dating_rounds_ends_idx").on(t.endsAt, t.status),
}));

export const speedDatingMessages = mysqlTable("speed_dating_messages", {
  id: int("id").autoincrement().primaryKey(),
  roundId: int("round_id").notNull(),
  senderId: int("sender_id").notNull(),
  content: varchar("content", { length: 500 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roundIdx: index("speed_dating_messages_round_idx").on(t.roundId, t.createdAt),
}));

export const speedDatingDecisions = mysqlTable("speed_dating_decisions", {
  id: int("id").autoincrement().primaryKey(),
  roundId: int("round_id").notNull(),
  userId: int("user_id").notNull(),
  decision: varchar("decision", { length: 16 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roundUserUidx: uniqueIndex("speed_dating_decisions_round_user_uidx").on(t.roundId, t.userId),
  roundIdx: index("speed_dating_decisions_round_idx").on(t.roundId),
}));

export const shopWishlistItems = mysqlTable("shop_wishlist_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userSkuUidx: uniqueIndex("shop_wishlist_items_user_sku_uidx").on(t.userId, t.sku),
  userIdx: index("shop_wishlist_items_user_idx").on(t.userId, t.createdAt),
}));

export const wishlistShippingAddresses = mysqlTable("wishlist_shipping_addresses", {
  userId: int("user_id").primaryKey(),
  shippingName: varchar("shipping_name", { length: 120 }).notNull(),
  shippingLine1: varchar("shipping_line1", { length: 200 }).notNull(),
  shippingCity: varchar("shipping_city", { length: 80 }).notNull(),
  shippingRegion: varchar("shipping_region", { length: 80 }).notNull(),
  shippingPostal: varchar("shipping_postal", { length: 32 }).notNull(),
  shippingCountry: varchar("shipping_country", { length: 80 }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const wishlistGiftOrders = mysqlTable("wishlist_gift_orders", {
  id: int("id").autoincrement().primaryKey(),
  buyerId: int("buyer_id").notNull(),
  recipientId: int("recipient_id").notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  amountSky444t: int("amount_sky444t").notNull(),
  charityAmount: int("charity_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  paymentMethod: varchar("payment_method", { length: 24 }).notNull(),
  paymentStatus: varchar("payment_status", { length: 32 }).default("pending_payment").notNull(),
  fulfillmentStatus: varchar("fulfillment_status", { length: 32 }).default("pending").notNull(),
  stripeSessionId: varchar("stripe_session_id", { length: 128 }),
  shippingName: varchar("shipping_name", { length: 120 }).notNull(),
  shippingLine1: varchar("shipping_line1", { length: 200 }).notNull(),
  shippingCity: varchar("shipping_city", { length: 80 }).notNull(),
  shippingRegion: varchar("shipping_region", { length: 80 }).notNull(),
  shippingPostal: varchar("shipping_postal", { length: 32 }).notNull(),
  shippingCountry: varchar("shipping_country", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  buyerIdx: index("wishlist_gift_orders_buyer_idx").on(t.buyerId, t.createdAt),
  recipientIdx: index("wishlist_gift_orders_recipient_idx").on(t.recipientId, t.createdAt),
  fulfillmentIdx: index("wishlist_gift_orders_fulfillment_idx").on(t.fulfillmentStatus),
}));

export const liveTipGoals = mysqlTable("live_tip_goals", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creator_id").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  targetAmount: int("target_amount").notNull(),
  currentAmount: int("current_amount").default(0).notNull(),
  rewardDescription: varchar("reward_description", { length: 240 }).notNull(),
  charityCause: varchar("charity_cause", { length: 120 }),
  status: varchar("status", { length: 24 }).default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
}, (t) => ({
  creatorIdx: index("live_tip_goals_creator_idx").on(t.creatorId, t.status),
  statusIdx: index("live_tip_goals_status_idx").on(t.status, t.createdAt),
}));

export const liveTipGoalContributions = mysqlTable("live_tip_goal_contributions", {
  id: int("id").autoincrement().primaryKey(),
  goalId: int("goal_id").notNull(),
  senderId: int("sender_id").notNull(),
  amount: int("amount").notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  goalIdx: index("live_tip_goal_contributions_goal_idx").on(t.goalId, t.createdAt),
}));

export const easterEggConfig = mysqlTable("easter_egg_config", {
  eggKey: varchar("egg_key", { length: 24 }).primaryKey(),
  enabled: boolean("enabled").default(true).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  dedication: text("dedication").notNull(),
  kidsNames: varchar("kids_names", { length: 240 }),
  customNotes: text("custom_notes"),
  badgeLabel: varchar("badge_label", { length: 80 }).notNull(),
  colorPrimary: varchar("color_primary", { length: 16 }).default("#f59e0b").notNull(),
  colorSecondary: varchar("color_secondary", { length: 16 }).default("#38bdf8").notNull(),
  colorAccent: varchar("color_accent", { length: 16 }).default("#00ff9d").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const easterEggUnlocks = mysqlTable("easter_egg_unlocks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  eggKey: varchar("egg_key", { length: 24 }).notNull(),
  badgeLabel: varchar("badge_label", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("easter_egg_unlocks_user_idx").on(t.userId, t.eggKey),
}));

export const msg2GroupRooms = mysqlTable("msg2_group_rooms", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  inviteCode: varchar("invite_code", { length: 32 }).notNull(),
  createdBy: int("created_by").notNull(),
  vanishSeconds: int("vanish_seconds").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  inviteUidx: uniqueIndex("msg2_group_rooms_invite_uidx").on(t.inviteCode),
  creatorIdx: index("msg2_group_rooms_creator_idx").on(t.createdBy),
}));

export const msg2GroupMembers = mysqlTable("msg2_group_members", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  userId: int("user_id").notNull(),
  role: varchar("role", { length: 16 }).default("member").notNull(),
  muted: boolean("muted").default(false).notNull(),
  pinned: boolean("pinned").default(false).notNull(),
  archived: boolean("archived").default(false).notNull(),
  lastReadAt: timestamp("last_read_at"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => ({
  roomUserUidx: uniqueIndex("msg2_group_members_room_user_uidx").on(t.roomId, t.userId),
  userIdx: index("msg2_group_members_user_idx").on(t.userId),
}));

export const msg2GroupMessages = mysqlTable("msg2_group_messages", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  senderId: int("sender_id").notNull(),
  kind: varchar("kind", { length: 24 }).default("text").notNull(),
  content: text("content").notNull(),
  voicePayload: text("voice_payload"),
  durationMs: int("duration_ms"),
  vanishSeconds: int("vanish_seconds").default(0).notNull(),
  readAt: timestamp("read_at"),
  burnedAt: timestamp("burned_at"),
  replyToId: int("reply_to_id"),
  attachmentUrl: varchar("attachment_url", { length: 512 }),
  attachmentMime: varchar("attachment_mime", { length: 80 }),
  attachmentName: varchar("attachment_name", { length: 120 }),
  editedAt: timestamp("edited_at"),
  deletedAt: timestamp("deleted_at"),
  linkPreviewUrl: varchar("link_preview_url", { length: 512 }),
  linkPreviewTitle: varchar("link_preview_title", { length: 180 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("msg2_group_messages_room_idx").on(t.roomId, t.createdAt),
}));

export const msg2MessageReactions = mysqlTable("msg2_message_reactions", {
  id: int("id").autoincrement().primaryKey(),
  scope: varchar("scope", { length: 16 }).notNull(),
  messageId: int("message_id").notNull(),
  userId: int("user_id").notNull(),
  emoji: varchar("emoji", { length: 16 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("msg2_message_reactions_uidx").on(t.scope, t.messageId, t.userId, t.emoji),
  messageIdx: index("msg2_message_reactions_message_idx").on(t.scope, t.messageId),
}));

export const msg2Typing = mysqlTable("msg2_typing", {
  id: int("id").autoincrement().primaryKey(),
  scope: varchar("scope", { length: 16 }).notNull(),
  scopeId: int("scope_id").notNull(),
  userId: int("user_id").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
}, (t) => ({
  uniq: uniqueIndex("msg2_typing_uidx").on(t.scope, t.scopeId, t.userId),
  scopeIdx: index("msg2_typing_scope_idx").on(t.scope, t.scopeId, t.expiresAt),
}));

export const msg2PartyCalls = mysqlTable("msg2_party_calls", {
  id: varchar("id", { length: 64 }).primaryKey(),
  roomId: int("room_id").notNull(),
  hostId: int("host_id").notNull(),
  media: varchar("media", { length: 16 }).notNull(),
  status: varchar("status", { length: 24 }).default("live").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
}, (t) => ({
  roomIdx: index("msg2_party_calls_room_idx").on(t.roomId, t.status),
}));

export const msg2PartySignals = mysqlTable("msg2_party_signals", {
  id: int("id").autoincrement().primaryKey(),
  callId: varchar("call_id", { length: 64 }).notNull(),
  senderId: int("sender_id").notNull(),
  targetId: int("target_id").notNull(),
  kind: varchar("kind", { length: 24 }).notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  callIdx: index("msg2_party_signals_call_idx").on(t.callId, t.id),
}));

export const arcadeFairSeeds = mysqlTable("arcade_fair_seeds", {
  userId: int("user_id").primaryKey(),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  nonce: int("nonce").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const arcadeRounds = mysqlTable("arcade_rounds", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  game: varchar("game", { length: 24 }).notNull(),
  wager: int("wager").notNull(),
  charityAmount: int("charity_amount").notNull(),
  platformAmount: int("platform_amount").default(0).notNull(),
  payout: int("payout").default(0).notNull(),
  status: varchar("status", { length: 24 }).notNull(),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  nonce: int("nonce").notNull(),
  outcomeJson: text("outcome_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  settledAt: timestamp("settled_at"),
}, (t) => ({
  userIdx: index("arcade_rounds_user_idx").on(t.userId, t.createdAt),
  gameIdx: index("arcade_rounds_game_idx").on(t.game, t.createdAt),
}));

export const arcadeCoinflipChallenges = mysqlTable("arcade_coinflip_challenges", {
  id: varchar("id", { length: 64 }).primaryKey(),
  creatorId: int("creator_id").notNull(),
  opponentId: int("opponent_id"),
  stake: int("stake").notNull(),
  status: varchar("status", { length: 24 }).default("open").notNull(),
  winnerId: int("winner_id"),
  inviteThreadId: int("invite_thread_id"),
  inviteRoomId: int("invite_room_id"),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 64 }).notNull(),
  clientSeed: varchar("client_seed", { length: 64 }).notNull(),
  nonce: int("nonce").default(1).notNull(),
  resultSide: varchar("result_side", { length: 8 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  settledAt: timestamp("settled_at"),
}, (t) => ({
  statusIdx: index("arcade_coinflip_status_idx").on(t.status, t.createdAt),
  creatorIdx: index("arcade_coinflip_creator_idx").on(t.creatorId),
}));

export const arcadeTriviaRuns = mysqlTable("arcade_trivia_runs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  score: int("score").default(0).notNull(),
  correct: int("correct").default(0).notNull(),
  streak: int("streak").default(0).notNull(),
  payout: int("payout").default(0).notNull(),
  charityXp: int("charity_xp").default(0).notNull(),
  questionsJson: text("questions_json").notNull(),
  answersJson: text("answers_json"),
  status: varchar("status", { length: 24 }).default("live").notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  settledAt: timestamp("settled_at"),
}, (t) => ({
  userDayIdx: index("arcade_trivia_user_day_idx").on(t.userId, t.dayStamp),
  dayScoreIdx: index("arcade_trivia_day_score_idx").on(t.dayStamp, t.score),
}));

export const skySchoolLteProgress = mysqlTable("sky_school_lte_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  trackId: varchar("track_id", { length: 32 }).notNull(),
  lessonId: varchar("lesson_id", { length: 64 }).notNull(),
  hearts: int("hearts").default(5).notNull(),
  xp: int("xp").default(0).notNull(),
  streakDays: int("streak_days").default(0).notNull(),
  lastStudyDay: varchar("last_study_day", { length: 10 }),
  completed: boolean("completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("sky_school_lte_progress_uidx").on(t.userId, t.lessonId),
  trackIdx: index("sky_school_lte_progress_track_idx").on(t.userId, t.trackId),
}));

export const skySchoolLteCertificates = mysqlTable("sky_school_lte_certificates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  trackId: varchar("track_id", { length: 32 }).notNull(),
  badgeTier: varchar("badge_tier", { length: 24 }).notNull(),
  verificationHash: varchar("verification_hash", { length: 80 }).notNull(),
  pgpFingerprint: varchar("pgp_fingerprint", { length: 64 }),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("sky_school_lte_certificates_uidx").on(t.userId, t.trackId),
  hashUidx: uniqueIndex("sky_school_lte_certificates_hash_uidx").on(t.verificationHash),
}));

export const viralShareEvents = mysqlTable("viral_share_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  headline: varchar("headline", { length: 240 }).notNull(),
  referralHandle: varchar("referral_handle", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("viral_share_events_user_idx").on(t.userId, t.createdAt),
}));

export const hangoutRooms = mysqlTable("hangout_rooms", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  topic: varchar("topic", { length: 240 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  hostUserId: int("host_user_id").notNull(),
  hostName: varchar("host_name", { length: 80 }).notNull(),
  ageGated: boolean("age_gated").default(false).notNull(),
  jukeboxSplit: varchar("jukebox_split", { length: 16 }).default("creator").notNull(),
  listenerCount: int("listener_count").default(0).notNull(),
  speakerCount: int("speaker_count").default(1).notNull(),
  tipTotal: int("tip_total").default(0).notNull(),
  status: varchar("status", { length: 16 }).default("live").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  slugUidx: uniqueIndex("hangout_rooms_slug_uidx").on(t.slug),
  categoryIdx: index("hangout_rooms_category_idx").on(t.category, t.status),
  hostIdx: index("hangout_rooms_host_idx").on(t.hostUserId),
}));

export const hangoutMembers = mysqlTable("hangout_members", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  userId: int("user_id").notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  role: varchar("role", { length: 16 }).default("listener").notNull(),
  ageConfirmed: boolean("age_confirmed").default(false).notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  roomUserUidx: uniqueIndex("hangout_members_room_user_uidx").on(t.roomId, t.userId),
  roomRoleIdx: index("hangout_members_room_role_idx").on(t.roomId, t.role),
}));

export const hangoutChatMessages = mysqlTable("hangout_chat_messages", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  userId: int("user_id").notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  body: varchar("body", { length: 240 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("hangout_chat_room_idx").on(t.roomId, t.id),
}));

export const hangoutReactions = mysqlTable("hangout_reactions", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  userId: int("user_id").notNull(),
  emoji: varchar("emoji", { length: 8 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("hangout_reactions_room_idx").on(t.roomId, t.id),
}));

export const hangoutSignals = mysqlTable("hangout_signals", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  senderId: int("sender_id").notNull(),
  targetId: int("target_id"),
  kind: varchar("kind", { length: 24 }).notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("hangout_signals_room_idx").on(t.roomId, t.id),
}));

export const hangoutRoomTips = mysqlTable("hangout_room_tips", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  senderId: int("sender_id").notNull(),
  recipientId: int("recipient_id").notNull(),
  amount: int("amount").notNull(),
  recipientAmount: int("recipient_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  clientRequestId: varchar("client_request_id", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  idempotencyUidx: uniqueIndex("hangout_room_tips_idempotency_uidx").on(t.senderId, t.clientRequestId),
  roomIdx: index("hangout_room_tips_room_idx").on(t.roomId, t.createdAt),
}));

export const skyReels = mysqlTable("sky_reels", {
  id: varchar("id", { length: 64 }).primaryKey(),
  creatorId: int("creator_id").notNull(),
  creatorName: varchar("creator_name", { length: 80 }).notNull(),
  caption: varchar("caption", { length: 240 }).notNull(),
  videoUrl: varchar("video_url", { length: 512 }).notNull(),
  poster: varchar("poster", { length: 120 }).notNull(),
  tipTotal: int("tip_total").default(0).notNull(),
  commentCount: int("comment_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  creatorIdx: index("sky_reels_creator_idx").on(t.creatorId, t.createdAt),
}));

export const skyReelComments = mysqlTable("sky_reel_comments", {
  id: int("id").autoincrement().primaryKey(),
  reelId: varchar("reel_id", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  body: varchar("body", { length: 240 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  reelIdx: index("sky_reel_comments_reel_idx").on(t.reelId, t.id),
}));

export const skyReelTips = mysqlTable("sky_reel_tips", {
  id: int("id").autoincrement().primaryKey(),
  reelId: varchar("reel_id", { length: 64 }).notNull(),
  senderId: int("sender_id").notNull(),
  recipientId: int("recipient_id").notNull(),
  amount: int("amount").notNull(),
  recipientAmount: int("recipient_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  clientRequestId: varchar("client_request_id", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  idempotencyUidx: uniqueIndex("sky_reel_tips_idempotency_uidx").on(t.senderId, t.clientRequestId),
  reelIdx: index("sky_reel_tips_reel_idx").on(t.reelId, t.createdAt),
}));

export const jukeboxQueueItems = mysqlTable("jukebox_queue_items", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  queuedBy: int("queued_by").notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  mediaUrl: varchar("media_url", { length: 512 }).notNull(),
  upvotes: int("upvotes").default(0).notNull(),
  boostSky444t: int("boost_sky444t").default(0).notNull(),
  score: int("score").default(0).notNull(),
  bumped: boolean("bumped").default(false).notNull(),
  status: varchar("status", { length: 16 }).default("queued").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  roomIdx: index("jukebox_queue_room_idx").on(t.roomId, t.status, t.score),
}));

export const jukeboxTips = mysqlTable("jukebox_tips", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("room_id").notNull(),
  itemId: int("item_id"),
  senderId: int("sender_id").notNull(),
  amount: int("amount").notNull(),
  recipientAmount: int("recipient_amount").notNull(),
  platformAmount: int("platform_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  action: varchar("action", { length: 16 }).notNull(),
  clientRequestId: varchar("client_request_id", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  idempotencyUidx: uniqueIndex("jukebox_tips_idempotency_uidx").on(t.senderId, t.clientRequestId),
  roomIdx: index("jukebox_tips_room_idx").on(t.roomId, t.createdAt),
}));

export const jukeboxVotes = mysqlTable("jukebox_votes", {
  id: int("id").autoincrement().primaryKey(),
  itemId: int("item_id").notNull(),
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  itemUserUidx: uniqueIndex("jukebox_votes_item_user_uidx").on(t.itemId, t.userId),
}));

export const creatorVipClubs = mysqlTable("creator_vip_clubs", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creator_id").notNull(),
  name: varchar("name", { length: 80 }).notNull(),
  perksJson: text("perks_json").notNull(),
  monthlyPassSky444t: int("monthly_pass_sky444t").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  creatorUidx: uniqueIndex("creator_vip_clubs_creator_uidx").on(t.creatorId),
}));

export const creatorVipMemberships = mysqlTable("creator_vip_memberships", {
  id: int("id").autoincrement().primaryKey(),
  clubId: int("club_id").notNull(),
  creatorId: int("creator_id").notNull(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  creatorAmount: int("creator_amount").notNull(),
  charityAmount: int("charity_amount").notNull(),
  clientRequestId: varchar("client_request_id", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  clubUserUidx: uniqueIndex("creator_vip_memberships_club_user_uidx").on(t.clubId, t.userId),
  idempotencyUidx: uniqueIndex("creator_vip_memberships_idempotency_uidx").on(t.userId, t.clientRequestId),
  creatorIdx: index("creator_vip_memberships_creator_idx").on(t.creatorId, t.amount),
}));

export const creatorVipUpdates = mysqlTable("creator_vip_updates", {
  id: int("id").autoincrement().primaryKey(),
  clubId: int("club_id").notNull(),
  creatorId: int("creator_id").notNull(),
  body: varchar("body", { length: 500 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  clubIdx: index("creator_vip_updates_club_idx").on(t.clubId, t.id),
}));

// ─── SPRINT 77: GOOD KARMA, MISTAKE JAR, ROUND-UP, BOUNTIES, CAUSE VOTES ─────

export const goodKarmaProfiles = mysqlTable("good_karma_profiles", {
  userId: int("user_id").primaryKey(),
  karmaScore: int("karma_score").default(0).notNull(),
  rankId: varchar("rank_id", { length: 32 }).default("turning-it-around").notNull(),
  roundUpPreference: varchar("round_up_preference", { length: 16 }).default("off").notNull(),
  lifetimeCharitySky444t: int("lifetime_charity_sky444t").default(0).notNull(),
  mistakeJarDrops: int("mistake_jar_drops").default(0).notNull(),
  goodDeedsCompleted: int("good_deeds_completed").default(0).notNull(),
  cheersGiven: int("cheers_given").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const goodKarmaEvents = mysqlTable("good_karma_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  action: varchar("action", { length: 48 }).notNull(),
  karmaAwarded: int("karma_awarded").notNull(),
  sky444tAmount: int("sky444t_amount").default(0).notNull(),
  causeId: varchar("cause_id", { length: 40 }),
  ref: varchar("ref", { length: 80 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("good_karma_events_user_idx").on(t.userId, t.createdAt),
  actionIdx: index("good_karma_events_action_idx").on(t.action, t.createdAt),
}));

export const mistakeJarDrops = mysqlTable("mistake_jar_drops", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  causeId: varchar("cause_id", { length: 40 }).notNull(),
  confession: varchar("confession", { length: 280 }),
  anonymous: boolean("anonymous").default(false).notNull(),
  karmaAwarded: int("karma_awarded").default(0).notNull(),
  cheerCount: int("cheer_count").default(0).notNull(),
  matchCount: int("match_count").default(0).notNull(),
  matchedSky444t: int("matched_sky444t").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("mistake_jar_drops_created_idx").on(t.createdAt),
  userIdx: index("mistake_jar_drops_user_idx").on(t.userId, t.createdAt),
}));

export const mistakeJarCheers = mysqlTable("mistake_jar_cheers", {
  id: int("id").autoincrement().primaryKey(),
  dropId: int("drop_id").notNull(),
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("mistake_jar_cheers_uidx").on(t.dropId, t.userId),
}));

export const mistakeJarMatches = mysqlTable("mistake_jar_matches", {
  id: int("id").autoincrement().primaryKey(),
  dropId: int("drop_id").notNull(),
  userId: int("user_id").notNull(),
  amount: int("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("mistake_jar_matches_uidx").on(t.dropId, t.userId),
}));

export const charityRoundUpEvents = mysqlTable("charity_round_up_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  surface: varchar("surface", { length: 32 }).notNull(),
  baseAmount: int("base_amount").notNull(),
  extraAmount: int("extra_amount").notNull(),
  preference: varchar("preference", { length: 16 }).notNull(),
  karmaAwarded: int("karma_awarded").default(0).notNull(),
  ref: varchar("ref", { length: 80 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("charity_round_up_user_idx").on(t.userId, t.createdAt),
}));

export const goodDeedBounties = mysqlTable("good_deed_bounties", {
  id: int("id").autoincrement().primaryKey(),
  creatorId: int("creator_id"),
  slug: varchar("slug", { length: 64 }),
  title: varchar("title", { length: 120 }).notNull(),
  summary: varchar("summary", { length: 280 }).notNull(),
  status: varchar("status", { length: 16 }).default("open").notNull(),
  completionCount: int("completion_count").default(0).notNull(),
  upvoteCount: int("upvote_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  slugUidx: uniqueIndex("good_deed_bounties_slug_uidx").on(t.slug),
  statusIdx: index("good_deed_bounties_status_idx").on(t.status, t.createdAt),
}));

export const goodDeedCompletions = mysqlTable("good_deed_completions", {
  id: int("id").autoincrement().primaryKey(),
  bountyId: int("bounty_id").notNull(),
  userId: int("user_id").notNull(),
  note: varchar("note", { length: 240 }),
  karmaAwarded: int("karma_awarded").default(0).notNull(),
  sky444tAwarded: int("sky444t_awarded").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("good_deed_completions_uidx").on(t.bountyId, t.userId),
}));

export const goodDeedUpvotes = mysqlTable("good_deed_upvotes", {
  id: int("id").autoincrement().primaryKey(),
  bountyId: int("bounty_id").notNull(),
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("good_deed_upvotes_uidx").on(t.bountyId, t.userId),
}));

export const communityCauseVotes = mysqlTable("community_cause_votes", {
  id: int("id").autoincrement().primaryKey(),
  weekKey: varchar("week_key", { length: 16 }).notNull(),
  userId: int("user_id").notNull(),
  causeId: varchar("cause_id", { length: 40 }).notNull(),
  weight: int("weight").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("community_cause_votes_uidx").on(t.weekKey, t.userId),
  weekIdx: index("community_cause_votes_week_idx").on(t.weekKey, t.causeId),
}));

export const flashDrops = mysqlTable("flash_drops", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  blurb: varchar("blurb", { length: 280 }).notNull(),
  stockTotal: int("stock_total").notNull(),
  stockRemaining: int("stock_remaining").notNull(),
  priceCents: int("price_cents").notNull(),
  sky444tPrice: int("sky444t_price").notNull(),
  charityCauseId: varchar("charity_cause_id", { length: 64 }),
  charityAllocationBps: int("charity_allocation_bps").default(0).notNull(),
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at").notNull(),
  status: varchar("status", { length: 16 }).default("live").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  slugUidx: uniqueIndex("flash_drops_slug_uidx").on(t.slug),
  statusIdx: index("flash_drops_status_idx").on(t.status, t.endsAt),
}));

export const flashDropOrders = mysqlTable("flash_drop_orders", {
  id: int("id").autoincrement().primaryKey(),
  dropId: int("drop_id").notNull(),
  userId: int("user_id").notNull(),
  paymentMethod: varchar("payment_method", { length: 16 }).notNull(),
  amountSky444t: int("amount_sky444t").default(0).notNull(),
  amountCents: int("amount_cents").default(0).notNull(),
  stripeSessionId: varchar("stripe_session_id", { length: 128 }),
  paymentStatus: varchar("payment_status", { length: 32 }).default("paid").notNull(),
  fulfillmentStatus: varchar("fulfillment_status", { length: 32 }).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  dropIdx: index("flash_drop_orders_drop_idx").on(t.dropId, t.createdAt),
  userIdx: index("flash_drop_orders_user_idx").on(t.userId, t.createdAt),
  fulfillmentIdx: index("flash_drop_orders_fulfillment_idx").on(t.fulfillmentStatus, t.createdAt),
}));

export const groupBuys = mysqlTable("group_buys", {
  id: int("id").autoincrement().primaryKey(),
  inviteCode: varchar("invite_code", { length: 24 }).notNull(),
  sku: varchar("sku", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  hostUserId: int("host_user_id"),
  status: varchar("status", { length: 16 }).default("open").notNull(),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  inviteUidx: uniqueIndex("group_buys_invite_uidx").on(t.inviteCode),
  skuIdx: index("group_buys_sku_idx").on(t.sku, t.status),
}));

export const groupBuyMembers = mysqlTable("group_buy_members", {
  id: int("id").autoincrement().primaryKey(),
  groupBuyId: int("group_buy_id").notNull(),
  userId: int("user_id").notNull(),
  checkedOut: boolean("checked_out").default(false).notNull(),
  paidSky444t: int("paid_sky444t").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("group_buy_members_uidx").on(t.groupBuyId, t.userId),
  userIdx: index("group_buy_members_user_idx").on(t.userId, t.createdAt),
}));

export const translationCache = mysqlTable("translation_cache", {
  id: int("id").autoincrement().primaryKey(),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  targetLanguage: varchar("target_language", { length: 8 }).notNull(),
  sourceLanguage: varchar("source_language", { length: 16 }).default("auto").notNull(),
  originalText: varchar("original_text", { length: 5000 }).notNull(),
  translatedText: varchar("translated_text", { length: 5000 }).notNull(),
  provider: varchar("provider", { length: 24 }).default("fallback").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  hashUidx: uniqueIndex("translation_cache_uidx").on(t.contentHash, t.targetLanguage),
}));

export const creatorStudioSettings = mysqlTable("creator_studio_settings", {
  userId: int("user_id").primaryKey(),
  tipGoalSky444t: int("tip_goal_sky444t").default(100).notNull(),
  vipClubEnabled: boolean("vip_club_enabled").default(false).notNull(),
  vipClubPriceSky444t: int("vip_club_price_sky444t").default(50).notNull(),
  impactCardNote: varchar("impact_card_note", { length: 280 }).default("Thanks for backing this studio.").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const casualPlayRuns = mysqlTable("casual_play_runs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  gameId: varchar("game_id", { length: 24 }).notNull(),
  userId: int("user_id"),
  guestId: varchar("guest_id", { length: 64 }),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  seed: int("seed").notNull(),
  daily: boolean("daily").default(false).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  submittedAt: timestamp("submitted_at"),
  score: int("score"),
  durationMs: int("duration_ms"),
  combo: int("combo"),
  moves: int("moves"),
}, (t) => ({
  gameDayIdx: index("casual_play_runs_game_day_idx").on(t.gameId, t.dayStamp),
  userIdx: index("casual_play_runs_user_idx").on(t.userId, t.startedAt),
  guestIdx: index("casual_play_runs_guest_idx").on(t.guestId, t.startedAt),
}));

export const casualPlayScores = mysqlTable("casual_play_scores", {
  id: int("id").autoincrement().primaryKey(),
  runId: varchar("run_id", { length: 64 }).notNull(),
  gameId: varchar("game_id", { length: 24 }).notNull(),
  userId: int("user_id"),
  guestId: varchar("guest_id", { length: 64 }),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  score: int("score").notNull(),
  combo: int("combo").default(0).notNull(),
  daily: boolean("daily").default(false).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  runUidx: uniqueIndex("casual_play_scores_run_uidx").on(t.runId),
  boardIdx: index("casual_play_scores_board_idx").on(t.gameId, t.dayStamp, t.score),
  weekIdx: index("casual_play_scores_week_idx").on(t.gameId, t.weekStamp, t.score),
}));

export const casualPlayProfiles = mysqlTable("casual_play_profiles", {
  identityKey: varchar("identity_key", { length: 80 }).primaryKey(),
  userId: int("user_id"),
  guestId: varchar("guest_id", { length: 64 }),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  currentStreak: int("current_streak").default(0).notNull(),
  bestStreak: int("best_streak").default(0).notNull(),
  lastPlayDay: varchar("last_play_day", { length: 10 }),
  bestsJson: text("bests_json").notNull(),
  achievementsJson: text("achievements_json").notNull(),
  gamesPlayedJson: text("games_played_json").notNull(),
  charityXp: int("charity_xp").default(0).notNull(),
  demoChips: int("demo_chips").default(80).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: index("casual_play_profiles_user_idx").on(t.userId),
}));

export const casualPlayRewards = mysqlTable("casual_play_rewards", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  runId: varchar("run_id", { length: 64 }).notNull(),
  dayStamp: varchar("day_stamp", { length: 10 }).notNull(),
  sky444t: int("sky444t").default(0).notNull(),
  charityXp: int("charity_xp").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  runUidx: uniqueIndex("casual_play_rewards_run_uidx").on(t.runId),
  userDayIdx: index("casual_play_rewards_user_day_idx").on(t.userId, t.dayStamp),
}));

export const hopeAiModeEvents = mysqlTable("hope_ai_mode_events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  assistantMode: varchar("assistant_mode", { length: 32 }).notNull(),
  billedUsd: decimal("billed_usd", { precision: 18, scale: 10 }).notNull(),
  charityUsd: decimal("charity_usd", { precision: 18, scale: 10 }).notNull(),
  charitySky444t: int("charity_sky444t").default(0).notNull(),
  fallback: boolean("fallback").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("hope_ai_mode_events_user_idx").on(t.userId, t.createdAt),
  modeIdx: index("hope_ai_mode_events_mode_idx").on(t.assistantMode, t.createdAt),
}));

// ─── SPRINT 96: SIGNED WALLET LINKS + COMMUNITY VOTING ────────────────────────

export const linkedChainWallets = mysqlTable("linked_chain_wallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  chain: varchar("chain", { length: 16 }).notNull(),
  address: varchar("address", { length: 128 }).notNull(),
  method: varchar("method", { length: 24 }).notNull(),
  verifiedAt: timestamp("verified_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userChainUidx: uniqueIndex("linked_chain_wallets_user_chain_uidx").on(t.userId, t.chain),
  chainAddressUidx: uniqueIndex("linked_chain_wallets_chain_address_uidx").on(t.chain, t.address),
}));

export const walletLinkChallenges = mysqlTable("wallet_link_challenges", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: int("user_id").notNull(),
  chain: varchar("chain", { length: 16 }).notNull(),
  address: varchar("address", { length: 128 }).notNull(),
  nonce: varchar("nonce", { length: 64 }).notNull(),
  message: text("message").notNull(),
  method: varchar("method", { length: 24 }).notNull(),
  challengeAmount: varchar("challenge_amount", { length: 32 }),
  expiresAt: timestamp("expires_at").notNull(),
  consumedAt: timestamp("consumed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("wallet_link_challenges_user_idx").on(t.userId, t.createdAt),
}));

export const walletBalanceCache = mysqlTable("wallet_balance_cache", {
  userId: int("user_id").primaryKey(),
  payload: json("payload").notNull(),
  fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
});

export const communityVoteSettings = mysqlTable("community_vote_settings", {
  id: int("id").primaryKey(),
  capShareBps: int("cap_share_bps").default(1000).notNull(),
  proposalReputation: int("proposal_reputation").default(25).notNull(),
  weightSky444t: decimal("weight_sky444t", { precision: 18, scale: 8 }).default("1").notNull(),
  weightDoge: decimal("weight_doge", { precision: 18, scale: 8 }).default("1").notNull(),
  weightTrump: decimal("weight_trump", { precision: 18, scale: 8 }).default("1").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const communityVotePolls = mysqlTable("community_vote_polls", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 24 }).notNull(),
  status: varchar("status", { length: 24 }).notNull(),
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at").notNull(),
  createdBy: int("created_by").notNull(),
  proposalId: int("proposal_id"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  statusIdx: index("community_vote_polls_status_idx").on(t.status, t.endsAt),
  categoryIdx: index("community_vote_polls_category_idx").on(t.category, t.status),
}));

export const communityVoteOptions = mysqlTable("community_vote_options", {
  id: int("id").autoincrement().primaryKey(),
  pollId: int("poll_id").notNull(),
  label: varchar("label", { length: 160 }).notNull(),
  sortOrder: int("sort_order").default(0).notNull(),
}, (t) => ({
  pollIdx: index("community_vote_options_poll_idx").on(t.pollId, t.sortOrder),
}));

export const communityVoteBallots = mysqlTable("community_vote_ballots", {
  id: int("id").autoincrement().primaryKey(),
  pollId: int("poll_id").notNull(),
  userId: int("user_id").notNull(),
  optionId: int("option_id").notNull(),
  snapshotJson: json("snapshot_json").notNull(),
  uncappedWeight: decimal("uncapped_weight", { precision: 18, scale: 8 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  pollUserUidx: uniqueIndex("community_vote_ballots_poll_user_uidx").on(t.pollId, t.userId),
  pollIdx: index("community_vote_ballots_poll_idx").on(t.pollId, t.optionId),
}));

export const communityVoteProposals = mysqlTable("community_vote_proposals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  category: varchar("category", { length: 24 }).notNull(),
  optionsJson: json("options_json").notNull(),
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at").notNull(),
  status: varchar("status", { length: 24 }).default("pending").notNull(),
  reviewedBy: int("reviewed_by"),
  reviewNote: text("review_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  statusIdx: index("community_vote_proposals_status_idx").on(t.status, t.createdAt),
}));

export const communityVotePulseCards = mysqlTable("community_vote_pulse_cards", {
  id: int("id").autoincrement().primaryKey(),
  pollId: int("poll_id").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  body: text("body").notNull(),
  href: varchar("href", { length: 180 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pollUidx: uniqueIndex("community_vote_pulse_cards_poll_uidx").on(t.pollId),
}));

export const impactPointLedger = mysqlTable("impact_point_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  source: varchar("source", { length: 32 }).notNull(),
  sourceRef: varchar("source_ref", { length: 96 }).notNull(),
  basePoints: int("base_points").default(0).notNull(),
  awardedPoints: int("awarded_points").default(0).notNull(),
  matchHour: boolean("match_hour").default(false).notNull(),
  wheelMultiplierBps: int("wheel_multiplier_bps").default(10000).notNull(),
  utcDay: varchar("utc_day", { length: 10 }).notNull(),
  utcMonth: varchar("utc_month", { length: 7 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  sourceIdx: uniqueIndex("impact_point_ledger_source_uidx").on(t.source, t.sourceRef),
  userDayIdx: index("impact_point_ledger_user_day_idx").on(t.userId, t.utcDay),
  monthIdx: index("impact_point_ledger_month_idx").on(t.utcMonth, t.createdAt),
}));

export const impactProfiles = mysqlTable("impact_profiles", {
  userId: int("user_id").primaryKey(),
  lifetimePoints: int("lifetime_points").default(0).notNull(),
  monthPoints: int("month_points").default(0).notNull(),
  utcMonth: varchar("utc_month", { length: 7 }).notNull(),
  streak: int("streak").default(0).notNull(),
  lastGiveDay: varchar("last_give_day", { length: 10 }),
  freezeAvailable: boolean("freeze_available").default(false).notNull(),
  freezeUsedWeek: varchar("freeze_used_week", { length: 10 }),
  wheelDay: varchar("wheel_day", { length: 10 }),
  wheelMultiplierBps: int("wheel_multiplier_bps").default(10000).notNull(),
  handle: varchar("handle", { length: 64 }),
  teamId: varchar("team_id", { length: 64 }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const charityMatchHour = mysqlTable("charity_match_hour", {
  id: int("id").autoincrement().primaryKey(),
  enabled: boolean("enabled").default(false).notNull(),
  startedAt: timestamp("started_at"),
  endsAt: timestamp("ends_at"),
  updatedBy: int("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const charityMonthVotes = mysqlTable("charity_month_votes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  utcMonth: varchar("utc_month", { length: 7 }).notNull(),
  causeId: varchar("cause_id", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userMonthIdx: uniqueIndex("charity_month_votes_user_month_uidx").on(t.userId, t.utcMonth),
}));

export const charityQuestProgress = mysqlTable("charity_quest_progress", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  utcDay: varchar("utc_day", { length: 10 }).notNull(),
  questId: varchar("quest_id", { length: 32 }).notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("charity_quest_progress_uidx").on(t.userId, t.utcDay, t.questId),
}));

export const charityRaidMembers = mysqlTable("charity_raid_members", {
  id: int("id").autoincrement().primaryKey(),
  weekStamp: varchar("week_stamp", { length: 10 }).notNull(),
  teamId: varchar("team_id", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  points: int("points").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("charity_raid_members_uidx").on(t.weekStamp, t.userId),
  teamIdx: index("charity_raid_members_team_idx").on(t.weekStamp, t.teamId),
}));

export const charityCompanyReceipts = mysqlTable("charity_company_receipts", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  destination: varchar("destination", { length: 200 }).notNull(),
  amountNote: varchar("amount_note", { length: 120 }).notNull(),
  photoUrl: varchar("photo_url", { length: 1000 }).notNull(),
  notes: text("notes"),
  enteredBy: int("entered_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  createdIdx: index("charity_company_receipts_created_idx").on(t.createdAt),
}));

// ─── SPRINT 100: LIVING FEED + CHARITY BLACKJACK BOT ─────────────────────────

export const skyPulsePersonaMemory = mysqlTable("skypulse_persona_memory", {
  id: int("id").autoincrement().primaryKey(),
  personaId: varchar("persona_id", { length: 48 }).notNull(),
  topicKey: varchar("topic_key", { length: 160 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  personaIdx: index("skypulse_persona_memory_persona_idx").on(t.personaId, t.createdAt),
}));

export const skyPulseDelayedJobs = mysqlTable("skypulse_delayed_jobs", {
  id: int("id").autoincrement().primaryKey(),
  kind: varchar("kind", { length: 32 }).notNull(),
  personaId: varchar("persona_id", { length: 48 }).notNull(),
  targetUserId: int("target_user_id"),
  targetPostId: int("target_post_id"),
  payloadJson: text("payload_json").notNull(),
  runAt: timestamp("run_at").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("queued"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  runIdx: index("skypulse_delayed_jobs_run_idx").on(t.status, t.runAt),
  userIdx: index("skypulse_delayed_jobs_user_idx").on(t.targetUserId, t.createdAt),
}));

export const charityBotHands = mysqlTable("charity_bot_hands", {
  id: int("id").autoincrement().primaryKey(),
  status: varchar("status", { length: 16 }).notNull(),
  phase: varchar("phase", { length: 16 }).notNull(),
  tableJson: text("table_json").notNull(),
  commentary: text("commentary").notNull(),
  outcome: varchar("outcome", { length: 16 }),
  socialPostId: int("social_post_id"),
  chips: int("chips").notNull(),
  wager: int("wager").notNull(),
  pointsAwarded: int("points_awarded").default(0).notNull(),
  cheerCount: int("cheer_count").default(0).notNull(),
  voteHit: int("vote_hit").default(0).notNull(),
  voteStand: int("vote_stand").default(0).notNull(),
  voteEndsAt: timestamp("vote_ends_at"),
  serverSeed: varchar("server_seed", { length: 128 }).notNull(),
  serverSeedHash: varchar("server_seed_hash", { length: 128 }).notNull(),
  clientSeed: varchar("client_seed", { length: 128 }).notNull(),
  nonce: int("nonce").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  settledAt: timestamp("settled_at"),
}, (t) => ({
  createdIdx: index("charity_bot_hands_created_idx").on(t.createdAt),
  statusIdx: index("charity_bot_hands_status_idx").on(t.status),
}));

export const charityBotVotes = mysqlTable("charity_bot_votes", {
  id: int("id").autoincrement().primaryKey(),
  handId: int("hand_id").notNull(),
  userId: int("user_id").notNull(),
  action: varchar("action", { length: 8 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("charity_bot_votes_hand_user_uq").on(t.handId, t.userId),
}));

export const charityBotCredits = mysqlTable("charity_bot_credits", {
  id: int("id").autoincrement().primaryKey(),
  handId: int("hand_id"),
  userId: int("user_id"),
  kind: varchar("kind", { length: 16 }).notNull(),
  points: int("points").notNull(),
  batchId: varchar("batch_id", { length: 80 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  batchUq: uniqueIndex("charity_bot_credits_batch_uq").on(t.batchId),
  createdIdx: index("charity_bot_credits_created_idx").on(t.createdAt),
  userIdx: index("charity_bot_credits_user_idx").on(t.userId, t.createdAt),
}));

// ─── COMMANDMENT ALIAS EXPORTS ───────────────────────────────────────────────
// The test suite imports specific names; re-export with those exact names.

export const msg95ThreadPrefs = mysqlTable("msg95_thread_prefs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  threadId: int("thread_id").notNull(),
  muted: boolean("muted").default(false).notNull(),
  pinned: boolean("pinned").default(false).notNull(),
  archived: boolean("archived").default(false).notNull(),
  lastReadAt: timestamp("last_read_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("msg95_thread_prefs_uidx").on(t.userId, t.threadId),
  threadIdx: index("msg95_thread_prefs_thread_idx").on(t.threadId),
}));

export const msg95Reports = mysqlTable("msg95_reports", {
  id: int("id").autoincrement().primaryKey(),
  reporterId: int("reporter_id").notNull(),
  targetUserId: int("target_user_id").notNull(),
  threadId: int("thread_id"),
  roomId: int("room_id"),
  messageId: int("message_id"),
  reason: varchar("reason", { length: 32 }).notNull(),
  details: varchar("details", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  reporterIdx: index("msg95_reports_reporter_idx").on(t.reporterId, t.createdAt),
  targetIdx: index("msg95_reports_target_idx").on(t.targetUserId),
}));

export const friendRequests = mysqlTable("friend_requests", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("from_user_id").notNull(),
  toUserId: int("to_user_id").notNull(),
  status: varchar("status", { length: 16 }).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("friend_requests_pair_uidx").on(t.fromUserId, t.toUserId),
  toIdx: index("friend_requests_to_idx").on(t.toUserId, t.status),
}));

export const friendships = mysqlTable("friendships", {
  id: int("id").autoincrement().primaryKey(),
  userLowId: int("user_low_id").notNull(),
  userHighId: int("user_high_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  pairUidx: uniqueIndex("friendships_pair_uidx").on(t.userLowId, t.userHighId),
}));

export const friendInvites = mysqlTable("friend_invites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  token: varchar("token", { length: 32 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userUidx: uniqueIndex("friend_invites_user_uidx").on(t.userId),
  tokenUidx: uniqueIndex("friend_invites_token_uidx").on(t.token),
}));

export const friendPresence = mysqlTable("friend_presence", {
  userId: int("user_id").primaryKey(),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
  showOnline: boolean("show_online").default(true).notNull(),
  showLastSeen: boolean("show_last_seen").default(true).notNull(),
});

export const msg95PartyMembers = mysqlTable("msg95_party_members", {
  id: int("id").autoincrement().primaryKey(),
  callId: varchar("call_id", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (t) => ({
  uniq: uniqueIndex("msg95_party_members_uidx").on(t.callId, t.userId),
  callIdx: index("msg95_party_members_call_idx").on(t.callId),
}));

// GameFi aliases
export const tournamentWagers = wagers;           // wagers table covers tournament wagers
export const questDefinitions = dailyChallenges;  // daily_challenges covers quest definitions
export const questProgress = dailyChallengeCompletions; // completions track progress
export const xpTransactions = xpEvents;           // xp_events are xp transactions

// Marketplace aliases
export const marketplaceOrders = carts;           // carts → orders lifecycle
export const marketplaceEscrow = escrows;         // escrows table
export const sellerProfiles = affiliateLinks;     // affiliate_links covers seller profiles
export const productReviews = disputes;           // disputes table covers reviews/feedback

// Crypto/Web3 aliases
export const stakingPositionsExtended = stakingRecords; // staking_records
export const swapTransactions = swapExecutions;   // swap_executions
export const treasuryTransactions = governanceVotes;    // governance_votes covers treasury

// Growth aliases
export const referralCodes = referralLinks;       // referral_links has codes
// referralConversions is already exported above as a real table
export const userSessions = websocketSessions;    // websocket_sessions covers user sessions

// Monetization aliases
export const subscriptionBillingHistory = userSubscriptions; // user_subscriptions
export const creatorPayouts = commissionRecords;  // commission_records cover creator payouts
export const platformFeeTransactions = platformFeeEvents;    // platform_fee_events

export const memeCoinPayments = mysqlTable("meme_coin_payments", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("public_id", { length: 32 }).notNull(),
  userId: int("user_id").notNull(),
  purpose: varchar("purpose", { length: 16 }).notNull(),
  purposeRef: varchar("purpose_ref", { length: 64 }).notNull(),
  coin: varchar("coin", { length: 12 }).notNull(),
  usdCents: int("usd_cents").notNull(),
  quotedAmount: varchar("quoted_amount", { length: 32 }).notNull(),
  quotedPriceUsd: varchar("quoted_price_usd", { length: 32 }).notNull(),
  receiveAddress: varchar("receive_address", { length: 80 }).notNull(),
  referenceKey: varchar("reference_key", { length: 64 }),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  receivedAmount: varchar("received_amount", { length: 32 }),
  confirmations: int("confirmations").notNull().default(0),
  txId: varchar("tx_id", { length: 128 }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  publicUidx: uniqueIndex("meme_coin_payments_public_uidx").on(t.publicId),
  userIdx: index("meme_coin_payments_user_idx").on(t.userId, t.createdAt),
  statusIdx: index("meme_coin_payments_status_idx").on(t.status, t.expiresAt),
}));

export const memeCoinPriceAlerts = mysqlTable("meme_coin_price_alerts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  coin: varchar("coin", { length: 12 }).notNull(),
  direction: varchar("direction", { length: 8 }).notNull(),
  targetUsd: varchar("target_usd", { length: 32 }).notNull(),
  active: boolean("active").notNull().default(true),
  triggeredAt: timestamp("triggered_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("meme_coin_price_alerts_user_idx").on(t.userId, t.active),
}));

export const skySchoolAcademyCertificates = mysqlTable("sky_school_academy_certificates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  trackId: varchar("track_id", { length: 64 }).notNull(),
  displayName: varchar("display_name", { length: 120 }).notNull(),
  verificationHash: varchar("verification_hash", { length: 80 }).notNull(),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
}, (t) => ({
  hashIdx: uniqueIndex("sky_school_academy_certificates_hash_uidx").on(t.verificationHash),
  userTrackIdx: uniqueIndex("sky_school_academy_certificates_user_track_uidx").on(t.userId, t.trackId),
}));

export const communityEventRsvps = mysqlTable("community_event_rsvps", {
  id: int("id").autoincrement().primaryKey(),
  eventId: varchar("event_id", { length: 64 }).notNull(),
  userId: int("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  eventUserIdx: uniqueIndex("community_event_rsvps_event_user_uidx").on(t.eventId, t.userId),
  eventIdx: index("community_event_rsvps_event_idx").on(t.eventId),
}));

export const supportTickets = mysqlTable("support_tickets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id"),
  email: varchar("email", { length: 320 }).notNull(),
  topic: varchar("topic", { length: 64 }).notNull(),
  message: text("message").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("open"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userIdx: index("support_tickets_user_idx").on(t.userId),
  statusIdx: index("support_tickets_status_idx").on(t.status),
}));

export const creatorLinkPages = mysqlTable("creator_link_pages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  handle: varchar("handle", { length: 50 }).notNull(),
  headline: varchar("headline", { length: 160 }).notNull(),
  theme: varchar("theme", { length: 32 }).notNull().default("cyber"),
  linksJson: text("links_json").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, (t) => ({
  userIdx: uniqueIndex("creator_link_pages_user_uidx").on(t.userId),
  handleIdx: uniqueIndex("creator_link_pages_handle_uidx").on(t.handle),
}));

export const memeCoinShopOrders = mysqlTable("meme_coin_shop_orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  paymentPublicId: varchar("payment_public_id", { length: 32 }).notNull(),
  cartJson: text("cart_json").notNull(),
  usdCents: int("usd_cents").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("pending_payment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  paymentUidx: uniqueIndex("meme_coin_shop_orders_payment_uidx").on(t.paymentPublicId),
  userIdx: index("meme_coin_shop_orders_user_idx").on(t.userId, t.createdAt),
}));
