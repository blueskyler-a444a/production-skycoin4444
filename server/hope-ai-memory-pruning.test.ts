import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearConversationMemory,
  hasConversationMemory,
  pruneExpiredConversationMemory,
  updateConversationMemory,
} from "./hope-ai-engine";

const userIds = ["sprint781-old-a", "sprint781-old-b", "sprint781-old-c", "sprint781-active", "sprint781-future"];

describe("HOPE conversation memory pruning", () => {
  afterEach(() => {
    userIds.forEach((userId) => clearConversationMemory(userId));
    vi.restoreAllMocks();
  });

  it("removes expired entries while preserving active entries", () => {
    let now = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    updateConversationMemory("sprint781-old-a", "hello", "hi", "empathetic", "neutral");
    now += 24 * 60 * 60 * 1000 + 1;
    updateConversationMemory("sprint781-active", "hello", "hi", "empathetic", "neutral");

    expect(pruneExpiredConversationMemory()).toBe(1);
    expect(hasConversationMemory("sprint781-old-a")).toBe(false);
    expect(hasConversationMemory("sprint781-active")).toBe(true);
  });

  it("limits each call to the requested number of scanned entries", () => {
    let now = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    for (const userId of userIds.slice(0, 3)) {
      updateConversationMemory(userId, "hello", "hi", "empathetic", "neutral");
    }
    now += 24 * 60 * 60 * 1000 + 1;

    expect(pruneExpiredConversationMemory(2)).toBe(2);
    expect(hasConversationMemory(userIds[0])).toBe(false);
    expect(hasConversationMemory(userIds[1])).toBe(false);
    expect(pruneExpiredConversationMemory(2)).toBe(1);
    expect(hasConversationMemory(userIds[2])).toBe(false);
  });

  it("rejects invalid scan limits without mutating stored memory", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
    updateConversationMemory("sprint781-active", "hello", "hi", "empathetic", "neutral");

    expect(pruneExpiredConversationMemory(0)).toBe(0);
    expect(pruneExpiredConversationMemory(-1)).toBe(0);
    expect(pruneExpiredConversationMemory(1.5)).toBe(0);
    expect(pruneExpiredConversationMemory(Number.NaN)).toBe(0);
    expect(hasConversationMemory("sprint781-active")).toBe(true);
  });

  it("treats future-dated memory as expired during pruning", () => {
    let now = 2_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    updateConversationMemory("sprint781-future", "hello", "hi", "empathetic", "neutral");
    now = 1_000;

    expect(pruneExpiredConversationMemory()).toBe(1);
    expect(hasConversationMemory("sprint781-future")).toBe(false);
  });
});
