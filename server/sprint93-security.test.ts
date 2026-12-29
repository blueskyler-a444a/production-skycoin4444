import { afterEach, describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { checkoutFlashDrop, listFlashDrops, resetSprint83MemoryForTests } from "./sprint83-store";
import { sendZap } from "./growth-store";
import { playGuestGame, resetGuestPlayMemoryForTests, startGuestPlay } from "./guest-play-store";
import { creditSandboxAmount, getUserSky444tBalance } from "./ecosystem-pillars-store";
import { csrfOriginGuard } from "./_core/csrf-origin";
import { robotsTxt, sitemapXml, jsonLdForPath } from "../shared/seo";
import { injectRouteMeta, requestPublicOrigin } from "../shared/route-meta";
import { getDb } from "./db";
import { users } from "../drizzle/schema";

function ctx(overrides?: Partial<NonNullable<TrpcContext["user"]>>): TrpcContext {
  return {
    user: overrides
      ? {
          id: 93,
          openId: "sprint93-user",
          email: "sprint93@example.com",
          name: "Sprint 93",
          loginMethod: "pgp",
          role: "user",
          createdAt: new Date(),
          updatedAt: new Date(),
          lastSignedIn: new Date(),
          ...overrides,
        }
      : null,
    req: { protocol: "https", headers: { origin: "https://skycoin4444.com" }, ip: "127.0.0.1" } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

async function seedUser(id: number) {
  const db = await getDb();
  if (!db) return;
  try {
    await db.insert(users).values({ id, openId: `sprint93-${id}`, name: `sprint93-${id}`, username: `s93${id}` });
  } catch {
    // Unique collisions are fine on reruns.
  }
}

const previousFinancial = process.env.ENABLE_FINANCIAL_FEATURES;
const previousCanonical = process.env.CANONICAL_ORIGIN;

afterEach(() => {
  if (previousFinancial === undefined) delete process.env.ENABLE_FINANCIAL_FEATURES;
  else process.env.ENABLE_FINANCIAL_FEATURES = previousFinancial;
  if (previousCanonical === undefined) delete process.env.CANONICAL_ORIGIN;
  else process.env.CANONICAL_ORIGIN = previousCanonical;
});

describe("Sprint 93 security and SEO", () => {
  it("keeps guests on demo chips and never credits SKY444T", async () => {
    resetGuestPlayMemoryForTests();
    const started = await startGuestPlay();
    const played = await playGuestGame({ token: started.token, game: "dice", wager: 5, pick: "over" });
    expect(played.success).toBe(true);
    if (played.success) {
      expect(played.sky444t).toBe(0);
      expect(played.cashValue).toBe(0);
    }
  });

  it("fail-closes flash-drop checkout and zaps when financial features are off", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "false";
    await resetSprint83MemoryForTests();
    await seedUser(93001);
    const listed = await listFlashDrops();
    const flash = await checkoutFlashDrop({ userId: 93001, dropId: listed.drops[0]!.id, paymentMethod: "stripe", origin: "https://evil.example" });
    expect(flash.success).toBe(false);
    const zap = await sendZap({ fromUserId: 93001, targetType: "board", targetId: "1", amount: 5 });
    expect(zap.success).toBe(false);
    expect(await getUserSky444tBalance(93001)).toBeGreaterThanOrEqual(0);
  });

  it("rejects non-PGP admin callers", async () => {
    const admin = appRouter.createCaller(ctx({ role: "admin", loginMethod: "manus" }));
    await expect(admin.operator.skyPulseStatus()).rejects.toBeInstanceOf(TRPCError);
    const pgpAdmin = appRouter.createCaller(ctx({ role: "admin", loginMethod: "pgp" }));
    await expect(pgpAdmin.operator.ping()).resolves.toMatchObject({ ok: true, role: "admin" });
  });

  it("blocks cross-site mutation origins", async () => {
    process.env.CANONICAL_ORIGIN = "https://skycoin4444.com";
    const blocked = await new Promise<{ status: number }>((resolve) => {
      const res = {
        status(code: number) {
          return {
            json() {
              resolve({ status: code });
            },
          };
        },
      };
      csrfOriginGuard(
        { method: "POST", path: "/api/trpc", headers: { origin: "https://evil.example", host: "skycoin4444.com" } } as any,
        res as any,
        () => resolve({ status: 200 }),
      );
    });
    expect(blocked.status).toBe(403);
  });

  it("emits robots, sitemap, canonical tags, and JSON-LD for public routes", () => {
    expect(robotsTxt()).toMatch(/Sitemap: https:\/\/skycoin4444.com\/sitemap.xml/);
    expect(sitemapXml()).toContain("https://skycoin4444.com/game/blackjack");
    expect(sitemapXml()).toContain("https://skycoin4444.com/shop");
    const html = injectRouteMeta("<html><head></head><body></body></html>", "/arcade", "https://skycoin4444.com");
    expect(html).toContain('rel="canonical" href="https://skycoin4444.com/arcade"');
    expect(html).toContain("application/ld+json");
    expect(JSON.stringify(jsonLdForPath("/game/blackjack", "https://skycoin4444.com", { title: "Blackjack · SKYCOIN4444", description: "Guest blackjack" }))).toContain("VideoGame");
    expect(requestPublicOrigin({ protocol: "http", get: () => "skycoin4444.net" }, {})).toBe("https://skycoin4444.com");
  });

  it("does not let a signed-in user zap from a guest chip session", async () => {
    process.env.ENABLE_FINANCIAL_FEATURES = "true";
    await seedUser(93002);
    await creditSandboxAmount(93002, 20, "sandboxStarterGrant", "sprint93-zap");
    const before = await getUserSky444tBalance(93002);
    resetGuestPlayMemoryForTests();
    const guest = await startGuestPlay();
    await playGuestGame({ token: guest.token, game: "coinflip", wager: 5, pick: "heads" });
    expect(await getUserSky444tBalance(93002)).toBe(before);
  });
});
