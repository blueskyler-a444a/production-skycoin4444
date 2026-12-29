import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { posts, users } from "../drizzle/schema";
import { charityBotCredits, charityBotHands, charityBotVotes } from "../drizzle/schema-extended";
import {
  CHARITY_BOT_BADGE,
  CHARITY_BOT_DAILY_POINT_CAP,
  CHARITY_BOT_DISCLAIMER,
  CHARITY_BOT_DISPLAY_NAME,
  CHARITY_BOT_HANDLE,
  CHARITY_BOT_HANDS_PER_DAY,
  CHARITY_BOT_HANDS_PER_HOUR,
  CHARITY_BOT_HASHTAG,
  CHARITY_BOT_PERSONA_ID,
  CHARITY_BOT_STARTING_CHIPS,
  CHARITY_BOT_VOTE_WINDOW_MS,
  CHARITY_BOT_WAGER,
  charityPointsForOutcome,
  clampCharityCredit,
  clampTipImpact,
  decideCharityBotAction,
  pickLuckyLine,
  type CharityBotAction,
  type CharityBotLiveView,
  type CharityBotOutcome,
  type CharityBotPhase,
} from "@shared/charity-bot";
import {
  buildShoe,
  dealBlackjack,
  emptyTable,
  handTotal,
  hitBlackjack,
  publicBlackjackView,
  settleBlackjackTable,
  shuffleShoe,
  standBlackjack,
  type BlackjackTable,
} from "@shared/guest-blackjack";
import { arcadeDigest, createArcadeSeed, hashArcadeSeed } from "./sprint81-crypto";
import { recordCharityImpact } from "./ecosystem-pillars-store";
import { recordImpactReceipt } from "./sprint82-store";

type HandRow = {
  id: number;
  status: string;
  phase: CharityBotPhase;
  tableJson: string;
  commentary: string;
  outcome: CharityBotOutcome;
  socialPostId: number | null;
  chips: number;
  wager: number;
  pointsAwarded: number;
  cheerCount: number;
  voteHit: number;
  voteStand: number;
  voteEndsAt: Date | null;
  serverSeed: string;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  createdAt: Date;
  settledAt: Date | null;
};

type CreditRow = {
  id: number;
  handId: number | null;
  userId: number | null;
  kind: string;
  points: number;
  batchId: string;
  createdAt: Date;
};

const memory = {
  enabledOverride: null as boolean | null,
  hands: [] as HandRow[],
  votes: [] as Array<{ handId: number; userId: number; action: CharityBotAction }>,
  credits: [] as CreditRow[],
  nextHand: 1,
  nextCredit: 1,
  chips: CHARITY_BOT_STARTING_CHIPS,
  nonce: 0,
  postingUntil: 0,
  nextHandAt: 0,
};

function envEnabled() {
  return process.env.ENABLE_CHARITY_BOT === "true";
}

async function withDb<T>(fn: (db: NonNullable<Awaited<ReturnType<typeof getDb>>>) => Promise<T>): Promise<T | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    return await fn(db);
  } catch {
    return null;
  }
}

export async function getCharityBotEnabled(): Promise<boolean> {
  return memory.enabledOverride ?? envEnabled();
}

export async function setCharityBotEnabled(enabled: boolean) {
  memory.enabledOverride = enabled;
  return { enabled: await getCharityBotEnabled() };
}

function parseTable(raw: string): BlackjackTable {
  try {
    return JSON.parse(raw) as BlackjackTable;
  } catch {
    return emptyTable();
  }
}

function shoeEntropy(hand: Pick<HandRow, "serverSeed" | "clientSeed" | "nonce">) {
  return arcadeDigest(hand.serverSeed, hand.clientSeed, hand.nonce) + arcadeDigest(hand.serverSeed, `${hand.clientSeed}:shoe`, hand.nonce);
}

function currentHand(): HandRow | null {
  return memory.hands.find(hand => hand.status === "live") ?? memory.hands[0] ?? null;
}

