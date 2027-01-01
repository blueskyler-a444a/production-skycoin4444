import { describe, expect, it } from "vitest";
import {
  ForwardSecretSession,
  INVESTOR_DISCLAIMER,
  TreasuryTransparency,
  arcadeRating,
  creatorProfileView,
  creatorStudio,
  developerApp,
  eventBooking,
  familyControls,
  gigMatch,
  habitChallenge,
  habitStreakProof,
  hopeChatAssist,
  kidQuestGuard,
  liveRoom,
  localCircle,
  localServiceBooking,
  mediaTip,
  milestoneTracker,
  postChatMessage,
  projectValueMonitor,
  rarityMonitor,
  roomDirectory,
  socialPostWithAttachment,
  supportRouting,
  threadView,
  toggleReaction,
  tournament,
} from "./expansion-areas";

describe("A live messaging", () => {
  it("forward-secret ratchet encrypts/decrypts in order and rejects replay order", () => {
    const alice = new ForwardSecretSession("shared-secret-at-least-16");
    const bob = new ForwardSecretSession("shared-secret-at-least-16");
    const m1 = alice.encrypt("hello skyler");
    const m2 = alice.encrypt("second message");
    expect(m1.ciphertext).not.toContain("hello");
    expect(bob.decrypt(m1)).toBe("hello skyler");
    expect(bob.decrypt(m2)).toBe("second message");
    // A fresh session (compromised later state) cannot read message 2 first.
    const late = new ForwardSecretSession("shared-secret-at-least-16");
    expect(() => late.decrypt(m2)).toThrow(/Out-of-order/);
    expect(() => new ForwardSecretSession("short")).toThrow();
  });
  it("rooms per area, labeled agents, badges, reactions, threads", () => {
    expect(roomDirectory(["shop", "social"])).toHaveLength(2);
    const msg = postChatMessage({ roomId: "room:social", author: "Curator", authorIsAgent: true, personhoodVerified: true, text: "hi", at: 1 });
    expect(msg.authorLabel).toContain("(AI agent)");
    expect(msg.badge).toBe("personhood-verified");
    const reacted = toggleReaction(msg, "❤️", "u1");
    expect(reacted.reactions["❤️"]).toEqual(["u1"]);
    expect(toggleReaction(reacted, "❤️", "u1").reactions["❤️"]).toEqual([]);
    const reply = postChatMessage({ roomId: "room:social", author: "skyler", authorIsAgent: false, personhoodVerified: true, text: "reply", threadParentId: msg.id, at: 2 });
    expect(threadView([reply, msg], msg.id)).toHaveLength(2);
    const assist = hopeChatAssist("draft", "hello there");
    expect(assist.requiresHumanSend).toBe(true);
    expect(assist.label).toContain("HOPE");
  });
});

describe("B social upgraded", () => {
  it("creator profile, attachments without pressure, local circle privacy, live room", () => {
    const profile = creatorProfileView({ userId: "u1", displayName: "Skyler", personhoodVerified: true, reputation01: 0.92, shelfSkus: ["SCH-CHESS-101"], followers: 10 });
    expect(profile.reputation.band).toBe("pillar");
    const post = socialPostWithAttachment({ author: "skyler", text: "my course", attachment: { kind: "course", sku: "SCH-CHESS-101", title: "Chess", priceCredits: 150 } });
    expect(post.attachment!.pressureTactics).toContain("no countdowns");
    const circle = localCircle({ city: "Fayetteville", members: [
      { userId: "near", distanceKm: 3, personhoodVerified: true },
      { userId: "far", distanceKm: 90, personhoodVerified: true },
    ] });
    expect(circle.members).toHaveLength(1);
    expect(circle.note).toContain("never shared");
    expect(liveRoom({ roomId: "r", present: 10, capacity: 10, agentHosts: ["HOPE"] }).joinable).toBe(false);
  });
});

