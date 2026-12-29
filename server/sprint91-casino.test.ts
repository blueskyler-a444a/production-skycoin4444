import { describe, expect, it } from "vitest";
import { evaluateVideoPoker, pokerPayout, shufflePokerDeck, buildPokerDeck, dealVideoPoker, drawVideoPoker } from "@shared/guest-video-poker";
import { settleRouletteBets, spinEuropeanRoulette, validateRouletteBet } from "@shared/guest-roulette";
import { modeledCharityShare, resolveCasinoSlots, slotsJackpotAward } from "@shared/guest-slots";
import { minesMultiplier, resolveDiamonds, resolveKeno, resolveLimbo, resolveWheel, towerMultiplier } from "@shared/guest-originals";
import { bytesToFloat, digestToRoll, fairMessage } from "@shared/provably-fair";
import { playGuestDiamonds, playGuestKeno, playGuestLimbo, playGuestWheel, startGuestMines } from "./guest-originals-store";
import {
  collectGuestVideoPoker,
  dealGuestVideoPoker,
  drawGuestVideoPoker,
  joinGuestTournament,
  spinGuestRoulette,
  spinGuestSlots,
} from "./guest-casino-store";
import { migrateGuestPlayProgress, playGuestGame, resetGuestPlayMemoryForTests, startGuestPlay, verifyGuestPlayRound } from "./guest-play-store";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint91-${id}`, name: `sprint91-${id}`, username: `s91${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

describe("Sprint 91 casino math and guest tables", () => {
  it("pays Jacks-or-Better hands from the 9/6 table", () => {
    const royal = evaluateVideoPoker([
      { rank: "A", suit: "♠", id: "1" },
      { rank: "K", suit: "♠", id: "2" },
      { rank: "Q", suit: "♠", id: "3" },
      { rank: "J", suit: "♠", id: "4" },
      { rank: "10", suit: "♠", id: "5" },
    ]);
    expect(royal.rank).toBe("royal-flush");
    expect(pokerPayout(5, royal.multiplier)).toBe(4000);
    const jacks = evaluateVideoPoker([
      { rank: "J", suit: "♠", id: "1" },
      { rank: "J", suit: "♥", id: "2" },
      { rank: "3", suit: "♣", id: "3" },
      { rank: "8", suit: "♦", id: "4" },
      { rank: "9", suit: "♠", id: "5" },
    ]);
    expect(jacks.rank).toBe("jacks-or-better");
    expect(pokerPayout(10, jacks.multiplier)).toBe(10);
    const lowPair = evaluateVideoPoker([
      { rank: "10", suit: "♠", id: "1" },
      { rank: "10", suit: "♥", id: "2" },
      { rank: "3", suit: "♣", id: "3" },
      { rank: "8", suit: "♦", id: "4" },
      { rank: "9", suit: "♠", id: "5" },
    ]);
    expect(lowPair.rank).toBe("none");
    const dealt = dealVideoPoker(shufflePokerDeck(buildPokerDeck(), "0123456789abcdef0123456789abcdef"), 5);
    const drawn = drawVideoPoker(dealt, [true, true, true, true, true]);
    expect(drawn.cards).toHaveLength(5);
  });

  it("settles European roulette inside and outside bets", () => {
    expect(validateRouletteBet({ type: "straight", amount: 5, numbers: [17] })).toBeNull();
    expect(validateRouletteBet({ type: "split", amount: 5, numbers: [1, 2] })).toBeNull();
    expect(validateRouletteBet({ type: "split", amount: 5, numbers: [1, 5] })).toBeTruthy();
    const spin = spinEuropeanRoulette(0);
    expect(spin.number).toBe(0);
    const settled = settleRouletteBets([
      { type: "straight", amount: 1, numbers: [0] },
      { type: "red", amount: 1 },
      { type: "dozen", amount: 1, index: 1 },
    ], 0);
    expect(settled.payout).toBe(36);
    const redWin = settleRouletteBets([{ type: "red", amount: 5 }], 1);
    expect(redWin.payout).toBe(10);
  });

  it("pays crypto originals from published tables and verifies the fairness cursor", () => {
    expect(minesMultiplier(3, 1)).toBeGreaterThan(1);
    expect(resolveLimbo("ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff", 2).result).toBeGreaterThanOrEqual(1);
    expect(resolveLimbo("0000000100000000000000000000000000000000000000000000000000000000", 1.01).result).toBeGreaterThan(1);
    expect(resolveKeno("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", [1, 2, 3]).drawn).toHaveLength(10);
    expect(resolveWheel("bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "medium").payoutMultiplier).toBeGreaterThanOrEqual(0);
    expect(resolveDiamonds("cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc").gems).toHaveLength(5);
    expect(towerMultiplier("medium", 1)).toBeGreaterThan(1);
    expect(fairMessage("guest", 3, 1)).toBe("guest:3:1");
    expect(digestToRoll("0123456789abcdef0123456789abcdef")).toBeGreaterThan(0);
    expect(bytesToFloat("0123456789abcdef0123456789abcdef")).toBeGreaterThanOrEqual(0);
  });

  it("resolves 3-reel and 5-reel slots with a modeled charity share", () => {
    const three = resolveCasinoSlots("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", 3, "sky-neon");
    expect(three.reels).toHaveLength(3);
    const five = resolveCasinoSlots("bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", 5, "charity-gold");
    expect(five.reels).toHaveLength(5);
    expect(modeledCharityShare(50)).toBe(5);
    expect(slotsJackpotAward(444)).toBe(111);
  });

  it("lets a guest play poker, roulette, slots, and a tournament without touching SKY444T", async () => {
    resetGuestPlayMemoryForTests();
    const userId = 910000 + (Date.now() % 10000);
    await seedUser(userId);
    await creditSandboxAmount(userId, 40, "sandboxStarterGrant", "sprint91-balance");
    const before = await getUserSky444tBalance(userId);
    const started = await startGuestPlay();
    const dealt = await dealGuestVideoPoker({ token: started.token, wager: 5 });
    expect(dealt.success).toBe(true);
    const drawn = await drawGuestVideoPoker({ token: started.token, held: [true, false, true, false, true] });
    expect(drawn.success).toBe(true);
    if (drawn.success && drawn.table.phase === "double") {
      const collected = await collectGuestVideoPoker({ token: started.token });
      expect(collected.success).toBe(true);
    }
    const roulette = await spinGuestRoulette({
      token: started.token,
      bets: [{ type: "red", amount: 5 }, { type: "straight", amount: 1, numbers: [7] }],
    });
    expect(roulette.success).toBe(true);
    if (roulette.success) {
      const verified = await verifyGuestPlayRound({
        serverSeed: roulette.serverSeed,
        serverSeedHash: roulette.serverSeedHash,
        clientSeed: roulette.clientSeed,
        nonce: roulette.nonce,
      });
      expect(verified.hashMatches).toBe(true);
    }
    const mines = await startGuestMines({ token: started.token, wager: 5, mineCount: 3 });
    expect(mines.success).toBe(true);
    const limbo = await playGuestLimbo({ token: started.token, wager: 5, target: 2 });
    expect(limbo.success).toBe(true);
    if (limbo.success) {
      const verified = await verifyGuestPlayRound({
        serverSeed: limbo.serverSeed,
        serverSeedHash: limbo.serverSeedHash,
        clientSeed: limbo.clientSeed,
        nonce: limbo.nonce,
      });
      expect(verified.hashMatches).toBe(true);
      expect(limbo.cashValue).toBe(0);
      expect(limbo.sky444t).toBe(0);
    }
    const keno = await playGuestKeno({ token: started.token, wager: 5, picks: [1, 2, 3, 4] });
    expect(keno.success).toBe(true);
    const wheel = await playGuestWheel({ token: started.token, wager: 5, risk: "low" });
    expect(wheel.success).toBe(true);
    const diamonds = await playGuestDiamonds({ token: started.token, wager: 5 });
    expect(diamonds.success).toBe(true);
    const slots = await spinGuestSlots({ token: started.token, wager: 5, reels: 5, skin: "midnight-felt" });
    expect(slots.success).toBe(true);
    if (slots.success) {
      expect(slots.cashValue).toBe(0);
      expect(slots.sky444t).toBe(0);
      expect(slots.charityShare).toBe(0);
    }
    const joined = await joinGuestTournament({ token: started.token });
    expect(joined.success).toBe(true);
    const migrated = await migrateGuestPlayProgress(userId, started.token);
    const after = await getUserSky444tBalance(userId);
    expect(after).toBe(before);
    if (migrated.success) expect(migrated.creditedSky444t).toBe(0);
  });

  it("exposes public casino procedures and keeps real wagers gated", async () => {
    resetGuestPlayMemoryForTests();
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.guestPlay.start();
    const lobby = await caller.guestPlay.lobby();
    expect(lobby.cashValue).toBe(0);
    const slots = await caller.guestPlay.spinSlots({ token: started.token, wager: 5, reels: 3, skin: "sky-neon" });
    expect(slots.success).toBe(true);
    await expect(caller.ecosystemPillars.wager({ game: "dice", wager: 5, causeId: "clean-water" })).rejects.toThrow();
    const legacy = await playGuestGame({ token: started.token, game: "slots", wager: 5 });
    expect(legacy.success).toBe(true);
  });
});
