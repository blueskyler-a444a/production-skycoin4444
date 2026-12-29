import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { PLINKO_RISKS } from "@shared/sprint81-fair";
import { SPRINT95_REACTIONS } from "@shared/sprint95";
import * as messaging from "./sprint81-messaging-store";
import * as arcade from "./sprint81-arcade-store";
import * as school from "./sprint81-school-store";
import * as viral from "./sprint81-viral-store";

export const messaging2Router = router({
  lookupHandle: protectedProcedure
    .input(z.object({ handle: z.string().min(1).max(50) }))
    .query(async ({ input }) => messaging.lookupUserByHandle(input.handle)),
  createGroup: protectedProcedure
    .input(z.object({ name: z.string().min(2).max(80), vanishSeconds: z.number().int().min(0).max(300).optional() }))
    .mutation(async ({ ctx, input }) => messaging.createGroupRoom({ userId: ctx.user.id, ...input })),
  joinGroup: protectedProcedure
    .input(z.object({ inviteCode: z.string().min(4).max(32).optional(), roomId: z.number().int().positive().optional() }))
    .mutation(async ({ ctx, input }) => messaging.joinGroupRoom({ userId: ctx.user.id, ...input })),
  inviteHandle: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), handle: z.string().min(1).max(50) }))
    .mutation(async ({ ctx, input }) => messaging.inviteHandleToGroup({ userId: ctx.user.id, ...input })),
  groups: protectedProcedure.query(async ({ ctx }) => messaging.listGroupRooms(ctx.user.id)),
  members: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const rooms = await messaging.listGroupRooms(ctx.user.id);
      if (!rooms.some((room) => room.id === input.roomId)) return [];
      return messaging.listGroupMembers(input.roomId);
    }),
  groupMessages: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => messaging.listGroupMessages(ctx.user.id, input.roomId)),
  sendGroup: protectedProcedure
    .input(z.object({
      roomId: z.number().int().positive(),
      content: z.string().max(4000).optional(),
      kind: z.enum(["text", "voice", "game_invite", "image"]).optional(),
      voicePayload: z.string().max(400_000).optional(),
      durationMs: z.number().int().min(0).max(60_000).optional(),
      replyToId: z.number().int().positive().optional(),
      attachmentUrl: z.string().max(6_000_000).optional(),
      attachmentMime: z.string().max(80).optional(),
      attachmentName: z.string().max(120).optional(),
    }))
    .mutation(async ({ ctx, input }) => messaging.sendGroupMessage({ userId: ctx.user.id, ...input })),
  markGroupRead: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => messaging.markGroupRead(ctx.user.id, input.roomId)),
  setVanish: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), vanishSeconds: z.number().int().min(0).max(300) }))
    .mutation(async ({ ctx, input }) => messaging.setGroupVanish(ctx.user.id, input.roomId, input.vanishSeconds)),
  react: protectedProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), messageId: z.number().int().positive(), emoji: z.enum(SPRINT95_REACTIONS) }))
    .mutation(async ({ ctx, input }) => messaging.reactToMessage({ userId: ctx.user.id, ...input })),
  reactions: publicProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), messageId: z.number().int().positive() }))
    .query(async ({ input }) => messaging.listReactions(input.scope, input.messageId)),
  typing: protectedProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), scopeId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => messaging.setTyping({ userId: ctx.user.id, ...input })),
  typingList: protectedProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), scopeId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => messaging.listTyping(input.scope, input.scopeId, ctx.user.id)),
  sendVoiceNote: protectedProcedure
    .input(z.object({
      threadId: z.number().int().positive(),
      voicePayload: z.string().min(8).max(400_000),
      durationMs: z.number().int().min(200).max(60_000),
      burnAfterReading: z.boolean().optional(),
      attachmentUrl: z.string().max(6_000_000).optional(),
    }))
    .mutation(async ({ ctx, input }) => messaging.sendDirectVoiceNote({ senderId: ctx.user.id, ...input })),
  startPartyCall: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), media: z.enum(["audio", "video"]) }))
    .mutation(async ({ ctx, input }) => messaging.startPartyCall({ userId: ctx.user.id, ...input })),
  endPartyCall: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => messaging.endPartyCall(ctx.user.id, input.callId)),
  partySignal: protectedProcedure
    .input(z.object({
      callId: z.string().min(1).max(64),
      targetId: z.number().int().positive(),
      kind: z.enum(["offer", "answer", "ice", "screen"]),
      payload: z.string().min(1).max(20_000),
    }))
    .mutation(async ({ ctx, input }) => messaging.postPartySignal({ userId: ctx.user.id, ...input })),
  partySignals: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64), afterId: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => messaging.listPartySignals(ctx.user.id, input.callId, input.afterId)),
});

