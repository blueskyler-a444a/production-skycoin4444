import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  HANGOUT_CATEGORIES,
  HANGOUT_REACTIONS,
  HANGOUT_TIP_AMOUNTS,
  REEL_TIP_EXPLOSIONS,
} from "@shared/hangouts";
import * as sprint79 from "./sprint79-store";

const requestId = z.string().min(8).max(80);

export const hangoutsRouter = router({
  catalog: publicProcedure.query(() => ({
    categories: HANGOUT_CATEGORIES,
    reactions: HANGOUT_REACTIONS,
    tipAmounts: HANGOUT_TIP_AMOUNTS,
  })),
  list: publicProcedure
    .input(z.object({ category: z.string().max(40).optional() }).optional())
    .query(async ({ input }) => sprint79.listHangoutRooms(input?.category)),
  get: publicProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => sprint79.getHangoutRoom(input.roomId, ctx.user?.id ?? null)),
  create: protectedProcedure
    .input(z.object({
      title: z.string().min(3).max(120),
      topic: z.string().max(240).default("Drop in and hang out."),
      category: z.enum(HANGOUT_CATEGORIES),
    }))
    .mutation(async ({ ctx, input }) => sprint79.createHangoutRoom({
      hostUserId: ctx.user.id,
      hostName: ctx.user.name || ctx.user.username || `user-${ctx.user.id}`,
      ...input,
    })),
  join: protectedProcedure
    .input(z.object({
      roomId: z.number().int().positive(),
      ageConfirmed: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => sprint79.joinHangoutRoom({
      roomId: input.roomId,
      userId: ctx.user.id,
      displayName: ctx.user.name || ctx.user.username || `user-${ctx.user.id}`,
      ageConfirmed: input.ageConfirmed,
    })),
  leave: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => sprint79.leaveHangoutRoom(input.roomId, ctx.user.id)),
  raiseHand: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => sprint79.raiseHangoutHand(input.roomId, ctx.user.id)),
  react: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), emoji: z.enum(HANGOUT_REACTIONS) }))
    .mutation(async ({ ctx, input }) => sprint79.sendHangoutReaction(input.roomId, ctx.user.id, input.emoji)),
  chat: publicProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const room = await sprint79.getHangoutRoom(input.roomId, ctx.user?.id ?? null);
      return room.success ? room.chat : [];
    }),
  sendChat: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), body: z.string().min(1).max(240) }))
    .mutation(async ({ ctx, input }) => sprint79.sendHangoutChat(input.roomId, ctx.user.id, input.body)),
  tip: protectedProcedure
    .input(z.object({
      roomId: z.number().int().positive(),
      amount: z.number().int().min(1).max(100_000),
      clientRequestId: requestId,
    }))
    .mutation(async ({ ctx, input }) => sprint79.tipHangoutRoom({ senderId: ctx.user.id, ...input })),
  postSignal: protectedProcedure
    .input(z.object({
      roomId: z.number().int().positive(),
      targetId: z.number().int().positive().optional(),
      kind: z.enum(["offer", "answer", "ice", "presence"]),
      payload: z.string().min(1).max(20_000),
    }))
    .mutation(async ({ ctx, input }) => sprint79.postHangoutSignal({ senderId: ctx.user.id, ...input })),
  signals: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), afterId: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => sprint79.listHangoutSignals(input.roomId, ctx.user.id, input.afterId)),
  joinVipClub: protectedProcedure
    .input(z.object({ creatorId: z.number().int().positive(), clientRequestId: requestId }))
    .mutation(async ({ ctx, input }) => sprint79.joinVipClub({ creatorId: input.creatorId, userId: ctx.user.id, clientRequestId: input.clientRequestId })),
});

export const skyReelsRouter = router({
  feed: publicProcedure.query(async () => sprint79.listSkyReels()),
  comments: publicProcedure
    .input(z.object({ reelId: z.string().min(1).max(64) }))
    .query(async ({ input }) => sprint79.listReelComments(input.reelId)),
  addComment: protectedProcedure
    .input(z.object({ reelId: z.string().min(1).max(64), body: z.string().min(1).max(240) }))
    .mutation(async ({ ctx, input }) => sprint79.addReelComment({
      reelId: input.reelId,
      userId: ctx.user.id,
      displayName: ctx.user.name || ctx.user.username || `user-${ctx.user.id}`,
      body: input.body,
    })),
  tipExplosion: protectedProcedure
    .input(z.object({
      reelId: z.string().min(1).max(64),
      amount: z.union([z.literal(5), z.literal(25), z.literal(100)]),
      clientRequestId: requestId,
    }))
    .mutation(async ({ ctx, input }) => sprint79.tipReelExplosion({ senderId: ctx.user.id, ...input })),
  tipAmounts: publicProcedure.query(() => REEL_TIP_EXPLOSIONS),
});

export const jukeboxRouter = router({
  state: publicProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .query(async ({ input }) => sprint79.getJukeboxState(input.roomId)),
  upvote: protectedProcedure
    .input(z.object({ itemId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => sprint79.upvoteJukeboxItem(input.itemId, ctx.user.id)),
  tipQueue: protectedProcedure
    .input(z.object({
      roomId: z.number().int().positive(),
      title: z.string().min(1).max(120),
      mediaUrl: z.string().min(1).max(512),
      amount: z.number().int().min(1).max(100_000).optional(),
      clientRequestId: requestId,
    }))
    .mutation(async ({ ctx, input }) => sprint79.tipJukeboxQueue({ senderId: ctx.user.id, ...input })),
  bump: protectedProcedure
    .input(z.object({
      itemId: z.number().int().positive(),
      amount: z.number().int().min(1).max(100_000).optional(),
      clientRequestId: requestId,
    }))
    .mutation(async ({ ctx, input }) => sprint79.bumpJukeboxItem({ senderId: ctx.user.id, ...input })),
  boost: protectedProcedure
    .input(z.object({
      itemId: z.number().int().positive(),
      amount: z.number().int().min(1).max(100_000),
      clientRequestId: requestId,
    }))
    .mutation(async ({ ctx, input }) => sprint79.boostJukeboxItem({ senderId: ctx.user.id, ...input })),
});

export const creatorsVipRouter = router({
  list: publicProcedure.query(async () => sprint79.listVipClubs()),
  vipClub: publicProcedure
    .input(z.object({ creatorId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => sprint79.getVipClub(input.creatorId, ctx.user?.id ?? null)),
  configureVipClub: protectedProcedure
    .input(z.object({
      name: z.string().min(3).max(80),
      perks: z.array(z.string().min(1).max(80)).max(8),
      monthlyPassSky444t: z.number().int().min(1).max(100_000),
    }))
    .mutation(async ({ ctx, input }) => sprint79.configureVipClub({ creatorId: ctx.user.id, ...input })),
  joinVipClub: protectedProcedure
    .input(z.object({ creatorId: z.number().int().positive(), clientRequestId: requestId }))
    .mutation(async ({ ctx, input }) => sprint79.joinVipClub({ creatorId: input.creatorId, userId: ctx.user.id, clientRequestId: input.clientRequestId })),
  vipFeed: protectedProcedure
    .input(z.object({ creatorId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => sprint79.listVipFeed(input.creatorId, ctx.user.id)),
  postVipUpdate: protectedProcedure
    .input(z.object({ body: z.string().min(1).max(500) }))
    .mutation(async ({ ctx, input }) => sprint79.postVipUpdate(ctx.user.id, input.body)),
});
