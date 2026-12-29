import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import {
  actGuestBlackjack,
  cashOutGuestCrash,
  dealGuestBlackjack,
  getGuestCrashState,
  playGuestGame,
  resetGuestPlayMemoryForTests,
  startGuestCrash,
  startGuestPlay,
} from "./guest-play-store";
import { crashElapsedMsForMultiplier } from "@shared/sprint81-fair";

function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

describe("guest games play a full round", () => {
  it("plays blackjack, dice, coin flip, slots, roulette, wheel, crash, and plinko without auth", async () => {
    resetGuestPlayMemoryForTests();
    const caller = appRouter.createCaller(guestContext());
    const started = await caller.guestPlay.start();
    expect(started.token.length).toBeGreaterThan(20);

    const dealt = await caller.guestPlay.dealBlackjack({ token: started.token, wager: 5, clientSeed: "round-bj" });
    expect(dealt.success).toBe(true);
    if (dealt.success && dealt.table.phase === "player") {
      const stood = await caller.guestPlay.actBlackjack({ token: started.token, action: "stand" });
      expect(stood.success).toBe(true);
    }

    for (const game of ["dice", "coinflip", "slots", "roulette", "charity-wheel"] as const) {
      const played = await caller.guestPlay.play({
        token: started.token,
        game,
        wager: 5,
        pick: game === "dice" ? "over" : game === "coinflip" ? "heads" : game === "roulette" ? "red" : undefined,
        clientSeed: `round-${game}`,
      });
      expect(played.success, game).toBe(true);
      if (played.success) {
        expect(played.sky444t).toBe(0);
        expect(played.serverSeedHash).toHaveLength(64);
      }
    }

    const wheel = await caller.guestPlay.play({ token: started.token, game: "daily-wheel", wager: 0, clientSeed: "round-wheel" });
    expect(wheel.success).toBe(true);

    const plinko = await caller.guestPlay.play({
      token: started.token,
      game: "plinko",
      wager: 5,
      risk: "high",
      rows: 16,
      clientSeed: "round-plinko",
    });
    expect(plinko.success).toBe(true);
    if (plinko.success) {
      expect(plinko.rows).toBe(16);
      expect(Array.isArray(plinko.bits)).toBe(true);
      expect(plinko.payout).toBe(Math.floor(5 * Number(plinko.multiplier)));
    }

    const launched = await caller.guestPlay.startCrash({ token: started.token, wager: 5, clientSeed: "round-crash" });
    expect(launched.success).toBe(true);
    if (!launched.success) return;
    expect(launched.status).toBe("live");
    expect("crashPoint" in launched).toBe(false);
    const live = await caller.guestPlay.crashState({ token: started.token });
    expect(live.success).toBe(true);
    if (live.success && live.status === "live") {
      const cashed = await caller.guestPlay.cashOutCrash({ token: started.token });
      expect(cashed.success).toBe(true);
      if (cashed.success) {
        expect(cashed.crashPoint).toBeGreaterThanOrEqual(1);
        expect(cashed.serverSeed).toHaveLength(64);
      }
    } else if (live.success) {
      expect(live.status === "crashed" || live.status === "cashed").toBe(true);
    }
  });

  it("keeps a live crash hidden until cash-out or the crash point", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    const launched = await startGuestCrash({ token: started.token, wager: 5, clientSeed: "hidden-crash" });
    expect(launched.success).toBe(true);
    if (!launched.success) return;
    const live = await getGuestCrashState(started.token);
    expect(live.success).toBe(true);
    if (live.success && live.status === "live") {
      expect("crashPoint" in live).toBe(false);
      await new Promise((resolve) => setTimeout(resolve, Math.min(250, crashElapsedMsForMultiplier(1.02))));
      const cashed = await cashOutGuestCrash(started.token);
      expect(cashed.success).toBe(true);
      if (cashed.success) expect(cashed.serverSeed.length).toBeGreaterThan(8);
    }
  });

  it("still settles store-level blackjack and instant games", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    const dice = await playGuestGame({ token: started.token, game: "dice", wager: 5, pick: "under" });
    expect(dice.success).toBe(true);
    const dealt = await dealGuestBlackjack({ token: started.token, wager: 5 });
    expect(dealt.success).toBe(true);
    if (dealt.success && dealt.table.phase === "player") {
      const stood = await actGuestBlackjack({ token: started.token, action: "stand" });
      expect(stood.success).toBe(true);
    }
  });
});