async function persistHand(hand: HandRow) {
  await withDb(async db => {
    const existing = await db.select().from(charityBotHands).where(eq(charityBotHands.id, hand.id)).limit(1);
    const values = {
      status: hand.status,
      phase: hand.phase,
      tableJson: hand.tableJson,
      commentary: hand.commentary,
      outcome: hand.outcome,
      socialPostId: hand.socialPostId,
      chips: hand.chips,
      wager: hand.wager,
      pointsAwarded: hand.pointsAwarded,
      cheerCount: hand.cheerCount,
      voteHit: hand.voteHit,
      voteStand: hand.voteStand,
      voteEndsAt: hand.voteEndsAt,
      serverSeed: hand.serverSeed,
      serverSeedHash: hand.serverSeedHash,
      clientSeed: hand.clientSeed,
      nonce: hand.nonce,
      settledAt: hand.settledAt,
    };
    if (existing[0]) {
      await db.update(charityBotHands).set(values).where(eq(charityBotHands.id, hand.id));
    } else {
      await db.insert(charityBotHands).values({ id: hand.id, ...values });
    }
    return true;
  });
}

async function creditPoints(input: {
  handId: number | null;
  userId: number | null;
  kind: "win" | "tip";
  points: number;
  batchId: string;
}) {
  if (input.points <= 0) return 0;
  if (memory.credits.some(row => row.batchId === input.batchId)) return 0;
  const row: CreditRow = {
    id: memory.nextCredit++,
    handId: input.handId,
    userId: input.userId,
    kind: input.kind,
    points: input.points,
    batchId: input.batchId,
    createdAt: new Date(),
  };
  memory.credits.unshift(row);
  await withDb(async db => {
    await db.insert(charityBotCredits).values({
      handId: row.handId,
      userId: row.userId,
      kind: row.kind,
      points: row.points,
      batchId: row.batchId,
    });
    return true;
  });
  await recordCharityImpact({
    userId: input.userId,
    source: "charity-bot",
    sourceRef: input.batchId,
    causeId: undefined,
    points: input.points,
  }).catch(() => null);
  await recordImpactReceipt({
    batchId: input.batchId,
    categoryHint: "community",
    source: "charity-bot",
    amountSky444t: 0,
    impactPoints: input.points,
  }).catch(() => null);
  try {
    const fullCircle = await import("./charity-full-circle-store");
    if (input.userId) {
      await fullCircle.safeEarnImpact({
        userId: input.userId,
        source: "game-win",
        sourceRef: input.batchId,
        basePoints: input.points,
      });
    }
  } catch {
    // Community pot hook stays best-effort if the Sprint 98 ledger is unavailable.
  }
  return input.points;
}

function awardedSince(ms: number, kind?: string) {
  const cutoff = Date.now() - ms;
  return memory.credits
    .filter(row => row.createdAt.getTime() >= cutoff && (!kind || row.kind === kind))
    .reduce((sum, row) => sum + row.points, 0);
}

function publicCards(table: BlackjackTable) {
  const view = publicBlackjackView(table);
  return {
    playerCards: (view.hands[0]?.cards ?? []).map(card => ({ rank: card.rank, suit: card.suit })),
    dealerCards: view.hideHole
      ? [...view.dealer.map(card => ({ rank: card.rank, suit: card.suit })), { rank: "?", suit: "?", hidden: true }]
      : view.dealer.map(card => ({ rank: card.rank, suit: card.suit })),
    playerTotal: view.hands[0]?.total ?? 0,
    dealerTotal: view.hideHole ? null : view.dealerTotal,
    hideHole: view.hideHole,
  };
}

