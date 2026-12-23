import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import * as store from "./imageboards-store";
import { assertBoardsWritable, getThreadFlags } from "./trust-store";

async function actorFromCtx(ctx: { user: { id: number; role: string; username?: string | null; name?: string | null } | null }) {
  if (!ctx.user) return null;
  const identity = await db.getDb().then(async conn => {
    if (!conn) return null;
    const { pgpIdentities } = await import("../drizzle/schema");
    const { and, eq, isNull } = await import("drizzle-orm");
    const [row] = await conn.select().from(pgpIdentities).where(and(eq(pgpIdentities.userId, ctx.user!.id), isNull(pgpIdentities.revokedAt))).limit(1);
    return row ?? null;
  }).catch(() => null);
  return {
    userId: ctx.user.id,
    role: ctx.user.role,
    username: ctx.user.username || ctx.user.name || null,
    fingerprint: identity?.fingerprint ?? null,
  };
}

export const imageboardsRouter = router({
  list: publicProcedure.query(async () => store.listBoards()),
  catalog: publicProcedure
    .input(z.object({
      slug: z.string().min(1).max(32),
      sort: z.enum(["hot", "new", "top"]).optional(),
      flair: z.string().max(32).optional(),
    }))
    .query(async ({ ctx, input }) => {
      const catalog = await store.getCatalog(input.slug, await actorFromCtx(ctx), input.sort ?? "hot", input.flair);
      if (!catalog) throw new TRPCError({ code: "NOT_FOUND", message: "Board not found." });
      const { decorateBoardPosts } = await import("./growth-store");
      return { ...catalog, threads: await decorateBoardPosts(catalog.threads) };
    }),
  thread: publicProcedure
    .input(z.object({ threadId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const thread = await store.getThread(input.threadId, await actorFromCtx(ctx));
      if (!thread) throw new TRPCError({ code: "NOT_FOUND", message: "Thread not found." });
      const { decorateBoardPosts } = await import("./growth-store");
      return { ...thread, posts: await decorateBoardPosts(thread.posts) };
    }),
  createThread: publicProcedure
    .input(z.object({
      slug: z.string().min(1).max(32),
      subject: z.string().max(160).default(""),
      content: z.string().max(4000).default(""),
      mediaUrl: z.string().max(600_000).nullable().optional(),
      flair: z.string().max(32).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        await assertBoardsWritable();
      } catch (error) {
        throw new TRPCError({ code: "FORBIDDEN", message: error instanceof Error ? error.message : "Boards are read-only." });
      }
      return store.createThread({ ...input, actor: await actorFromCtx(ctx) });
    }),
  reply: publicProcedure
    .input(z.object({
      threadId: z.number().int().positive(),
      content: z.string().max(4000).default(""),
      mediaUrl: z.string().max(600_000).nullable().optional(),
      sage: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        await assertBoardsWritable();
      } catch (error) {
        throw new TRPCError({ code: "FORBIDDEN", message: error instanceof Error ? error.message : "Boards are read-only." });
      }
      const flags = await getThreadFlags(input.threadId);
      if (flags.locked) throw new TRPCError({ code: "FORBIDDEN", message: "This thread is locked." });
      return store.replyToThread({ ...input, actor: await actorFromCtx(ctx) });
    }),
  react: publicProcedure
    .input(z.object({
      postId: z.number().int().positive(),
      reaction: z.enum(["++", "fire", "based", "charity"]),
    }))
    .mutation(async ({ ctx, input }) => store.reactToPost({ ...input, actor: await actorFromCtx(ctx) })),
  report: publicProcedure
    .input(z.object({
      postId: z.number().int().positive(),
      reason: z.string().min(1).max(64),
      details: z.string().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => store.reportPost({ ...input, actor: await actorFromCtx(ctx) })),
  hide: protectedProcedure
    .input(z.object({ postId: z.number().int().positive(), hidden: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const actor = await actorFromCtx(ctx);
      if (!actor) throw new TRPCError({ code: "UNAUTHORIZED" });
      return store.setPostHidden(input.postId, input.hidden, actor);
    }),
  reports: adminProcedure.query(async ({ ctx }) => store.listReports({
    userId: ctx.user.id,
    role: ctx.user.role,
  })),
  littyRotation: publicProcedure
    .input(z.object({ visitorKey: z.string().max(64).optional() }).optional())
    .query(async ({ input }) => store.getLittyRotation(input?.visitorKey)),
  toggleLittyRotation: publicProcedure
    .input(z.object({ visitorKey: z.string().min(8).max(64) }))
    .mutation(async ({ input }) => store.toggleLittyRotation(input.visitorKey)),
  heartbeatLittyRotation: publicProcedure
    .input(z.object({ visitorKey: z.string().min(8).max(64) }))
    .mutation(async ({ input }) => store.heartbeatLittyRotation(input.visitorKey)),
});
