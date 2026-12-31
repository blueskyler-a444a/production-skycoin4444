import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearConversationMemory,
  hasConversationMemory,
  pruneExpiredConversationMemory,
  updateConversationMemory,
} from "./hope-ai-engine";

const ids = ["sprint782-first", "sprint782-second", "sprint782-later-expired"];

describe("HOPE conversation memory pruning fairness", () => {
  afterEach(() => {
    ids.forEach((id) => clearConversationMemory(id));
    vi.restoreAllMocks();
  });

  it("advances through active entries across bounded cleanup calls", () => {
    let now = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);

    for (const id of ids) {
      updateConversationMemory(id, "hello", "hi", "empathetic", "neutral");
    }

    now += 24 * 60 * 60 * 1000 + 1;
    updateConversationMemory(ids[0], "again", "welcome back", "empathetic", "neutral");
    updateConversationMemory(ids[1], "again", "welcome back", "empathetic", "neutral");

    // Each batch scans one map entry. The expired third entry must be reached
    // even though the first two entries remain active.
    expect(pruneExpiredConversationMemory(1)).toBe(0);
    expect(pruneExpiredConversationMemory(1)).toBe(0);
    expect(pruneExpiredConversationMemory(1)).toBe(1);
    expect(hasConversationMemory(ids[0])).toBe(true);
    expect(hasConversationMemory(ids[1])).toBe(true);
    expect(hasConversationMemory(ids[2])).toBe(false);
  });
});
