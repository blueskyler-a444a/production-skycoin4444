import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { scoreSkySchoolQuiz } from "@shared/school-quiz";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 66,
    openId: "sprint66-user",
    email: "sprint66@example.com",
    name: "Sprint 66 User",
    loginMethod: "pgp",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const anonymousMutations: Array<{
  name: string;
  call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
}> = [
  { name: "feed.create", call: (caller) => caller.feed.create({ content: "hello" }) },
  { name: "feed.like", call: (caller) => caller.feed.like({ postId: 1 }) },
  { name: "feed.comment", call: (caller) => caller.feed.comment({ postId: 1, content: "hi" }) },
  { name: "dm.send", call: (caller) => caller.dm.send({ channelId: 1, content: "hi" }) },
  { name: "dm.startConversation", call: (caller) => caller.dm.startConversation({ recipientId: 2 }) },
  { name: "social44.sendDM", call: (caller) => caller.social44.sendDM({ recipientId: 2, content: "hi" }) },
  { name: "social44.getDMs", call: (caller) => caller.social44.getDMs({ withUserId: 2 }) },
  { name: "social44.markDMRead", call: (caller) => caller.social44.markDMRead({ messageId: 1 }) },
  { name: "gaming.submitScore", call: (caller) => caller.gaming.submitScore({ gameId: "snake", score: 10 }) },
  { name: "gaming.getMyHistory", call: (caller) => caller.gaming.getMyHistory() },
  { name: "gaming.getMyAchievements", call: (caller) => caller.gaming.getMyAchievements() },
  { name: "gaming.getMyStats", call: (caller) => caller.gaming.getMyStats() },
  { name: "skySchool.enroll", call: (caller) => caller.skySchool.enroll({ courseId: 1 }) },
  { name: "skySchool.submitQuiz", call: (caller) => caller.skySchool.submitQuiz({ courseId: 1, lessonId: 1, answers: [1], correctAnswers: [1] }) },
  { name: "skySchool.getMyEnrollments", call: (caller) => caller.skySchool.getMyEnrollments() },
  { name: "skySchool.getCertificates", call: (caller) => caller.skySchool.getCertificates() },
  { name: "wallet.send", call: (caller) => caller.wallet.send({ to: "sky1", amount: 1 }) },
  { name: "charity.donate", call: (caller) => caller.charity.donate({ campaignId: 1, amount: 1 }) },
];

const protectedQueries: Array<{
  name: string;
  call: (caller: ReturnType<typeof appRouter.createCaller>) => Promise<unknown>;
}> = [
  { name: "dm.conversations", call: (caller) => caller.dm.conversations() },
  { name: "dm.unreadCount", call: (caller) => caller.dm.unreadCount() },
  { name: "social44.getConversations", call: (caller) => caller.social44.getConversations() },
  { name: "feed.personalizedList", call: (caller) => caller.feed.personalizedList({ limit: 10, offset: 0 }) },
];

describe("Sprint 66 anonymous and protected tRPC contracts", () => {
  it.each(anonymousMutations)("rejects anonymous callers from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(call(caller)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it.each(protectedQueries)("rejects anonymous callers from $name", async ({ call }) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(call(caller)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("allows anonymous HOPE AI chat during the guest trial", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.hopeAI.chat({ messageText: "hello" })).resolves.toMatchObject({
      message: expect.any(String),
    });
  });

  it("allows the public logout mutation without a session", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.auth.logout()).resolves.toMatchObject({ success: true });
  });

  it("publishes public catalog queries without a session", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.gaming.getGames()).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "snake" })]),
    );
    await expect(caller.skySchool.stats()).resolves.toMatchObject({
      totalRewardsIssued: 0,
      rewardsUnpublished: true,
    });
    await expect(caller.hopeAI.disclosure()).resolves.toMatchObject({ isAI: true });
  });
});

