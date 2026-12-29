import { afterEach, describe, expect, it } from "vitest";
import {
  crashPointFromDigest,
  plinkoPathFromDigest,
  referralInviteUrl,
  shareCopyForWin,
  splitArcadePool,
  splitCoinflipPot,
  triviaPayout,
  triviaScore,
} from "@shared/sprint81-fair";
import { pickTriviaSprint, TRIVIA_BLITZ_QUESTIONS, triviaQuestionPool } from "@shared/sprint81-trivia";
import { LTE_TRACKS, getLteLesson, scoreLteQuiz } from "@shared/sprint81-school";
import { arcadeDigest, hashArcadeSeed } from "./sprint81-crypto";
import {
  acceptCoinflipChallenge,
  createCoinflipChallenge,
  playPlinko,
  resetArcadeMemoryForTests,
  startCrashRound,
  startTriviaBlitz,
  submitTriviaBlitz,
} from "./sprint81-arcade-store";
import {
  createGroupRoom,
  joinGroupRoom,
  listGroupMessages,
  reactToMessage,
  resetMessaging2MemoryForTests,
  sendGroupMessage,
} from "./sprint81-messaging-store";
import { ensureThread } from "./private-inbox-store";
import {
  getLteCertificate,
  resetLteMemoryForTests,
  submitLteLesson,
} from "./sprint81-school-store";
import { buildViralShare, resetViralMemoryForTests } from "./sprint81-viral-store";
import { creditSandboxAmount } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint81-${id}`, name: `sprint81-${id}`, username: `s81${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

describe("Sprint 81 fairness, messaging, school, and viral cards", () => {
  const previousFlag = process.env.ENABLE_FINANCIAL_FEATURES;

  afterEach(() => {
    process.env.ENABLE_FINANCIAL_FEATURES = previousFlag;
    resetArcadeMemoryForTests();
    resetMessaging2MemoryForTests();
    resetLteMemoryForTests();
    resetViralMemoryForTests();
  });

  it("computes deterministic crash, plinko, and 10% charity pool math", () => {
    const digest = arcadeDigest("a".repeat(64), "client", 1);
    expect(crashPointFromDigest(digest)).toBe(crashPointFromDigest(digest));
    expect(crashPointFromDigest(digest)).toBeGreaterThanOrEqual(1);
    const path = plinkoPathFromDigest(digest, "high");
    expect(path.bits).toHaveLength(16);
    expect(path.multiplier).toBeGreaterThan(0);
    expect(splitArcadePool(100)).toEqual({ pool: 100, charity: 10, remainder: 90 });
    expect(hashArcadeSeed("seed")).toHaveLength(64);
  });

  it("splits PvP coinflip pots 85/10/5", () => {
    expect(splitCoinflipPot(100)).toEqual({ pot: 100, winner: 85, charity: 10, platform: 5 });
    expect(splitCoinflipPot(20)).toMatchObject({ pot: 20, charity: 2, platform: 1, winner: 17 });
  });

  it("scores trivia blitz with streak and time bonuses", () => {
    expect(triviaScore({ correct: 5, streak: 5, remainingMs: 12_000 })).toBe(500 + 100 + 12);
    expect(triviaPayout(612).sky444t).toBe(8);
    expect(pickTriviaSprint(42, 5)).toHaveLength(5);
    expect(TRIVIA_BLITZ_QUESTIONS.length).toBeGreaterThanOrEqual(5);
  });

  it("keeps arcade wagers fail-closed when financial features are off", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    const crash = await startCrashRound({ userId: 81001, wager: 5 });
    expect(crash.success).toBe(false);
    const plinko = await playPlinko({ userId: 81001, wager: 5, risk: "low" });
    expect(plinko.success).toBe(false);
  });

  it("plays sandbox crash, plinko, and coinflip when the financial sandbox is on", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    const { attestWagerAge } = await import("./token-ledger");
    await attestWagerAge(81011, true);
    await attestWagerAge(81012, true);
    await seedUser(81011);
    await seedUser(81012);
    await creditSandboxAmount(81011, 200, "sandboxStarterGrant", "sprint81-a");
    await creditSandboxAmount(81012, 200, "sandboxStarterGrant", "sprint81-b");
    const crash = await startCrashRound({ userId: 81011, wager: 10, autoCashout: 1.01, clientSeed: "crash-seed" });
    expect(crash.success).toBe(true);
    const plinko = await playPlinko({ userId: 81011, wager: 10, risk: "medium", clientSeed: "plinko-seed" });
    expect(plinko.success).toBe(true);
    if (plinko.success) {
      expect(plinko.charity).toBe(1);
      expect(plinko.serverSeedHash).toHaveLength(64);
    }
    const created = await createCoinflipChallenge({ userId: 81011, stake: 10, clientSeed: "flip-seed" });
    expect(created.success).toBe(true);
    if (!created.success) return;
    const settled = await acceptCoinflipChallenge(81012, created.challenge.id);
    expect(settled.success).toBe(true);
    if (settled.success) {
      expect(settled.split).toEqual({ pot: 20, winner: 17, charity: 2, platform: 1 });
    }
  });

  it("runs a trivia sprint and rejects a second submit", async () => {
    await seedUser(81021);
    const started = await startTriviaBlitz(81021);
    expect(started.questions).toHaveLength(5);
    const answers = started.questions.map((question) => {
      const full = triviaQuestionPool().find((item) => item.id === question.id);
      return full?.correctIndex ?? 0;
    });
    const first = await submitTriviaBlitz({ userId: 81021, runId: started.runId, answers });
    expect(first.success).toBe(true);
    const second = await submitTriviaBlitz({ userId: 81021, runId: started.runId, answers });
    expect(second.success).toBe(false);
  });

  it("creates a group, records reactions, and posts an in-chat coinflip invite", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    const { attestWagerAge } = await import("./token-ledger");
    await attestWagerAge(81031, true);
    await seedUser(81031);
    await seedUser(81032);
    await creditSandboxAmount(81031, 50, "sandboxStarterGrant", "sprint81-msg");
    const created = await createGroupRoom({ userId: 81031, name: "Night crew" });
    expect(created.success).toBe(true);
    if (!created.success) return;
    const joined = await joinGroupRoom({ userId: 81032, inviteCode: created.room.inviteCode });
    expect(joined.success).toBe(true);
    const sent = await sendGroupMessage({ userId: 81031, roomId: created.room.id, content: "gm party" });
    expect(sent.success).toBe(true);
    if (!sent.success) return;
    const reacted = await reactToMessage({ userId: 81032, scope: "group", messageId: sent.message.id, emoji: "🔥" });
    expect(reacted.success).toBe(true);
    const flip = await createCoinflipChallenge({ userId: 81031, stake: 5, roomId: created.room.id });
    expect(flip.success).toBe(true);
    const messages = await listGroupMessages(81032, created.room.id);
    expect(messages.some((message) => message.kind === "game_invite" || message.content.includes("Coinflip"))).toBe(true);
    const dm = await ensureThread(81031, 81032);
    expect(dm.success).toBe(true);
  });

  it("completes sky school lessons idempotently and issues a verification hash", async () => {
    await seedUser(81041);
    expect(LTE_TRACKS).toHaveLength(4);
    const lesson = getLteLesson("pgp-local-keys");
    expect(lesson).toBeTruthy();
    const answers = lesson!.quiz.map((question) => question.correctIndex);
    expect(scoreLteQuiz(lesson!, answers).passed).toBe(true);
    const first = await submitLteLesson({ userId: 81041, lessonId: "pgp-local-keys", answers });
    expect(first.success).toBe(true);
    const second = await submitLteLesson({ userId: 81041, lessonId: "pgp-local-keys", answers });
    expect(second.success).toBe(true);
    if (second.success) expect(second.alreadyCompleted).toBe(true);
    const last = getLteLesson("pgp-verify-peers")!;
    const finished = await submitLteLesson({
      userId: 81041,
      lessonId: last.id,
      answers: last.quiz.map((question) => question.correctIndex),
    });
    expect(finished.success).toBe(true);
    if (finished.success && finished.certificate) {
      const verified = await getLteCertificate(finished.certificate.verificationHash);
      expect(verified?.valid).toBe(true);
      expect(verified?.verificationHash).toHaveLength(64);
    }
  });

  it("builds viral share cards with referral invite links", async () => {
    await seedUser(81051);
    const share = await buildViralShare({
      userId: 81051,
      kind: "crash-win",
      origin: "https://skycoin4444.com",
      multiplier: 12.4,
      charity: 44,
    });
    expect(share.headline).toBe(shareCopyForWin({ multiplier: 12.4, charity: 44 }));
    expect(share.inviteUrl).toBe(referralInviteUrl("https://skycoin4444.com", share.handle));
    expect(share.inviteUrl).toContain("?ref=");
    expect(share.xIntent).toContain("twitter.com/intent/tweet");
  });
});