async function ensureLuckyUser(): Promise<number | null> {
  const openId = `skypulse:${CHARITY_BOT_PERSONA_ID}`;
  const bio = "Community bot. Not a real person. Posts are labeled community bot.";
  return withDb(async db => {
    const [existing] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    if (existing) return existing.id;
    await db.insert(users).values({
      openId,
      name: CHARITY_BOT_DISPLAY_NAME,
      displayName: CHARITY_BOT_DISPLAY_NAME,
      username: CHARITY_BOT_HANDLE,
      loginMethod: "skypulse-host",
      bio,
      role: "user",
    });
    const [created] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return created?.id ?? null;
  });
}

async function publishOrUpdatePost(hand: HandRow, content: string) {
  const authorId = await ensureLuckyUser();
  memory.postingUntil = Date.now() + 12_000;
  if (!authorId) return hand.socialPostId;
  const dbId = await withDb(async db => {
    if (hand.socialPostId) {
      await db.update(posts).set({ content, updatedAt: new Date() }).where(eq(posts.id, hand.socialPostId));
      return hand.socialPostId;
    }
    const inserted = await db.insert(posts).values({
      authorId,
      type: "text",
      content,
      hashtags: [CHARITY_BOT_HASHTAG],
      visibility: "public",
      isPulseHost: true,
      authorBadge: CHARITY_BOT_BADGE,
    });
    const socialPostId = Number((inserted as any)?.[0]?.insertId ?? (inserted as any)?.insertId ?? 0);
    await db.update(users).set({ postCount: sql`${users.postCount} + 1` }).where(eq(users.id, authorId));
    return socialPostId;
  });
  return dbId ?? hand.socialPostId ?? hand.id;
}

function feedCopy(hand: HandRow, table: BlackjackTable) {
  const cards = publicCards(table);
  const player = cards.playerCards.map(card => `${card.rank}${card.suit}`).join(" ");
  const dealer = cards.dealerCards.map(card => ("hidden" in card && card.hidden) ? "??" : `${card.rank}${card.suit}`).join(" ");
  return [
    `${CHARITY_BOT_DISPLAY_NAME} · ${CHARITY_BOT_BADGE}`,
    CHARITY_BOT_DISCLAIMER,
    hand.commentary,
    `Player ${player || "—"} (${cards.playerTotal}) · Dealer ${dealer || "—"}`,
    hand.outcome ? `Result: ${hand.outcome}. Session ${sessionTally().wins}/${sessionTally().hands}. Impact ${hand.pointsAwarded} pts.` : "Live demo-chip hand.",
  ].join("\n");
}

function sessionTally() {
  const settled = memory.hands.filter(hand => hand.status === "settled");
  return {
    hands: settled.length,
    wins: settled.filter(hand => hand.outcome === "win" || hand.outcome === "blackjack").length,
    points: memory.credits.reduce((sum, row) => sum + row.points, 0),
  };
}

function handsSince(ms: number) {
  const cutoff = Date.now() - ms;
  return memory.hands.filter(hand => hand.createdAt.getTime() >= cutoff).length;
}

