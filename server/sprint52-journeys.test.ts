import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
  };
}

describe("Sprint 52 core journeys", () => {
  it("lets anonymous visitors read the public feed and trending topics", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.feed.list()).resolves.toBeDefined();
    await expect(caller.feed.trending()).resolves.toBeDefined();
  });

  it("rejects anonymous post creation and private messaging", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.feed.create({ content: "hello from anonymous" })).rejects.toBeInstanceOf(TRPCError);
    await expect(caller.dm.conversations()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("keeps anonymous profile reads closed", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.auth.me()).resolves.toBeNull();
  });
});
