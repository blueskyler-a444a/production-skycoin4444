import { describe, expect, it } from "vitest";
import {
  IMAGEBOARD_SEED,
  LITTY_FLAIRS,
  LITTY_HOUSE_RULE,
  LITTY_PROMPT_CHIPS,
  LITTY_STARTER_THREADS,
  isImageboardSlug,
  isLittyBoard,
  isLittyFlair,
  readLittyAgeGate,
  validateLittyLoungeContent,
  writeLittyAgeGate,
} from "@shared/imageboards";
import {
  createThread,
  getCatalog,
  getLittyRotation,
  getThread,
  listBoards,
  replyToThread,
  reportPost,
  toggleLittyRotation,
} from "./imageboards-store";
import { listModlog, resetTrustMemory } from "./trust-store";

function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

describe("Sprint 73 Litty Lounge board", () => {
  it("registers litty as a first-class lawful 21+ board", () => {
    expect(isImageboardSlug("litty")).toBe(true);
    expect(isLittyBoard("litty")).toBe(true);
    expect(IMAGEBOARD_SEED.some((board) => board.slug === "litty" && board.title.includes("Litty"))).toBe(true);
    expect(LITTY_HOUSE_RULE).toMatch(/strictly no illegal sales, sourcing, or trafficking/);
    expect(LITTY_FLAIRS).toEqual(["Chill", "Late Night", "Music", "Munchies", "Deep Thoughts", "Session Stories"]);
    expect(LITTY_PROMPT_CHIPS).toHaveLength(4);
    expect(LITTY_STARTER_THREADS.length).toBeGreaterThanOrEqual(4);
  });

  it("persists the 21+ gate in storage helpers", () => {
    const store = memoryStore();
    expect(readLittyAgeGate(store)).toBe(false);
    writeLittyAgeGate(store);
    expect(readLittyAgeGate(store)).toBe(true);
  });

  it("accepts lounge mood flairs and rejects sales or sourcing posts", () => {
    expect(isLittyFlair("Late Night")).toBe(true);
    expect(isLittyFlair("nsfw")).toBe(false);
    expect(validateLittyLoungeContent("quiet playlist and toast", false).ok).toBe(true);
    expect(validateLittyLoungeContent("who is selling tonight, dm me to buy", false).ok).toBe(false);
    expect(validateLittyLoungeContent("source me a plug", false).ok).toBe(false);
  });

  it("seeds starter lounge threads and filters the catalog by mood flair", async () => {
    const boards = await listBoards();
    expect(boards.some((board) => board.slug === "litty")).toBe(true);
    const catalog = await getCatalog("litty", null, "new");
    expect(catalog?.threads.length).toBeGreaterThanOrEqual(4);
    expect(catalog?.threads.every((thread) => thread.flair && isLittyFlair(thread.flair))).toBe(true);
    const music = await getCatalog("litty", null, "new", "Music");
    expect(music?.threads.length).toBeGreaterThan(0);
    expect(music?.threads.every((thread) => thread.flair === "Music")).toBe(true);
    const munchies = await getCatalog("litty", null, "hot", "Munchies");
    expect(munchies?.threads.every((thread) => thread.flair === "Munchies")).toBe(true);
  });

  it("creates a flaired litty thread, supports quote replies, and reports onto the modlog", async () => {
    resetTrustMemory();
    const created = await createThread({
      slug: "litty",
      subject: "Sprint 73 lounge thread",
      content: "late night tea and a quiet record",
      flair: "Late Night",
    });
    expect(created.success).toBe(true);
    if (!created.success) return;
    const catalog = await getCatalog("litty", null, "new", "Late Night");
    expect(catalog?.threads.some((thread) => thread.id === created.threadId && thread.flair === "Late Night")).toBe(true);

    const reply = await replyToThread({
      threadId: created.threadId,
      content: `>>${created.postId} same, the rain track is perfect`,
    });
    expect(reply.success).toBe(true);
    const thread = await getThread(created.threadId);
    expect(thread?.posts.some((post) => post.content.includes(`>>${created.postId}`))).toBe(true);
    expect(thread?.posts[0]?.backlinks.length).toBeGreaterThan(0);

    const reported = await reportPost({ postId: created.postId, reason: "lounge-rule", details: "sales talk" });
    expect(reported.success).toBe(true);
    const log = await listModlog(20);
    expect(log.some((entry) => entry.targetType === "board-post" && entry.targetId === String(created.postId))).toBe(true);
  });

  it("toggles the live rotation counter for a lounge visitor", async () => {
    const visitorKey = "litty_sprint73_visitor";
    const before = await getLittyRotation(visitorKey);
    const joined = await toggleLittyRotation(visitorKey);
    expect(joined.success).toBe(true);
    if (!joined.success) return;
    expect(joined.joined).toBe(true);
    expect(joined.count).toBeGreaterThanOrEqual(before.count + (before.joined ? 0 : 1));
    const left = await toggleLittyRotation(visitorKey);
    expect(left.success).toBe(true);
    if (!left.success) return;
    expect(left.joined).toBe(false);
  });
});
