import { describe, expect, it } from "vitest";
import {
  extractQuoteIds,
  tripcodeFromFingerprint,
  validateBoardContent,
  validateBoardMedia,
} from "@shared/imageboards";

describe("imageboard validation", () => {
  it("derives a PGP tripcode from a fingerprint", () => {
    expect(tripcodeFromFingerprint("abcd1234ffff")).toBe("!ABCD1234FF");
    expect(tripcodeFromFingerprint(null)).toBeNull();
  });

  it("extracts quote ids and rejects oversized media", () => {
    expect(extractQuoteIds("see >>12 and >>12 plus >>99")).toEqual([12, 99]);
    expect(validateBoardContent(">greentext", false).ok).toBe(true);
    expect(validateBoardMedia("data:image/png;base64,aaaa").ok).toBe(true);
    expect(validateBoardMedia("https://example.com/x.png").ok).toBe(false);
  });
});
