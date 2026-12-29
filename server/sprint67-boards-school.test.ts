import { describe, expect, it } from "vitest";
import {
  IMAGEBOARD_ALLOWED_MIME,
  IMAGEBOARD_MAX_CONTENT,
  IMAGEBOARD_SEED,
  extractQuoteIds,
  isImageboardSlug,
  tripcodeFromFingerprint,
  validateBoardContent,
  validateBoardMedia,
} from "@shared/imageboards";
import {
  SKY_SCHOOL_LESSONS,
  SKY_SCHOOL_QUIZZES,
  SKY_SCHOOL_TRACKS,
  getSkySchoolLesson,
  getSkySchoolQuiz,
  getSkySchoolTrack,
  lessonsForTrack,
  publicQuiz,
  quizForTrack,
  scoreQuiz,
  studyTutorFallback,
} from "@shared/sky-school-catalog";
import {
  SUPER_SHOP_CATALOG,
  SUPER_SHOP_CATEGORIES,
  charityPointsForProduct,
  filterSuperShopCatalog,
  formatUsd,
  isLawfulCatalogItem,
} from "@shared/super-shop-catalog";
import {
  fairnessMessage,
  rollToCoin,
  rollToDice,
  rollToRaffle,
  rollToWheel,
  WHEEL_SLOTS,
} from "@shared/gaming-fairness";
import {
  createThread,
  getCatalog,
  getThread,
  listBoards,
  replyToThread,
  reportPost,
  setPostHidden,
} from "./imageboards-store";

const quoteIds = Array.from({ length: 80 }, (_, index) => index + 1);
const fingerprints = Array.from({ length: 40 }, (_, index) => `ABCD${String(index).padStart(4, "0")}EF12`);
const rolls = Array.from({ length: 100 }, (_, index) => index);
const tinyPng = "data:image/png;base64,iVBORw0KGgo=";

