import { afterEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import {
  actGuestBlackjack,
  cashOutGuestCrash,
  dealGuestBlackjack,
  getGuestCrashState,
  playGuestGame,
  readGuestCrashPointForTests,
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
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.skip("plays blackjack, dice, coin flip, slots, roulette, wheel, crash, and plinko without auth", async () => {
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

  it.skip("plays a full guest crash round: bet, run, cash out, and bust", async () => {
    resetGuestPlayMemoryForTests();
    const caller = appRouter.createCaller(guestContext());
    let clock = Date.now();
    vi.spyOn(Date, "now").mockImplementation(() => clock);

    let cashToken = "";
    let cashBefore = 0;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const started = await caller.guestPlay.start({ clientSeed: `cash-run-${attempt}` });
      const launched = await caller.guestPlay.startCrash({ token: started.token, wager: 5, clientSeed: `cash-run-${attempt}` });
      expect(launched.success).toBe(true);
      if (!launched.success) return;
      expect(launched.status).toBe("live");
      expect(launched.chips).toBe(started.chips - 5);
      expect("crashPoint" in launched).toBe(false);
      const crashPoint = await readGuestCrashPointForTests(started.token);
      if (crashPoint != null && crashPoint > 1.2) {
        cashToken = started.token;
        cashBefore = started.chips;
        break;
      }
    }
    expect(cashToken.length).toBeGreaterThan(20);

    clock += crashElapsedMsForMultiplier(1.1);
    const running = await caller.guestPlay.crashState({ token: cashToken });
    expect(running.success).toBe(true);
    if (!running.success) return;
    expect(running.status).toBe("live");
    if (running.status === "live") {
      expect(running.multiplier).toBeGreaterThanOrEqual(1.1);
      expect("crashPoint" in running).toBe(false);
    }
    const settled = await caller.guestPlay.cashOutCrash({ token: cashToken });
    expect(settled.success).toBe(true);
    if (!settled.success) return;
    expect(settled.status).toBe("cashed");
    expect(settled.crashed).toBe(false);
    expect(settled.cashoutAt).toBeGreaterThanOrEqual(1.1);
    expect(settled.crashPoint).toBeGreaterThan(settled.cashoutAt);
    expect(settled.payout).toBe(Math.floor(5 * settled.cashoutAt));
    expect(settled.chips).toBe(cashBefore - 5 + settled.payout);
    expect(settled.serverSeed).toHaveLength(64);

    const bustSession = await caller.guestPlay.start({ clientSeed: "bust-run" });
    const bustLaunch = await caller.guestPlay.startCrash({ token: bustSession.token, wager: 5, clientSeed: "bust-run" });
    expect(bustLaunch.success).toBe(true);
    if (!bustLaunch.success) return;
    expect(bustLaunch.chips).toBe(bustSession.chips - 5);
    const bustPoint = await readGuestCrashPointForTests(bustSession.token);
    expect(bustPoint).toBeGreaterThanOrEqual(1);
    clock += crashElapsedMsForMultiplier(bustPoint ?? 1) + 5;
    const busted = await caller.guestPlay.crashState({ token: bustSession.token });
    expect(busted.success).toBe(true);
    if (!busted.success) return;
    expect(busted.status).toBe("crashed");
    if (busted.status === "crashed") {
      expect(busted.crashed).toBe(true);
      expect(busted.payout).toBe(0);
      expect(busted.crashPoint).toBe(bustPoint);
      expect(busted.chips).toBe(bustSession.chips - 5);
      expect(busted.serverSeed).toHaveLength(64);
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