export const charityArcadeRouter = router({
  state: protectedProcedure.query(async ({ ctx }) => arcade.getArcadeFairState(ctx.user.id)),
  startCrash: protectedProcedure
    .input(z.object({
      wager: z.number().int().min(1).max(500),
      autoCashout: z.number().min(1.01).max(100).optional(),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ ctx, input }) => arcade.startCrashRound({ userId: ctx.user.id, ...input })),
  cashOutCrash: protectedProcedure
    .input(z.object({ roundId: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => arcade.cashOutCrash(ctx.user.id, input.roundId)),
  crashState: protectedProcedure
    .input(z.object({ roundId: z.string().min(1).max(64) }))
    .query(async ({ ctx, input }) => arcade.crashRoundState(ctx.user.id, input.roundId)),
  plinko: protectedProcedure
    .input(z.object({
      wager: z.number().int().min(1).max(500),
      risk: z.enum(PLINKO_RISKS),
      rows: z.union([z.literal(8), z.literal(12), z.literal(16)]).optional(),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ ctx, input }) => arcade.playPlinko({ userId: ctx.user.id, ...input })),
  createCoinflip: protectedProcedure
    .input(z.object({
      stake: z.number().int().min(1).max(500),
      opponentId: z.number().int().positive().optional(),
      threadId: z.number().int().positive().optional(),
      roomId: z.number().int().positive().optional(),
      clientSeed: z.string().max(64).optional(),
    }))
    .mutation(async ({ ctx, input }) => arcade.createCoinflipChallenge({ userId: ctx.user.id, ...input })),
  openCoinflips: publicProcedure.query(async () => arcade.listOpenCoinflips()),
  acceptCoinflip: protectedProcedure
    .input(z.object({ challengeId: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => arcade.acceptCoinflipChallenge(ctx.user.id, input.challengeId)),
  startTrivia: protectedProcedure.mutation(async ({ ctx }) => arcade.startTriviaBlitz(ctx.user.id)),
  submitTrivia: protectedProcedure
    .input(z.object({ runId: z.string().min(1).max(64), answers: z.array(z.number().int().min(0).max(8)).min(1).max(8) }))
    .mutation(async ({ ctx, input }) => arcade.submitTriviaBlitz({ userId: ctx.user.id, ...input })),
  triviaBoard: publicProcedure.query(async () => arcade.triviaLeaderboard()),
  history: protectedProcedure.query(async ({ ctx }) => arcade.arcadeHistory(ctx.user.id)),
});

export const skySchoolLteRouter = router({
  catalog: publicProcedure.query(async ({ ctx }) => school.getLteCatalog(ctx.user?.id ?? null)),
  track: publicProcedure
    .input(z.object({ trackId: z.string().min(1).max(32) }))
    .query(async ({ ctx, input }) => school.getLteTrackView(input.trackId, ctx.user?.id ?? null)),
  lesson: publicProcedure
    .input(z.object({ lessonId: z.string().min(1).max(64) }))
    .query(async ({ ctx, input }) => school.getLteLessonView(input.lessonId, ctx.user?.id ?? null)),
  submitLesson: protectedProcedure
    .input(z.object({ lessonId: z.string().min(1).max(64), answers: z.array(z.number().int().min(0).max(8)).min(1).max(8) }))
    .mutation(async ({ ctx, input }) => school.submitLteLesson({ userId: ctx.user.id, ...input })),
  tutor: protectedProcedure
    .input(z.object({ lessonId: z.string().min(1).max(64), message: z.string().min(1).max(1000) }))
    .mutation(async ({ input }) => school.tutorLteLesson(input.lessonId, input.message)),
  certificates: protectedProcedure.query(async ({ ctx }) => school.listMyCertificates(ctx.user.id)),
  verifyCertificate: publicProcedure
    .input(z.object({ hash: z.string().min(8).max(80) }))
    .query(async ({ input }) => school.getLteCertificate(input.hash)),
});

export const viralShareRouter = router({
  create: protectedProcedure
    .input(z.object({
      kind: z.enum(["crash-win", "certificate", "charity"]),
      origin: z.string().min(8).max(200),
      multiplier: z.number().optional(),
      charity: z.number().int().optional(),
      trackTitle: z.string().max(80).optional(),
      charityTotal: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => viral.buildViralShare({ userId: ctx.user.id, ...input })),
  recent: protectedProcedure.query(async ({ ctx }) => viral.recentShares(ctx.user.id)),
});