export async function getCharityBotLive(viewerId?: number | null): Promise<CharityBotLiveView> {
  const enabled = await getCharityBotEnabled();
  const hand = currentHand();
  const table = hand ? parseTable(hand.tableJson) : emptyTable();
  const cards = hand ? publicCards(table) : { playerCards: [], dealerCards: [], playerTotal: 0, dealerTotal: null, hideHole: true };
  const yourVote = viewerId && hand
    ? memory.votes.find(vote => vote.handId === hand.id && vote.userId === viewerId)?.action ?? null
    : null;
  const tally = sessionTally();
  return {
    enabled,
    posting: memory.postingUntil > Date.now(),
    disclaimer: CHARITY_BOT_DISCLAIMER,
    persona: {
      id: CHARITY_BOT_PERSONA_ID,
      displayName: CHARITY_BOT_DISPLAY_NAME,
      handle: CHARITY_BOT_HANDLE,
      badge: CHARITY_BOT_BADGE,
    },
    phase: hand?.phase ?? "idle",
    handId: hand?.id ?? null,
    socialPostId: hand?.socialPostId ?? null,
    commentary: hand?.commentary ?? "Lucky is a labeled community bot. Demo chips only. Waiting for the next shoe.",
    playerCards: cards.playerCards,
    dealerCards: cards.dealerCards,
    playerTotal: cards.playerTotal,
    dealerTotal: cards.dealerTotal,
    hideHole: cards.hideHole,
    outcome: hand?.outcome ?? null,
    sessionWins: tally.wins,
    sessionHands: tally.hands,
    sessionPoints: tally.points,
    totalRaisedPoints: memory.credits.reduce((sum, row) => sum + row.points, 0),
    chips: memory.chips,
    vote: {
      open: Boolean(hand?.phase === "voting" && hand.voteEndsAt && hand.voteEndsAt.getTime() > Date.now()),
      endsAt: hand?.voteEndsAt?.toISOString() ?? null,
      hit: hand?.voteHit ?? 0,
      stand: hand?.voteStand ?? 0,
      yourVote,
    },
    cheerCount: hand?.cheerCount ?? 0,
    seeds: hand
      ? {
        serverSeedHash: hand.serverSeedHash,
        clientSeed: hand.clientSeed,
        nonce: hand.nonce,
        revealedServerSeed: hand.status === "settled" ? hand.serverSeed : null,
      }
      : null,
    nextHandAt: memory.nextHandAt ? new Date(memory.nextHandAt).toISOString() : null,
  };
}

export async function listCharityBotHistory(limit = 20) {
  return memory.hands.slice(0, limit).map(hand => ({
    id: hand.id,
    outcome: hand.outcome,
    commentary: hand.commentary,
    pointsAwarded: hand.pointsAwarded,
    serverSeedHash: hand.serverSeedHash,
    clientSeed: hand.clientSeed,
    nonce: hand.nonce,
    revealedServerSeed: hand.status === "settled" ? hand.serverSeed : null,
    createdAt: hand.createdAt,
    settledAt: hand.settledAt,
  }));
}

export async function startCharityBotHand(rng: () => number = Math.random) {
  if (!(await getCharityBotEnabled())) return { success: false as const, error: "Charity bot is paused." };
  if (memory.hands.some(hand => hand.status === "live")) return { success: false as const, error: "A hand is already live." };
  if (handsSince(60 * 60_000) >= CHARITY_BOT_HANDS_PER_HOUR || handsSince(24 * 60 * 60_000) >= CHARITY_BOT_HANDS_PER_DAY) {
    return { success: false as const, error: "Charity bot hand cap reached." };
  }
  if (memory.chips < CHARITY_BOT_WAGER) memory.chips = CHARITY_BOT_STARTING_CHIPS;
  const serverSeed = createArcadeSeed();
  const clientSeed = `charity-bot-${Date.now()}`;
  memory.nonce += 1;
  const draft: HandRow = {
    id: memory.nextHand++,
    status: "live",
    phase: "dealing",
    tableJson: JSON.stringify(emptyTable()),
    commentary: pickLuckyLine("deal", rng),
    outcome: null,
    socialPostId: null,
    chips: memory.chips,
    wager: CHARITY_BOT_WAGER,
    pointsAwarded: 0,
    cheerCount: 0,
    voteHit: 0,
    voteStand: 0,
    voteEndsAt: null,
    serverSeed,
    serverSeedHash: hashArcadeSeed(serverSeed),
    clientSeed,
    nonce: memory.nonce,
    createdAt: new Date(),
    settledAt: null,
  };
  const shoe = shuffleShoe(buildShoe(), shoeEntropy(draft));
  const table = dealBlackjack(emptyTable(), shoe, CHARITY_BOT_WAGER);
  memory.chips -= CHARITY_BOT_WAGER;
  draft.chips = memory.chips;
  draft.tableJson = JSON.stringify(table);
  if (table.phase === "settled") {
    memory.hands.unshift(draft);
    return settleHand(draft, rng);
  }
  draft.phase = "voting";
  draft.voteEndsAt = new Date(Date.now() + CHARITY_BOT_VOTE_WINDOW_MS);
  draft.commentary = `${pickLuckyLine("deal", rng)} ${pickLuckyLine("vote", rng)}`;
  draft.socialPostId = await publishOrUpdatePost(draft, feedCopy(draft, table));
  memory.hands.unshift(draft);
  await persistHand(draft);
  return { success: true as const, live: await getCharityBotLive() };
}

