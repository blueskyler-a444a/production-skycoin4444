import { describe, expect, it } from "vitest";
import {
  normalizeTranscript,
  parseNumberWords,
  parseVoiceCommand,
} from "./voiceCommandParser";

describe("voiceCommandParser", () => {
  it("strips fillers and is case-insensitive", () => {
    expect(normalizeTranscript("Um, PLEASE go to Dating")).toBe("go to dating");
  });

  it("parses number words including five hundred and five", () => {
    expect(parseNumberWords("five hundred")).toBe(500);
    expect(parseNumberWords("five")).toBe(5);
    expect(parseNumberWords("twenty five")).toBe(25);
    expect(parseNumberWords("10")).toBe(10);
  });

  it("navigates dating, spoil, buy date, and charity date raffle", () => {
    for (const phrase of ["go to dating", "open dating", "dating", "spoil", "try spoil", "buy date", "date raffle", "charity date"]) {
      const parsed = parseVoiceCommand(phrase);
      expect(parsed.route).toBe("/dating");
      expect(["dating-focus", "navigate"]).toContain(parsed.kind);
    }
  });

  it("prepares send girl 500 / tip 500 / spoil 500 without confirming spend", () => {
    for (const phrase of ["send girl 500", "tip 500", "spoil 500", "send 500", "super gift 500", "send girl five hundred"]) {
      const parsed = parseVoiceCommand(phrase);
      expect(parsed.kind).toBe("dating-prepare");
      expect(parsed.amount).toBe(500);
      expect(parsed.route).toBe("/dating");
    }
    expect(parseVoiceCommand("confirm").kind).toBe("dating-confirm");
    expect(parseVoiceCommand("send it").kind).toBe("dating-confirm");
  });

  it("tolerates slurred or fuzzy dating and spoil transcripts", () => {
    expect(parseVoiceCommand("go to dayting").route).toBe("/dating");
    expect(parseVoiceCommand("spoyl").route).toBe("/dating");
    expect(parseVoiceCommand("tip five hundred").amount).toBe(500);
  });

  it("routes wagering voice aliases to skill games, parses hawking mode", () => {
    expect(parseVoiceCommand("bet 5")).toMatchObject({ kind: "navigate", route: "/play" });
    expect(parseVoiceCommand("bet five")).toMatchObject({ kind: "navigate", route: "/play" });
    expect(parseVoiceCommand("wager 10")).toMatchObject({ kind: "navigate", route: "/play" });
    expect(parseVoiceCommand("roll").route).toBe("/play");
    expect(parseVoiceCommand("spin").route).toBe("/play");
    expect(parseVoiceCommand("flip").route).toBe("/play");
    expect(parseVoiceCommand("flip coin").route).toBe("/play");
    expect(parseVoiceCommand("drop ball").route).toBe("/play");
    expect(parseVoiceCommand("cash out")).toMatchObject({ kind: "navigate", route: "/play" });
    expect(parseVoiceCommand("play")).toMatchObject({ playKind: "play", route: "/play" });
    expect(parseVoiceCommand("hawking mode").kind).toBe("hawking");
    expect(parseVoiceCommand("switch mode").kind).toBe("hawking");
    expect(parseVoiceCommand("accessibility mode").kind).toBe("hawking");
    expect(parseVoiceCommand("gamble for charity").route).toBe("/charity");
  });

  it("parses general navigation, scroll, back, and help", () => {
    expect(parseVoiceCommand("go to messages").route).toBe("/messages");
    expect(parseVoiceCommand("go to shop").route).toBe("/shop");
    expect(parseVoiceCommand("go to hangouts").route).toBe("/hangouts");
    expect(parseVoiceCommand("go to creator studio").route).toBe("/studio");
    expect(parseVoiceCommand("open explore").kind).toBe("explore");
    expect(parseVoiceCommand("go to hope ai").route).toBe("/ai");
    expect(parseVoiceCommand("go to litty").route).toBe("/boards/litty");
    expect(parseVoiceCommand("go to hangouts").route).toBe("/hangouts");
    expect(parseVoiceCommand("open reels").route).toBe("/reels");
    expect(parseVoiceCommand("smokers lounge").route).toBe("/boards/litty");
    expect(parseVoiceCommand("go to boards").route).toBe("/boards");
    expect(parseVoiceCommand("scroll down").scroll).toBe("down");
    expect(parseVoiceCommand("scroll up").scroll).toBe("up");
    expect(parseVoiceCommand("top").scroll).toBe("top");
    expect(parseVoiceCommand("bottom").scroll).toBe("bottom");
    expect(parseVoiceCommand("go back").kind).toBe("history");
    expect(parseVoiceCommand("help").kind).toBe("help");
    expect(parseVoiceCommand("what can I say").kind).toBe("help");
  });

  it("turns Track Eyes on only for explicit tracking commands, including fuzzy variants", () => {
    for (const phrase of ["track eyes", "track eyeys", "eye tracking on", "start tracking eyes"]) {
      expect(parseVoiceCommand(phrase)).toMatchObject({ kind: "track-eyes", trackEyes: true });
    }
  });

  it("turns Track Eyes off immediately for stop commands", () => {
    for (const phrase of ["stop tracking eyes", "eyes off", "track eyes off"]) {
      expect(parseVoiceCommand(phrase)).toMatchObject({ kind: "track-eyes", trackEyes: false });
    }
  });

  it("opens personal Easter eggs from hands-free voice phrases", () => {
    expect(parseVoiceCommand("for my kids")).toMatchObject({ kind: "easter-egg", eggKey: "kids" });
    expect(parseVoiceCommand("for Kaylee")).toMatchObject({ kind: "easter-egg", eggKey: "kaylee" });
    expect(parseVoiceCommand("for Summer")).toMatchObject({ kind: "easter-egg", eggKey: "summer" });
    expect(parseVoiceCommand("for Alexis")).toMatchObject({ kind: "easter-egg", eggKey: "alexis" });
    expect(parseVoiceCommand("for Luna")).toMatchObject({ kind: "easter-egg", eggKey: "luna" });
  });
});
