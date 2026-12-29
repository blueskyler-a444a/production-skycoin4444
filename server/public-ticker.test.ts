import { describe, expect, it } from "vitest";
import {
  handleFromTickerMessage,
  isInternalTickerMessage,
  isTestTickerHandle,
  sanitizePublicTickerItems,
} from "../shared/public-ticker";

describe("public ticker sanitizer", () => {
  it("filters QA handles, example emails, duplicates, and internal debug copy", () => {
    expect(isTestTickerHandle("qa1798521219707")).toBe(true);
    expect(isTestTickerHandle("@elu1798521033966454")).toBe(true);
    expect(isTestTickerHandle("test123456")).toBe(true);
    expect(isTestTickerHandle("Skylerblue4444")).toBe(false);
    expect(isTestTickerHandle("player", "qa@example.com")).toBe(true);
    expect(isInternalTickerMessage("Full-Stack & DevOps highlight: health check lied to me again")).toBe(true);

    const items = sanitizePublicTickerItems(
      [
        { handle: "anon", message: "new quote-reply on /boards thread 106" },
        { handle: "anon", message: "new quote-reply on /boards thread 106" },
        { handle: "qa1798521219707", message: "qa1798521219707 signed in" },
        { handle: "community", message: "health check lied to me again" },
        { handle: "Guest-66W9", message: "Guest-66W9 just won 7 demo chips on towers" },
      ],
      (item) => ({ handle: item.handle, text: item.message }),
    );

    expect(items).toEqual([
      { handle: "anon", message: "new quote-reply on /boards thread 106" },
      { handle: "Guest-66W9", message: "Guest-66W9 just won 7 demo chips on towers" },
    ]);
    expect(handleFromTickerMessage("elu1798521033966454 signed in and kept the streak flame lit")).toBe("elu1798521033966454");
  });
});