async function settleHand(hand: HandRow, rng: () => number) {
  const table = parseTable(hand.tableJson);
  const settlements = settleBlackjackTable(table);
  const outcome = (settlements[0]?.outcome ?? "lose") as CharityBotOutcome;
  const payout = settlements.reduce((sum, item) => sum + item.payout, 0);
  memory.chips += payout;
  hand.chips = memory.chips;
  hand.outcome = outcome;
  hand.phase = "settled";
  hand.status = "settled";
  hand.settledAt = new Date();
  hand.commentary = outcome === "win" || outcome === "blackjack" ? pickLuckyLine("win", rng) : pickLuckyLine("lose", rng);
  const requested = charityPointsForOutcome(outcome);
  const awarded = clampCharityCredit({
    requested,
    awardedLastHour: awardedSince(60 * 60_000, "win"),
    awardedLastDay: awardedSince(24 * 60 * 60_000, "win"),
  });
  hand.pointsAwarded = await creditPoints({
    handId: hand.id,
    userId: null,
    kind: "win",
    points: awarded,
    batchId: `charity-bot-hand-${hand.id}`,
  });
  hand.socialPostId = await publishOrUpdatePost(hand, feedCopy(hand, table));
  await persistHand(hand);
  return { success: true as const, live: await getCharityBotLive() };
}

export async function advanceCharityBot(rng: () => number = Math.random) {
  const hand = memory.hands.find(row => row.status === "live");
  if (!hand) return { success: false as const, error: "No live hand." };
  if (hand.phase === "voting" && hand.voteEndsAt && hand.voteEndsAt.getTime() > Date.now()) {
    return { success: true as const, live: await getCharityBotLive() };
  }
  let table = parseTable(hand.tableJson);
  if (table.phase !== "player") {
    return settleHand(hand, rng);
  }
  const action = decideCharityBotAction({
    table,
    votes: { hit: hand.voteHit, stand: hand.voteStand },
    rng,
  });
  table = action === "hit" ? hitBlackjack(table) : standBlackjack(table);
  hand.tableJson = JSON.stringify(table);
  hand.phase = table.phase === "player" ? "voting" : "acting";
  hand.commentary = action === "hit" ? pickLuckyLine("hit", rng) : pickLuckyLine("stand", rng);
  if (table.phase === "player") {
    hand.voteHit = 0;
    hand.voteStand = 0;
    hand.voteEndsAt = new Date(Date.now() + CHARITY_BOT_VOTE_WINDOW_MS);
    hand.phase = "voting";
    memory.votes = memory.votes.filter(vote => vote.handId !== hand.id);
  }
  hand.socialPostId = await publishOrUpdatePost(hand, feedCopy(hand, table));
  await persistHand(hand);
  if (table.phase === "settled") return settleHand(hand, rng);
  return { success: true as const, live: await getCharityBotLive() };
}

export async function voteCharityBotPlay(userId: number, action: CharityBotAction) {
  const hand = memory.hands.find(row => row.status === "live");
  if (!hand || hand.phase !== "voting" || !hand.voteEndsAt || hand.voteEndsAt.getTime() <= Date.now()) {
    return { success: false as const, error: "Voting is closed for this decision." };
  }
  const existing = memory.votes.find(vote => vote.handId === hand.id && vote.userId === userId);
  if (existing) {
    if (existing.action === "hit") hand.voteHit = Math.max(0, hand.voteHit - 1);
    if (existing.action === "stand") hand.voteStand = Math.max(0, hand.voteStand - 1);
    existing.action = action;
  } else {
    memory.votes.push({ handId: hand.id, userId, action });
  }
  if (action === "hit") hand.voteHit += 1;
  else hand.voteStand += 1;
  await withDb(async db => {
    await db.insert(charityBotVotes).values({ handId: hand.id, userId, action }).onDuplicateKeyUpdate({ set: { action } });
    return true;
  });
  await persistHand(hand);
  return { success: true as const, live: await getCharityBotLive(userId) };
}

