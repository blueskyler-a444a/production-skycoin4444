import { describe, expect, it, vi } from "vitest";
import { createMeteredHopeAiService, HopeAiUsageLedgerError } from "./hope-ai-metering";
import type { HopeAiProvider } from "./hope-ai-provider";

const answer = {
  provider: "openai-compatible", model: "test-model", text: "hello",
  usage: { inputTokens: 12, outputTokens: 8, totalTokens: 20 }, latencyMs: 37,
};
function provider(generate = vi.fn(async () => answer)): HopeAiProvider {
  return { id: "test", generate };
}

describe("HOPE AI durable usage metering", () => {
  it("persists normalized metadata without message content before returning output", async () => {
    const values = vi.fn(async (row: Record<string, unknown>) => {
      expect(row).not.toHaveProperty("prompt");
      expect(row).not.toHaveProperty("content");
    });
    const insert = vi.fn(() => ({ values }));
    const service = createMeteredHopeAiService({
      getDatabase: async () => ({ insert }), usageTable: "usage-table", provider: provider(),
      newRequestId: () => "00000000-0000-4000-8000-000000000001",
    });
    const result = await service.generate({ messages: [{ role: "user", content: "private prompt" }], maxOutputTokens: 20 }, { userId: 7 });
    expect(result.text).toBe("hello");
    expect(insert).toHaveBeenCalledWith("usage-table");
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, inputTokens: 12, outputTokens: 8, totalTokens: 20 }));
  });

  it("does not call the provider when the database is unavailable", async () => {
    const generate = vi.fn(async () => answer);
    const service = createMeteredHopeAiService({ getDatabase: async () => null, usageTable: {}, provider: provider(generate) });
    await expect(service.generate({ messages: [{ role: "user", content: "hello" }], maxOutputTokens: 20 })).rejects.toBeInstanceOf(HopeAiUsageLedgerError);
    expect(generate).not.toHaveBeenCalled();
  });

  it("does not return generated output when the usage write fails", async () => {
    const service = createMeteredHopeAiService({
      getDatabase: async () => ({ insert: () => ({ values: async () => { throw new Error("db down"); } }) }),
      usageTable: {}, provider: provider(),
    });
    await expect(service.generate({ messages: [{ role: "user", content: "hello" }], maxOutputTokens: 20 })).rejects.toBeInstanceOf(HopeAiUsageLedgerError);
  });

  it("rejects unsafe user and feature metadata", async () => {
    const service = createMeteredHopeAiService({ getDatabase: async () => ({ insert: () => ({ values: async () => undefined }) }), usageTable: {}, provider: provider() });
    const request = { messages: [{ role: "user" as const, content: "hello" }], maxOutputTokens: 20 };
    await expect(service.generate(request, { userId: 0 })).rejects.toThrow(/userId/);
    await expect(service.generate(request, { feature: "Chat!" })).rejects.toThrow(/feature/);
  });
});
