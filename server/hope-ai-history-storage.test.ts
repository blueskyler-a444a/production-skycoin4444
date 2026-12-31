import { describe, expect, it } from "vitest";
import { requireHopeAIHistoryDatabase } from "./hope-ai-history-storage";

describe("HOPE AI history storage availability", () => {
  it("returns a configured database handle unchanged", () => {
    const database = { connected: true };
    expect(requireHopeAIHistoryDatabase(database)).toBe(database);
  });

  it.each([null, undefined])("fails closed when database handle is %s", database => {
    expect(() => requireHopeAIHistoryDatabase(database)).toThrow(
      "HOPE AI conversation history is temporarily unavailable; no changes were made.",
    );
  });
});