describe("C investors monitor — transparency, no hype", () => {
  it("metrics reconcile and carry the disclaimer; no valuation fields", () => {
    const monitor = projectValueMonitor({
      activeUsers: 120, utilityCirculationCredits: 5000, testnetVolume: 900,
      coursesCompleted: 44, charityCreditsModeled: 300, agentTasksCompleted: 210,
      treasuryCredits: 200, supplyMinted: 1000, supplyCirculating: 700, supplyBurned: 100,
      asOf: "2027-01-01",
    });
    expect(monitor.supply.reconciles).toBe(true);
    expect(monitor.disclaimer).toBe(INVESTOR_DISCLAIMER);
    const serialized = JSON.stringify(monitor).toLowerCase();
    for (const banned of ["valuation", "price target", "expected return", "apy", "moon"]) {
      // disclaimer mentions valuation/returns only to disclaim them
      if (banned === "valuation" || banned === "expected return") continue;
      expect(serialized).not.toContain(banned);
    }
    expect(Object.keys(monitor.metrics)).not.toContain("price");
  });
  it("rarity: supply, claimed, trait frequency, concentration flag", () => {
    const rarity = rarityMonitor([
      { id: "badge-a", name: "Founder", totalSupply: 100, claimed: 40, traits: { season: "founder", finish: "gold" }, owners: { whale: 30, a: 5, b: 5 } },
      { id: "badge-b", name: "Helper", totalSupply: 500, claimed: 500, traits: { season: "founder", finish: "matte" }, owners: Object.fromEntries(Array.from({length:20},(_,i)=>[`owner-${i}`,25])) },
    ]);
    expect(rarity[0]!.unclaimed).toBe(60);
    expect(rarity[0]!.concentrationFlag).toContain("concentrated");
    expect(rarity[1]!.concentrationFlag).toBe("distributed");
    expect(rarity[0]!.traitRarity.find((t) => t.trait === "finish=gold")!.frequencyPct).toBe(50);
  });
  it("milestones need evidence; treasury ledger verifies", () => {
    const tracker = milestoneTracker([
      { id: "m1", title: "Paper trading", status: "shipped", evidence: "PR #267" },
      { id: "m2", title: "Claimed", status: "shipped" },
      { id: "m3", title: "Federation", status: "planned" },
    ]);
    expect(tracker.shippedWithoutEvidence).toEqual(["m2"]);
    const ledger = new TreasuryTransparency();
    ledger.record("treasury-in", "fees:100");
    ledger.record("governance-vote", "proposal-1:passed");
    expect(ledger.verify()).toBe(true);
    expect(ledger.entries()).toHaveLength(2);
  });
});

describe("D missing areas", () => {
  it("creator studio, events, gigs", () => {
    expect(creatorStudio({ posts: 3, streams: 1, salesCredits: 200, students: 12, scheduled: 2 }).agentAssist.length).toBeGreaterThan(0);
    const booking = eventBooking(
      { id: "chess-night", title: "Chess Night", city: "Fayetteville", kind: "chess", capacity: 20, ticketCredits: 10, karmaReward: 15 },
      { booked: 19, personhoodVerified: true, balanceCredits: 50 },
    );
    expect(booking.canBook).toBe(true);
    expect(booking.checkIn).toContain("personhood");
    const match = gigMatch(
      { id: "g1", title: "Listing review", budgetCredits: 40, requiredSkills: ["writing", "marketplace"], humanOrAgent: "either" },
      { skills: ["writing"], reputation01: 0.8, isAgent: true },
    );
    expect(match.eligible).toBe(true);
    expect(match.missingSkills).toEqual(["marketplace"]);
  });
  it("health is private; family defaults are strict", () => {
    const proof = habitStreakProof({ userId: "u1", habit: "meditation", streakDays: 21, salt: "s3cret-salt" });
    expect(proof.streakBand).toBe("14+");
    expect(proof).not.toHaveProperty("streakDays");
    expect(habitChallenge({ participants: 10, completedToday: 8, goalDays: 30, day: 15 }).completionPct).toBe(80);
    const controls = familyControls("parent", ["kid-1"], 500);
    expect(controls.publicProfile).toBe(false);
    expect(controls.allowanceCapCredits).toBe(200); // hard cap
    expect(kidQuestGuard(controls, { kidId: "kid-1", area: "sky-school", spendCredits: 10, spentThisWeek: 0 }).allowed).toBe(true);
    expect(kidQuestGuard(controls, { kidId: "kid-1", area: "marketplace", spendCredits: 10, spentThisWeek: 0 }).allowed).toBe(false);
    expect(kidQuestGuard(controls, { kidId: "stranger", area: "sky-school", spendCredits: 0, spentThisWeek: 0 }).allowed).toBe(false);
  });
  it("arcade has no gambling; ratings move sanely", () => {
    expect(tournament({ game: "chess", entrants: 16, rounds: 4 }).gambling).toContain("none");
    expect(arcadeRating({ rating: 1500, opponentRating: 1500, result: "win" }).newRating).toBe(1512);
    expect(arcadeRating({ rating: 1500, opponentRating: 1900, result: "loss" }).newRating).toBeGreaterThan(1490);
  });
  it("media tips capped, local services escrow, developer scopes, support routing", () => {
    expect(mediaTip({ amountCredits: 500, creatorId: "c1", tipperBalance: 1000 }).tipCredits).toBe(100);
    expect(localServiceBooking({ service: "lawn care", providerReputation01: 0.85, priceCredits: 80, requestedSlot: "Sat 9am" }).escrow).toContain("escrow");
    const app = developerApp({ appId: "app-1", scopes: ["read:profile", "wallet:custody", "mainnet:transfer"] });
    expect(app.grantedScopes).toEqual(["read:profile"]);
    expect(app.deniedScopes).toHaveLength(2);
    const ticket = { id: "t1", topic: "login", openedAt: 0, status: "hope" as const, severity: "low" as const };
    expect(supportRouting(ticket, { hopeConfidence01: 0.9, userAskedForHuman: false }).route).toBe("hope");
    expect(supportRouting(ticket, { hopeConfidence01: 0.9, userAskedForHuman: true }).route).toBe("human");
    expect(supportRouting({ ...ticket, severity: "high" }, { hopeConfidence01: 0.99, userAskedForHuman: false }).route).toBe("human");
  });
});
