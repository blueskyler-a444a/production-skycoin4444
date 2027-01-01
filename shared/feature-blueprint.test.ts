import { describe, expect, it } from "vitest";
import {
  BLUEPRINT_MODULES,
  ENGINEERING_WAVES,
  FIRST_10_PRIORITIES,
  Poll,
  compareItems,
  copyrightWorkflow,
  dueFlashcards,
  fairPlayCheck,
  hopeEval,
  hopeUsage,
  impactReceipt,
  operatorCan,
  orderTransition,
  reviewFlashcard,
  streamHealth,
  trustLabel,
  web3ActionGuard,
} from "./feature-blueprint";

describe("feature blueprint", () => {
  it("12 modules, 7 waves, first 10 priorities, trust labels honest", () => {
    expect(BLUEPRINT_MODULES).toHaveLength(12);
    expect(ENGINEERING_WAVES).toHaveLength(7);
    expect(FIRST_10_PRIORITIES).toHaveLength(10);
    expect(trustLabel({ deployed: true, operational: true, simulated: true }).label).toBe("simulation");
    expect(trustLabel({ deployed: false, operational: false, simulated: false }).label).toBe("unavailable");
    expect(trustLabel({ deployed: true, operational: true, simulated: false }).label).toBe("live");
  });
  it("polls: one person one vote, close enforced", () => {
    const poll = new Poll("Chess night?", ["Fri", "Sat"], 1000);
    poll.vote("a", 0, 500);
    poll.vote("a", 1, 600);
    poll.vote("b", 1, 600);
    expect(poll.results()).toEqual([
      { option: "Fri", votes: 0, pct: 0 },
      { option: "Sat", votes: 2, pct: 100 },
    ]);
    expect(() => poll.vote("c", 0, 2000)).toThrow(/closed/);
  });
  it("HOPE usage/evals visible; flashcards spaced; stream health", () => {
    expect(hopeUsage({ requests: 10, tokens: 5000, costCredits: 95, budgetCredits: 100 }).warning).toContain("budget");
    expect(hopeEval({ cases: 100, passed: 92, hallucinationsFlagged: 2 }).passRatePct).toBe(92);
    const card = { id: "c1", front: "hola", back: "hello", intervalDays: 1, ease: 2.5, dueAt: 0 };
    const reviewed = reviewFlashcard(card, 3, 0);
    expect(reviewed.intervalDays).toBeGreaterThan(1);
    expect(dueFlashcards([reviewed], 0)).toHaveLength(0);
    expect(reviewFlashcard(card, 0, 0).intervalDays).toBe(0);
    expect(streamHealth({ bitrateKbps: 6000, droppedFramesPct: 0.5, viewers: 50, chatMessagesPerMin: 20 }).grade).toBe("excellent");
  });
  it("fair play, market compare, order state machine", () => {
    expect(fairPlayCheck({ movesPerSecond: 9, engineCorrelationPct: 99, accountAgeDays: 2, reports: 6 }).action).toBe("human review");
    expect(fairPlayCheck({ movesPerSecond: 0.1, engineCorrelationPct: 40, accountAgeDays: 365, reports: 0 }).action).toBe("clear");
    const compared = compareItems([
      { sku: "a", title: "A", priceCredits: 100, rating01: 0.9, charityShare: 0.1 },
      { sku: "b", title: "B", priceCredits: 900, rating01: 0.5, charityShare: 0 },
    ]);
    expect(compared[0]!.sku).toBe("a");
    expect(orderTransition("placed", "fulfilled").allowed).toBe(false);
    expect(orderTransition("placed", "paid-simulated").allowed).toBe(true);
    expect(orderTransition("refunded", "fulfilled").allowed).toBe(false);
  });
  it("web3 guard, copyright, impact, operator roles", () => {
    expect(web3ActionGuard({ action: "send", network: "sepolia-testnet", amount: 1 }).allowed).toBe(true);
    const mainnet = web3ActionGuard({ action: "send", network: "mainnet", amount: 1 });
    expect(mainnet.allowed).toBe(false);
    expect(mainnet.warnings.join(" ")).toContain("not real assets");
    expect(copyrightWorkflow({ claimType: "takedown", hasEvidence: false }).status).toBe("needs-evidence");
    expect(impactReceipt({ orgId: "org1", orgVerified: false, amountCredits: 50, milestone: "meals" }).fraudReview).toContain("fraud review");
    expect(operatorCan("viewer", "flags:toggle")).toBe(false);
    expect(operatorCan("admin", "roles:assign")).toBe(true);
  });
});
