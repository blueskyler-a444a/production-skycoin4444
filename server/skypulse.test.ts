import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import {
  SKY_PULSE_PERSONAS,
  containsRoboticTropes,
  generatePulseDraft,
  groqApiKey,
  isDuplicateContent,
  isDuplicateTopic,
  personaFitsSurface,
  pickFallbackDraft,
  topicKeyFrom,
} from "./services/skyPulseEngine";
import { SKY_PULSE_FALLBACKS } from "./services/skyPulseFallbacks";
import { jitteredDelayMs, shouldSkipQuietTick, withinRateLimit, SKY_PULSE_CADENCE } from "./services/skyPulseScheduler";
import { generateAndPublishBurst, generateAndPublishPulse, getSkyPulseRuntime, resetSkyPulseMemoryForTests, updateSkyPulseRuntime } from "./services/skyPulseStore";
import { validateLittyLoungeContent } from "@shared/imageboards";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(overrides?: Partial<AuthenticatedUser>): TrpcContext {
  const user: AuthenticatedUser = {
    id: 72,
    openId: "skypulse-user",
    email: "skypulse@example.com",
    name: "SkyPulse User",
    loginMethod: "pgp",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
  return {
    user,
    req: { protocol: "https", headers: { cookie: "" } } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

beforeEach(async () => {
  await resetSkyPulseMemoryForTests();
});

afterEach(async () => {
  await resetSkyPulseMemoryForTests();
  delete process.env.ENABLE_SKYPULSE_AUTOPOST;
  delete process.env.BUILT_IN_FORGE_API_KEY;
  delete process.env.GROQ_API_KEY;
  vi.unstubAllGlobals();
});

describe("SkyPulse personas and anti-cliche engine", () => {
  it("defines contrasting host personas", () => {
    expect(SKY_PULSE_PERSONAS.length).toBeGreaterThanOrEqual(12);
    const voices = new Set(SKY_PULSE_PERSONAS.map(persona => persona.voice));
    const quirks = new Set(SKY_PULSE_PERSONAS.map(persona => persona.quirk));
    expect(voices.size).toBe(SKY_PULSE_PERSONAS.length);
    expect(quirks.size).toBe(SKY_PULSE_PERSONAS.length);
    expect(SKY_PULSE_PERSONAS.some(persona => persona.age21 && persona.boards.includes("litty"))).toBe(true);
  });

  it("rejects stiff AI tropes, hashtag spam, emoji spam, and bullet essays", () => {
    expect(containsRoboticTropes("Let's delve into this tapestry of ideas.")).toBe(true);
    expect(containsRoboticTropes("In today's fast-paced world this is a game-changer.")).toBe(true);
    expect(containsRoboticTropes("this will elevate the whole feed")).toBe(true);
    expect(containsRoboticTropes("As an AI I cannot help.")).toBe(true);
    expect(containsRoboticTropes("- first point\n- second point\n- third point")).toBe(true);
    expect(containsRoboticTropes("gm #sky #pulse #lounge #arcade")).toBe(true);
    expect(containsRoboticTropes("🔥🔥🔥🔥 let's go")).toBe(true);
    expect(containsRoboticTropes("coffee's cold and the health check finally went green.")).toBe(false);
  });

  it("keeps a large non-robotic fallback pool", () => {
    expect(SKY_PULSE_FALLBACKS.length).toBeGreaterThanOrEqual(100);
    const surfaces = new Set(SKY_PULSE_FALLBACKS.map(item => item.surface));
    for (const needed of ["social", "social-comment", "reel-comment", "litty-thread", "squads", "arcade", "school", "charity", "karma"]) {
      expect(surfaces.has(needed as typeof SKY_PULSE_FALLBACKS[number]["surface"])).toBe(true);
    }
    for (const item of SKY_PULSE_FALLBACKS) {
      expect(containsRoboticTropes(`${item.subject ?? ""}\n${item.content}`)).toBe(false);
      if (item.boardSlug === "litty" || item.surface.startsWith("litty")) {
        expect(validateLittyLoungeContent(item.content, false).ok).toBe(true);
      }
    }
  });

  it("deduplicates recent topics and repeated post bodies", () => {
    expect(isDuplicateTopic("health-check-lied", ["health-check-lied"])).toBe(true);
    expect(isDuplicateTopic("beanie-weather", ["health-check-lied"])).toBe(false);
    expect(topicKeyFrom("Health Check Lied!")).toBe("health-check-lied");
    expect(isDuplicateContent("rollback first. pride later.", ["Rollback first. Pride later."])).toBe(true);
    expect(isDuplicateContent("two rounds, then water.", ["rollback first. pride later."])).toBe(false);
  });

  it("keeps Litty Lounge posts on the 21+ persona", () => {
    const lounge = SKY_PULSE_PERSONAS.find(persona => persona.id === "litty-nightowl")!;
    const dev = SKY_PULSE_PERSONAS.find(persona => persona.id === "late-night-dev")!;
    expect(personaFitsSurface(lounge, "litty-thread")).toBe(true);
    expect(personaFitsSurface(dev, "litty-thread")).toBe(false);
    expect(personaFitsSurface(dev, "school")).toBe(true);
  });

  it("falls back when Groq is unavailable and avoids recent subjects", async () => {
    const persona = SKY_PULSE_PERSONAS[0]!;
    const first = pickFallbackDraft({
      persona,
      surface: "boards-thread",
      recentTopics: [],
      context: {
        shopDrops: [],
        dropshipItems: [],
        schoolCourses: [],
        wagerNotes: [],
        boardTopics: [],
      },
      rng: () => 0,
    });
    expect(first?.source).toBe("fallback");
    const second = await generatePulseDraft({
      persona,
      surface: "boards-thread",
      recentTopics: first ? [first.topicKey] : [],
      rng: () => 0,
    });
    expect(second).toBeTruthy();
    expect(second?.topicKey).not.toBe(first?.topicKey);
  });

  it("uses Groq JSON when the model stays in voice", async () => {
    process.env.GROQ_API_KEY = "test-groq-key";
    expect(groqApiKey()).toBe("test-groq-key");
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({
        subject: "clock skew again",
        content: "ntp was the whole bug. anyone else chase the wrong layer first?",
        topicKey: "clock-skew-again",
      }) } }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    const draft = await generatePulseDraft({
      persona: SKY_PULSE_PERSONAS[0]!,
      surface: "social",
      recentTopics: [],
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(draft?.source).toBe("groq");
    expect(draft?.content).toMatch(/ntp was the whole bug/);
    const [, init] = fetchImpl.mock.calls[0]!;
    expect(JSON.parse(String(init?.body)).model).toBe("openai/gpt-oss-20b");
  });
});

describe("SkyPulse jittered rate limits", () => {
  it("keeps delays inside each cadence window and off exact clockwork", () => {
    const noon = new Date("2026-12-29T15:00:00Z");
    const chill = jitteredDelayMs("chill", () => 0, noon);
    const chillMax = jitteredDelayMs("chill", () => 0.999, noon);
    expect(chill).toBe(SKY_PULSE_CADENCE.chill.minMs);
    expect(chillMax).toBeGreaterThan(SKY_PULSE_CADENCE.chill.minMs);
    expect(chillMax).toBeLessThanOrEqual(SKY_PULSE_CADENCE.chill.maxMs);
    const samples = new Set(Array.from({ length: 12 }, (_, i) => jitteredDelayMs("normal", () => i / 12, noon)));
    expect(samples.size).toBeGreaterThan(3);
    const quiet = new Date("2026-12-29T04:00:00Z");
    expect(jitteredDelayMs("normal", () => 0, quiet)).toBeGreaterThan(SKY_PULSE_CADENCE.normal.minMs);
    expect(shouldSkipQuietTick(quiet, () => 0.1)).toBe(true);
    expect(shouldSkipQuietTick(noon, () => 0.1)).toBe(false);
  });

  it("enforces per-hour and per-day caps", () => {
    const now = Date.now();
    const hourFlood = Array.from({ length: SKY_PULSE_CADENCE.normal.perHour }, (_, i) => now - i * 1000);
    expect(withinRateLimit(hourFlood, "normal", now)).toBe(false);
    expect(withinRateLimit([now - 2 * 60 * 60_000], "normal", now)).toBe(true);
    const dayFlood = Array.from({ length: SKY_PULSE_CADENCE.chill.perDay }, (_, i) => now - i * 60_000);
    expect(withinRateLimit(dayFlood, "chill", now)).toBe(false);
  });
});

describe("SkyPulse runtime defaults and admin RBAC", () => {
  it("stays fail-closed off when unconfigured", async () => {
    const runtime = await getSkyPulseRuntime();
    expect(runtime.enabled).toBe(false);
  });

  it("lets an admin override the master switch", async () => {
    const next = await updateSkyPulseRuntime({ enabled: true, cadence: "lively" }, 1);
    expect(next.enabled).toBe(true);
    expect(next.cadence).toBe("lively");
  });

  it("rejects non-admin SkyPulse operator procedures", async () => {
    const user = appRouter.createCaller(createAuthContext({ role: "user" }));
    await expect(user.operator.skyPulseStatus()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(user.operator.skyPulseUpdate({ enabled: true })).rejects.toBeInstanceOf(TRPCError);
    await expect(user.operator.skyPulseGenerateNow({ surface: "social" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(user.operator.skyPulseBurst({ count: 3 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const anon = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    });
    await expect(anon.operator.skyPulseStatus()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("lets an admin read status and generate a labeled host post", async () => {
    const admin = appRouter.createCaller(createAuthContext({ id: 1, role: "admin", openId: "admin-skypulse" }));
    const status = await admin.operator.skyPulseStatus();
    expect(status.personas.length).toBeGreaterThanOrEqual(10);
    expect(status.runtime.enabled).toBe(false);
    const posted = await generateAndPublishPulse({ surface: "boards-thread", actorUserId: 1, rng: () => 0 });
    expect(posted.success).toBe(true);
    if (posted.success) {
      expect(posted.audit.content.length).toBeGreaterThan(8);
      expect(containsRoboticTropes(posted.audit.content)).toBe(false);
    }
    const reply = await generateAndPublishPulse({ surface: "social-comment", actorUserId: 1, rng: () => 0 });
    expect(reply.success).toBe(true);
    const burst = await admin.operator.skyPulseBurst({ count: 3 });
    expect(burst.posted).toBeGreaterThan(0);
  }, 15_000);
});