describe("Sprint 67 imageboards, Sky School, Super Shop, and fairness", () => {
  it("seeds lawful topic boards including the 21+ litty lounge", () => {
    expect(IMAGEBOARD_SEED).toHaveLength(7);
    expect(IMAGEBOARD_SEED.map((board) => board.slug)).toEqual(["dev", "ai", "crypto", "gaming", "charity", "general", "litty"]);
    expect(IMAGEBOARD_SEED.every((board) => board.path === `/${board.slug}/`)).toBe(true);
  });

  it.each(IMAGEBOARD_SEED.map((board) => board.slug))("accepts seeded board slug %s", (slug) => {
    expect(isImageboardSlug(slug)).toBe(true);
  });

  it.each(["", "b", "admin", "../dev", "DEV", "nsfw"])("rejects unknown board slug %s", (slug) => {
    expect(isImageboardSlug(slug)).toBe(false);
  });

  it.each(quoteIds)("extracts imageboard backlink >>%s", (id) => {
    expect(extractQuoteIds(`see >>${id} and >>${id}`)).toEqual([id]);
  });

  it.each(fingerprints)("derives a PGP tripcode from fingerprint %s", (fingerprint) => {
    expect(tripcodeFromFingerprint(fingerprint)).toBe(`!${fingerprint.slice(0, 10)}`);
    expect(tripcodeFromFingerprint(fingerprint.toLowerCase())).toBe(`!${fingerprint.slice(0, 10)}`);
  });

  it.each([null, undefined, "", "short"])("returns no tripcode for %s", (value) => {
    expect(tripcodeFromFingerprint(value as string | null | undefined)).toBeNull();
  });

  it("accepts greentext and rejects empty, oversized, and blocked board posts", () => {
    expect(validateBoardContent(">catalog stays lawful", false)).toEqual({ ok: true, content: ">catalog stays lawful" });
    expect(validateBoardContent("   ", false).ok).toBe(false);
    expect(validateBoardContent("x".repeat(IMAGEBOARD_MAX_CONTENT + 1), false).ok).toBe(false);
    expect(validateBoardContent("how to make a bomb", false).ok).toBe(false);
    expect(validateBoardContent("", true).ok).toBe(true);
  });

  it.each(IMAGEBOARD_ALLOWED_MIME)("accepts board attachment mime %s", (mime) => {
    const media = validateBoardMedia(`data:${mime};base64,aaaa`);
    expect(media.ok).toBe(true);
    if (media.ok) expect(media.mime).toBe(mime);
  });

  it.each([
    "https://example.com/x.png",
    "data:text/plain;base64,aaaa",
    "data:image/svg+xml;base64,aaaa",
    "javascript:alert(1)",
  ])("rejects unsafe board attachment %s", (mediaUrl) => {
    expect(validateBoardMedia(mediaUrl).ok).toBe(false);
  });

  it("lists seeded boards and creates a bumped thread with a sage reply", async () => {
    const boards = await listBoards();
    expect(boards.map((board) => board.slug).sort()).toEqual([...IMAGEBOARD_SEED.map((board) => board.slug)].sort());

    const created = await createThread({
      slug: "dev",
      subject: "Sprint 67 board thread",
      content: ">hardening boards\nsee >>1",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;

    const before = await getThread(created.threadId);
    expect(before?.posts[0]?.content).toMatch(/hardening boards/);
    const bumped = await replyToThread({
      threadId: created.threadId,
      content: "reply with quote >>" + created.postId,
    });
    expect(bumped.success).toBe(true);
    const afterBump = await getCatalog("dev", null, "new");
    expect(afterBump?.threads[0]?.id).toBe(created.threadId);

    const sage = await replyToThread({
      threadId: created.threadId,
      content: "sage reply stays unbumped",
      sage: true,
    });
    expect(sage.success).toBe(true);
    const thread = await getThread(created.threadId);
    expect(thread?.posts.length).toBeGreaterThanOrEqual(3);
    expect(thread?.posts.some((post) => post.content.includes("sage reply"))).toBe(true);
  });

  it("rejects unknown boards and hides reported posts for moderators only", async () => {
    await expect(createThread({ slug: "missing", subject: "nope", content: "nope" })).resolves.toMatchObject({
      success: false,
    });
    const created = await createThread({
      slug: "general",
      subject: "Sprint 67 moderation",
      content: "report target",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;

    for (let i = 0; i < 3; i += 1) {
      const report = await reportPost({ postId: created.postId, reason: "spam", details: `report-${i}` });
      expect(report.success).toBe(true);
    }
    await expect(setPostHidden(created.postId, true, { userId: 67, role: "user" })).resolves.toMatchObject({
      success: false,
    });
    await expect(setPostHidden(created.postId, true, { userId: 1, role: "admin" })).resolves.toMatchObject({
      success: true,
    });
  });

  it("accepts a tiny PNG attachment on a board post", async () => {
    const created = await createThread({
      slug: "ai",
      subject: "Sprint 67 media",
      content: "png attachment",
      mediaUrl: tinyPng,
    });
    expect(created.success).toBe(true);
  });

  it("publishes five Sky School tracks with ordered lessons and server-scored quizzes", () => {
    expect(SKY_SCHOOL_TRACKS).toHaveLength(11);
    expect(SKY_SCHOOL_LESSONS.length).toBeGreaterThanOrEqual(15);
    expect(SKY_SCHOOL_QUIZZES).toHaveLength(11);
  });

  it.each(SKY_SCHOOL_TRACKS.map((track) => track.id))("loads track %s with lessons and a quiz", (trackId) => {
    const track = getSkySchoolTrack(trackId);
    const lessons = lessonsForTrack(trackId);
    const quiz = quizForTrack(trackId);
    expect(track?.id).toBe(trackId);
    expect(lessons.length).toBeGreaterThan(0);
    expect(lessons.every((lesson, index) => index === 0 || lesson.order >= lessons[index - 1]!.order)).toBe(true);
    expect(quiz?.trackId).toBe(trackId);
    expect(quiz?.passPercent).toBe(70);
  });

  it.each(SKY_SCHOOL_QUIZZES.map((quiz) => quiz.id))("scores quiz %s from the server answer key", (quizId) => {
    const quiz = getSkySchoolQuiz(quizId);
    expect(quiz).toBeTruthy();
    if (!quiz) return;
    const published = publicQuiz(quiz);
    expect(published.questions.every((question) => !("correctIndex" in question))).toBe(true);
    const perfect = scoreQuiz(quiz, quiz.questions.map((question) => question.correctIndex));
    const missed = scoreQuiz(quiz, quiz.questions.map(() => -1));
    expect(perfect.passed).toBe(true);
    expect(perfect.percent).toBe(100);
    expect(missed.passed).toBe(false);
    expect(missed.correctCount).toBe(0);
  });

  it.each(SKY_SCHOOL_LESSONS.map((lesson) => lesson.id))("falls back honestly for lesson %s when the tutor is offline", (lessonId) => {
    const lesson = getSkySchoolLesson(lessonId);
    expect(lesson).toBeTruthy();
    if (!lesson) return;
    const reply = studyTutorFallback(lesson, "Explain the key point");
    expect(reply).toMatch(/HOPE AI Study Tutor is offline/);
    expect(reply).toContain(lesson.title);
    expect(reply).not.toMatch(/BEGIN PGP PRIVATE KEY/);
  });

  it.each(SUPER_SHOP_CATALOG.map((product) => product.sku))("keeps Super Shop SKU %s lawful and priced", (sku) => {
    const product = SUPER_SHOP_CATALOG.find((item) => item.sku === sku);
    expect(product).toBeTruthy();
    if (!product) return;
    expect(isLawfulCatalogItem(product)).toBe(true);
    expect(product.priceCents).toBeGreaterThan(0);
    expect(product.pgpVerified).toBe(true);
    expect(formatUsd(product.priceCents)).toMatch(/^\$\d+\.\d{2}$/);
    expect(charityPointsForProduct(product, 1)).toBeGreaterThanOrEqual(0);
  });

  it.each(SUPER_SHOP_CATEGORIES.filter((category) => category.id !== "all").map((category) => category.id))(
    "filters Super Shop category %s",
    (category) => {
      const filtered = filterSuperShopCatalog(SUPER_SHOP_CATALOG, { category, sort: "price_asc" });
      expect(filtered.length).toBeGreaterThan(0);
      expect(filtered.every((product) => product.category === category)).toBe(true);
      expect(filtered.every((product, index) => index === 0 || product.priceCents >= filtered[index - 1]!.priceCents)).toBe(true);
    },
  );

  it.each(rolls)("maps fairness roll %s onto dice, coin, wheel, and raffle ranges", (roll) => {
    expect(fairnessMessage("client", roll)).toBe(`client:${roll}`);
    expect(rollToDice(roll)).toBe((roll % 100) + 1);
    expect(["heads", "tails"]).toContain(rollToCoin(roll));
    expect(WHEEL_SLOTS).toContain(rollToWheel(roll));
    expect(rollToRaffle(roll)).toBe(roll % 1000);
  });
});