export async function cheerCharityBot() {
  const hand = currentHand();
  if (!hand) return { success: false as const, error: "No table to cheer." };
  hand.cheerCount += 1;
  await persistHand(hand);
  return { success: true as const, cheerCount: hand.cheerCount };
}

export async function tipCharityBotImpact(userId: number, requested: number) {
  const day = 24 * 60 * 60_000;
  const userAwardedToday = memory.credits
    .filter(row => row.kind === "tip" && row.userId === userId && Date.now() - row.createdAt.getTime() < day)
    .reduce((sum, row) => sum + row.points, 0);
  const globalAwardedToday = awardedSince(day, "tip");
  const points = clampTipImpact({ requested, userAwardedToday, globalAwardedToday });
  if (points <= 0) return { success: false as const, error: "Impact tip cap reached for today." };
  const awarded = await creditPoints({
    handId: currentHand()?.id ?? null,
    userId,
    kind: "tip",
    points,
    batchId: `charity-bot-tip-${userId}-${utcDay()}-${userAwardedToday + points}`,
  });
  return { success: true as const, points: awarded, live: await getCharityBotLive(userId) };
}

function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

export async function charityBotTick(rng: () => number = Math.random) {
  if (!(await getCharityBotEnabled())) return { skipped: true as const };
  const live = memory.hands.find(hand => hand.status === "live");
  if (live) return advanceCharityBot(rng);
  if (memory.nextHandAt && Date.now() < memory.nextHandAt) return { waiting: true as const };
  const started = await startCharityBotHand(rng);
  return started;
}

export function scheduleNextCharityBotHand(delayMs: number) {
  memory.nextHandAt = Date.now() + delayMs;
}

export function expireCharityBotVoteForTests() {
  const hand = memory.hands.find(row => row.status === "live");
  if (hand?.voteEndsAt) hand.voteEndsAt = new Date(Date.now() - 1);
}

export async function resetCharityBotMemoryForTests() {
  memory.enabledOverride = null;
  memory.hands = [];
  memory.votes = [];
  memory.credits = [];
  memory.nextHand = 1;
  memory.nextCredit = 1;
  memory.chips = CHARITY_BOT_STARTING_CHIPS;
  memory.nonce = 0;
  memory.postingUntil = 0;
  memory.nextHandAt = 0;
}

export function charityBotCreditSnapshot() {
  return {
    total: memory.credits.reduce((sum, row) => sum + row.points, 0),
    dailyWins: awardedSince(24 * 60 * 60_000, "win"),
    dailyCap: CHARITY_BOT_DAILY_POINT_CAP,
    credits: [...memory.credits],
  };
}

export function verifyCharityBotHand(handId: number) {
  const hand = memory.hands.find(row => row.id === handId);
  if (!hand || hand.status !== "settled") return { success: false as const, error: "Hand is not settled." };
  const shoe = shuffleShoe(buildShoe(), shoeEntropy(hand));
  const replay = dealBlackjack(emptyTable(), shoe, hand.wager);
  return {
    success: true as const,
    serverSeed: hand.serverSeed,
    serverSeedHash: hand.serverSeedHash,
    clientSeed: hand.clientSeed,
    nonce: hand.nonce,
    dealtPlayer: replay.hands[0]?.cards ?? [],
    hashMatches: hashArcadeSeed(hand.serverSeed) === hand.serverSeedHash,
  };
}

export { handTotal };