describe("Sprint 66 input sanitization and pagination bounds", () => {
  it.each([
    { limit: 0, offset: 0 },
    { limit: 51, offset: 0 },
    { limit: 20, offset: -1 },
    { limit: -5, offset: 0 },
  ])("rejects feed.list pagination %#", async (input) => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.feed.list(input)).rejects.toBeTruthy();
  });

  it.each([
    { limit: 0, offset: 0 },
    { limit: 51, offset: 0 },
    { limit: 10, offset: -2 },
  ])("rejects personalized feed pagination %#", async (input) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.feed.personalizedList(input)).rejects.toBeTruthy();
  });

  it("accepts in-range public feed pagination", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.feed.list({ limit: 1, offset: 0 })).resolves.toEqual(expect.any(Array));
  });

  it.each(["", "x".repeat(5001)])("rejects post content outside 1..5000 characters %#", async (content) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.feed.create({ content })).rejects.toBeTruthy();
  });

  it.each(["", "x".repeat(2001)])("rejects comment content outside 1..2000 characters %#", async (content) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.feed.comment({ postId: 1, content })).rejects.toBeTruthy();
  });

  it.each(["", "x".repeat(2001)])("rejects DM content outside 1..2000 characters %#", async (content) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.dm.send({ channelId: 1, content })).rejects.toBeTruthy();
  });

  it.each(["", "x".repeat(4001)])("rejects social44 DM content outside 1..4000 characters %#", async (content) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.social44.sendDM({ recipientId: 2, content })).rejects.toBeTruthy();
  });

  it("rejects a content-report appeal shorter than 20 characters", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.feed.appealRemoval({ reportId: 1, reason: "too short" })).rejects.toBeTruthy();
  });

  it("rejects quiz payloads with more than 20 answers", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(
      caller.skySchool.submitQuiz({
        courseId: 1,
        lessonId: 1,
        answers: Array.from({ length: 21 }, () => 1),
        correctAnswers: Array.from({ length: 21 }, () => 1),
      }),
    ).rejects.toBeTruthy();
  });

  it("scores an in-range quiz for an authenticated caller", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    const answers = [1, 0, 1, 1];
    const correctAnswers = [1, 1, 1, 1];
    const expected = scoreSkySchoolQuiz(answers, correctAnswers);
    await expect(
      caller.skySchool.submitQuiz({ courseId: 1, lessonId: 1, answers, correctAnswers }),
    ).resolves.toMatchObject(expected);
  });
});

describe("Sprint 66 HOPE AI, gaming, and financial input gates", () => {
  it.each(["", "   ", "x".repeat(8001)])("rejects HOPE chat message %#", async (messageText) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.hopeAI.chat({ messageText })).rejects.toBeTruthy();
  });

  it("rejects HOPE history longer than 10 turns", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(
      caller.hopeAI.chat({
        messageText: "hello",
        conversationHistory: Array.from({ length: 11 }, () => ({ role: "user" as const, content: "hi" })),
      }),
    ).rejects.toBeTruthy();
  });

  it.each([
    { typingWpm: -1 },
    { typingWpm: 401 },
    { backspaceRate: 101 },
    { timeOfDay: 24 },
    { dayOfWeek: 7 },
  ])("rejects out-of-range HOPE signals %#", async (signals) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.hopeAI.chat({ messageText: "hello", signals })).rejects.toBeTruthy();
  });

  it("rejects unknown HOPE tones", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.hopeAI.chat({ messageText: "hello", overrideTone: "sarcastic" as any })).rejects.toBeTruthy();
  });

  it.each([-1, Number.NaN])("rejects negative gaming scores %#", async (score) => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.gaming.submitScore({ gameId: "snake", score })).rejects.toBeTruthy();
  });

  it("keeps wallet and charity money movement fail-closed for authenticated users", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.wallet.send({ to: "sky1recipient", amount: 3 })).resolves.toMatchObject({ success: false });
    await expect(caller.charity.donate({ campaignId: 1, amount: 3 })).resolves.toMatchObject({ success: false });
    await expect(caller.charity.vote({ campaignId: 1, vote: "up" })).resolves.toMatchObject({ success: false });
  });

  it("rejects charity donations that are not positive", async () => {
    const caller = appRouter.createCaller(createAuthContext());
    await expect(caller.charity.donate({ campaignId: 1, amount: 0 })).rejects.toBeTruthy();
    await expect(caller.charity.donate({ campaignId: 1, amount: 0.5 })).rejects.toBeTruthy();
  });
});
