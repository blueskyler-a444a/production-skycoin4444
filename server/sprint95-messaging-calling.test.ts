import { afterEach, describe, expect, it } from "vitest";
import { iceServersFromEnv, spamGuard } from "@shared/sprint95";
import {
  ensureThread,
  listMessages,
  markInboxRead,
  resetPrivateInboxMemoryForTests,
  searchInboxMessages,
  sendInboxMessage,
  startCall,
  updateCallStatus,
} from "./private-inbox-store";
import { rememberBlockForTests, resetSprint95SafetyMemoryForTests } from "./sprint95-safety";
import { rateLimiter } from "./scaling-config";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint95-${id}`, name: `sprint95-${id}`, username: `s95${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

describe("Sprint 95 messaging and calling", () => {
  afterEach(() => {
    resetPrivateInboxMemoryForTests();
    resetSprint95SafetyMemoryForTests();
    rateLimiter.reset("95001", "api:dm.send");
    rateLimiter.reset("95011", "api:dm.send");
    rateLimiter.reset("95021", "api:dm.send");
    rateLimiter.reset("95031", "api:dm.send");
  });

  it("sends and receives a direct message", async () => {
    await seedUser(95001);
    await seedUser(95002);
    const thread = await ensureThread(95001, 95002);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const body = `hello from sprint 95 ${Date.now()}`;
    const sent = await sendInboxMessage({ senderId: 95001, threadId: thread.thread.id, content: body });
    expect(sent.success, "message" in sent ? sent.message : "").toBe(true);
    const received = await listMessages(95002, thread.thread.id);
    expect(received.some((message) => message.content === body)).toBe(true);
    const hits = await searchInboxMessages(95002, "sprint 95");
    expect(hits.some((hit) => hit.preview.includes("sprint 95"))).toBe(true);
  });

  it("records read receipts after the recipient opens the thread", async () => {
    await seedUser(95011);
    await seedUser(95012);
    const thread = await ensureThread(95011, 95012);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const body = `please read this ${Date.now()}`;
    await sendInboxMessage({ senderId: 95011, threadId: thread.thread.id, content: body });
    const before = await listMessages(95012, thread.thread.id);
    expect(before.find((message) => message.content === body)?.readAt).toBeFalsy();
    await markInboxRead(95012, thread.thread.id);
    const after = await listMessages(95011, thread.thread.id);
    expect(after.find((message) => message.content === body)?.readAt).toBeTruthy();
  });

  it("blocks delivery in either direction", async () => {
    await seedUser(95021);
    await seedUser(95022);
    rememberBlockForTests(95022, 95021);
    const thread = await ensureThread(95021, 95022);
    expect(thread.success).toBe(false);
    if (thread.success) return;
    expect(thread.message).toMatch(/block/i);
  });

  it("enforces send rate limits", async () => {
    await seedUser(95031);
    await seedUser(95032);
    const thread = await ensureThread(95031, 95032);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    let limited = false;
    for (let i = 0; i < 120; i += 1) {
      const sent = await sendInboxMessage({ senderId: 95031, threadId: thread.thread.id, content: `rate ${i} unique body` });
      if (!sent.success && "message" in sent && /rate limit/i.test(sent.message)) {
        limited = true;
        break;
      }
    }
    expect(limited).toBe(true);
  });

  it("writes a missed-call entry and exposes public STUN without requiring TURN", async () => {
    await seedUser(95041);
    await seedUser(95042);
    const call = await startCall({ callerId: 95041, calleeId: 95042, media: "audio" });
    expect(call.success).toBe(true);
    if (!call.success) return;
    await updateCallStatus(95042, call.call.id, "declined");
    const thread = await ensureThread(95041, 95042);
    expect(thread.success).toBe(true);
    if (!thread.success) return;
    const messages = await listMessages(95042, thread.thread.id);
    expect(messages.some((message) => message.kind === "missed_call")).toBe(true);
    const ice = iceServersFromEnv({});
    expect(ice.turnConfigured).toBe(false);
    expect(JSON.stringify(ice.iceServers)).toContain("stun.l.google.com");
    expect(spamGuard("ok").ok).toBe(true);
    expect(spamGuard("aaaaaaaaaaaaaaaaaaaaaaaa").ok).toBe(false);
  });
});
