import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TIP_GIFT_BADGES, TIP_QUICK_AMOUNTS, TIP_SURFACES } from "@shared/universal-tips";
import * as tips from "./universal-tips-store";
import * as inbox from "./private-inbox-store";
import * as dating from "./dating-hub-store";

export const universalTipsRouter = router({
  catalog: publicProcedure.query(() => ({
    amounts: TIP_QUICK_AMOUNTS,
    gifts: TIP_GIFT_BADGES,
    surfaces: TIP_SURFACES,
  })),
  margin: publicProcedure.query(async () => tips.getTipMarginSummary()),
  recent: publicProcedure.query(async () => tips.listRecentTips(20)),
  liveBanner: publicProcedure
    .input(z.object({ streamId: z.string().min(1).max(64), sinceId: z.number().int().min(0).default(0) }))
    .query(async ({ input }) => tips.listLiveTips(input.streamId, input.sinceId)),
  ensureCredits: protectedProcedure.mutation(async ({ ctx }) => tips.ensureSocialSandboxCredits(ctx.user.id)),
  send: protectedProcedure
    .input(z.object({
      recipientId: z.number().int().positive(),
      amount: z.number().int().min(1).max(100_000),
      surface: z.enum(TIP_SURFACES),
      targetId: z.string().max(64).optional(),
      giftBadge: z.enum(TIP_GIFT_BADGES).optional(),
      note: z.string().max(240).optional(),
    }))
    .mutation(async ({ ctx, input }) => tips.sendUniversalTip({ senderId: ctx.user.id, ...input })),
  adminMargin: adminProcedure.query(async () => ({
    tips: await tips.getTipMarginSummary(),
    raffles: await dating.getDateRaffleMarginSummary(),
  })),
});

export const privateInboxRouter = router({
  conversations: protectedProcedure.query(async ({ ctx }) => inbox.listInbox(ctx.user.id)),
  unreadCount: protectedProcedure.query(async ({ ctx }) => inbox.unreadInboxCount(ctx.user.id)),
  messages: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => inbox.listMessages(ctx.user.id, input.threadId)),
  start: protectedProcedure
    .input(z.object({ recipientId: z.number().int().positive(), context: z.enum(["dm", "dating", "lounge"]).optional() }))
    .mutation(async ({ ctx, input }) => inbox.ensureThread(ctx.user.id, input.recipientId, { requestIfStranger: true, context: input.context })),
  send: protectedProcedure
    .input(z.object({
      threadId: z.number().int().positive().optional(),
      recipientId: z.number().int().positive().optional(),
      content: z.string().max(4000).default(""),
      ciphertext: z.string().max(20_000).optional(),
      encrypted: z.boolean().optional(),
      burnAfterReading: z.boolean().optional(),
      replyToId: z.number().int().positive().optional(),
      kind: z.enum(["text", "voice", "image", "missed_call", "game_invite"]).optional(),
      attachmentUrl: z.string().max(6_000_000).optional(),
      attachmentMime: z.string().max(80).optional(),
      attachmentName: z.string().max(120).optional(),
    }))
    .mutation(async ({ ctx, input }) => inbox.sendInboxMessage({ senderId: ctx.user.id, ...input })),
  markRead: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => inbox.markInboxRead(ctx.user.id, input.threadId)),
  peerKey: protectedProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => inbox.getPgpPublicKey(input.userId)),
  startCall: protectedProcedure
    .input(z.object({ calleeId: z.number().int().positive(), media: z.enum(["audio", "video"]) }))
    .mutation(async ({ ctx, input }) => inbox.startCall({ callerId: ctx.user.id, calleeId: input.calleeId, media: input.media })),
  incomingCalls: protectedProcedure.query(async ({ ctx }) => inbox.listIncomingCalls(ctx.user.id)),
  updateCall: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64), status: z.enum(["answered", "declined", "ended", "offline", "missed"]) }))
    .mutation(async ({ ctx, input }) => inbox.updateCallStatus(ctx.user.id, input.callId, input.status)),
  signal: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64), kind: z.enum(["offer", "answer", "ice"]), payload: z.string().min(1).max(20_000) }))
    .mutation(async ({ ctx, input }) => inbox.postCallSignal({ userId: ctx.user.id, ...input })),
  signals: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64), afterId: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => inbox.listCallSignals(ctx.user.id, input.callId, input.afterId)),
});

export const datingHubRouter = router({
  discover: publicProcedure.query(async ({ ctx }) => {
    if (ctx.user?.id) {
      try {
        const starter = await import("./starter-quest-store");
        await starter.noteStarterDating(ctx.user.id);
      } catch {
        // Dating discovery stays available if starter quests are not migrated yet.
      }
    }
    return dating.listDatingProfiles(ctx.user?.id ?? null);
  }),
  me: protectedProcedure.query(async ({ ctx }) => dating.getDatingProfile(ctx.user.id)),
  saveProfile: protectedProcedure
    .input(z.object({
      handle: z.string().min(1).max(50),
      bio: z.string().max(500),
      interests: z.string().max(240),
      vibeTags: z.string().max(240),
      city: z.string().max(80),
      remoteOk: z.boolean(),
      lookingFor: z.string().max(80),
      optedIn: z.boolean(),
      ageConfirmed: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => dating.upsertDatingProfile(ctx.user.id, input)),
  like: protectedProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => dating.likeDatingProfile(ctx.user.id, input.userId)),
  matches: protectedProcedure.query(async ({ ctx }) => dating.listDatingMatches(ctx.user.id)),
  superGift: protectedProcedure
    .input(z.object({
      userId: z.number().int().positive(),
      giftBadge: z.enum(TIP_GIFT_BADGES),
      note: z.string().max(240).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await dating.sendSuperGift({ fromUserId: ctx.user.id, toUserId: input.userId, giftBadge: input.giftBadge, note: input.note });
      if (result && typeof result === "object" && "success" in result && result.success) {
        try {
          const starter = await import("./starter-quest-store");
          await starter.noteStarterDating(ctx.user.id);
        } catch {
          // Super-Gift stays available if starter quests are not migrated yet.
        }
      }
      return result;
    }),
  pinnedGifts: protectedProcedure.query(async ({ ctx }) => dating.listPinnedGifts(ctx.user.id)),
  raffles: publicProcedure.query(async () => dating.listDateRaffles()),
  createRaffle: protectedProcedure
    .input(z.object({
      title: z.string().min(3).max(120),
      experience: z.string().min(3).max(240),
      ticketPrice: z.number().int().min(1).max(100_000).optional(),
    }))
    .mutation(async ({ ctx, input }) => dating.createDateRaffle({ hostUserId: ctx.user.id, ...input })),
  enterRaffle: protectedProcedure
    .input(z.object({ raffleId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const result = await dating.enterDateRaffle(ctx.user.id, input.raffleId);
      if (result && typeof result === "object" && "success" in result && result.success) {
        try {
          const starter = await import("./starter-quest-store");
          await starter.noteStarterDating(ctx.user.id);
        } catch {
          // Raffles stay available if starter quests are not migrated yet.
        }
      }
      return result;
    }),
  drawRaffle: protectedProcedure
    .input(z.object({ raffleId: z.number().int().positive(), clientSeed: z.string().min(1).max(80) }))
    .mutation(async ({ ctx, input }) => dating.drawDateRaffle(ctx.user.id, input.raffleId, input.clientSeed)),
});
