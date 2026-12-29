import { describe, expect, it, vi } from "vitest";
import { isChunkLoadError, reloadOnceOnChunkError } from "./chunkReload";

describe("chunk reload", () => {
  it("detects stale hashed chunk failures", () => {
    expect(isChunkLoadError(new Error("Failed to fetch dynamically imported module: /assets/GameRoulette-abc.js"))).toBe(true);
    expect(isChunkLoadError({ name: "ChunkLoadError", message: "Loading chunk 12 failed" })).toBe(true);
    expect(isChunkLoadError(new Error("network down"))).toBe(false);
  });

  it("reloads only once per session", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    const reload = vi.fn();
    expect(reloadOnceOnChunkError(new Error("Failed to fetch dynamically imported module"), storage, reload)).toBe(true);
    expect(reloadOnceOnChunkError(new Error("ChunkLoadError"), storage, reload)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
