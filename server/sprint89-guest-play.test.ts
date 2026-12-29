import { describe, expect, it } from "vitest";
import {
  actGuestBlackjack,
  dealGuestBlackjack,
  migrateGuestPlayProgress,
  playGuestGame,
  resetGuestPlayMemoryForTests,
  startGuestPlay,
  verifyGuestPlayRound,
} from "./guest-play-store";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { handTotal, settleBlackjackHand } from "@shared/guest-blackjack";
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
    await db.insert(users).values({ id, openId: `sprint89-${id}`, name: `sprint89-${id}`, username: `s89${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

describe("Sprint 89 guest play and blackjack", () => {
  it("lets a guest start and play without auth", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    expect(started.chips).toBeGreaterThan(0);
    expect(started.cashValue).toBe(0);
    const dice = await playGuestGame({ token: started.token, game: "dice", wager: 5, pick: "over" });
    expect(dice.success).toBe(true);
    if (dice.success) {
      expect(dice.sky444t).toBe(0);
      expect(dice.serverSeedHash).toHaveLength(64);
    }
  });

  it("deals guest blackjack with hit/stand flow and 3:2 settlement math", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    const dealt = await dealGuestBlackjack({ token: started.token, wager: 10 });
    expect(dealt.success).toBe(true);
    if (!dealt.success) return;
    if (dealt.table.phase === "player") {
      const stood = await actGuestBlackjack({ token: started.token, action: "stand" });
      expect(stood.success).toBe(true);
    }
    const natural = settleBlackjackHand({
      cards: [{ rank: "A", suit: "♠", id: "a" }, { rank: "K", suit: "♥", id: "k" }],
      wager: 10,
      doubled: false,
      stood: true,
      busted: false,
      blackjack: true,
      fromSplit: false,
    }, [{ rank: "9", suit: "♣", id: "9" }, { rank: "8", suit: "♦", id: "8" }]);
    expect(natural.outcome).toBe("blackjack");
    expect(natural.payout).toBe(25);
    expect(handTotal([{ rank: "A", suit: "♠", id: "a" }, { rank: "6", suit: "♥", id: "6" }]).total).toBe(17);
  });

  it("never lets guest play mutate SKY444T balances", async () => {
    resetGuestPlayMemoryForTests();
    const userId = 890000 + (Date.now() % 10000);
    await seedUser(userId);
    await creditSandboxAmount(userId, 40, "sandboxStarterGrant", "sprint89-balance");
    const before = await getUserSky444tBalance(userId);
    const started = await startGuestPlay();
    await playGuestGame({ token: started.token, game: "coinflip", wager: 5, pick: "heads" });
    await dealGuestBlackjack({ token: started.token, wager: 5 });
    const migrated = await migrateGuestPlayProgress(userId, started.token);
    const after = await getUserSky444tBalance(userId);
    expect(after).toBe(before);
    if (migrated.success) expect(migrated.creditedSky444t).toBe(0);
  });

  it("exposes public guest play procedures without a signed-in user", async () => {
    resetGuestPlayMemoryForTests();
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.guestPlay.start();
    expect(started.token.length).toBeGreaterThan(20);
    const played = await caller.guestPlay.play({ token: started.token, game: "slots", wager: 5 });
    expect(played.success).toBe(true);
    await expect(caller.ecosystemPillars.wager({ game: "dice", wager: 5, causeId: "clean-water" })).rejects.toThrow();
    await expect(caller.charityArcade.startCrash({ wager: 5 })).rejects.toThrow();
  });

  it("verifies a revealed server seed hash", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    const played = await playGuestGame({ token: started.token, game: "dice", wager: 5, pick: "under" });
    expect(played.success).toBe(true);
    if (!played.success) return;
    const verified = await verifyGuestPlayRound({
      serverSeed: played.serverSeed,
      serverSeedHash: played.serverSeedHash,
      clientSeed: played.clientSeed,
      nonce: played.nonce,
    });
    expect(verified.hashMatches).toBe(true);
  });
});
