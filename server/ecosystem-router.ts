import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  commissionReport,
  confirmTotp,
  disableTotp,
  getTotpRecord,
  isTotpEnabled,
  listLiveActivity,
  listPublishedAnnouncements,
  saveScorecardNote,
  startTotp,
  upsertAnnouncement,
} from "./ecosystem-store";
import { buildScorecard } from "./scorecard";

export const ecosystemRouter = router({
  liveActivity: publicProcedure.query(() => listLiveActivity()),
  announcements: publicProcedure.query(() => listPublishedAnnouncements()),
  saveAnnouncement: adminProcedure
    .input(z.object({
      id: z.number().int().positive().optional(),
      title: z.string().min(1).max(160),
      body: z.string().min(1).max(2000),
      published: z.boolean().default(true),
    }))
    .mutation(({ input }) => upsertAnnouncement(input)),
  commissionReport: adminProcedure.query(() => commissionReport()),
  scorecard: publicProcedure.query(() => buildScorecard()),
  saveScorecardNotes: adminProcedure
    .input(z.object({
      category: z.enum(["designUx", "functionality", "security", "mobile", "database", "commercial", "investor"]),
      notes: z.string().max(2000),
    }))
    .mutation(({ input }) => saveScorecardNote(input.category, input.notes)),
  totpStatus: protectedProcedure.query(async ({ ctx }) => {
    const eligible = ctx.user.loginMethod === "email" || Boolean((ctx.user as { email?: string | null }).email);
    const record = await getTotpRecord(ctx.user.id);
    return {
      eligible: ctx.user.role !== "admin" && eligible,
      enabled: Boolean(record?.enabled),
    };
  }),
  totpStart: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user.role === "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Admin accounts stay PGP-only." });
    }
    return startTotp(ctx.user.id, ctx.user.email || ctx.user.username || String(ctx.user.id));
  }),
  totpConfirm: protectedProcedure
    .input(z.object({ code: z.string().min(6).max(8) }))
    .mutation(async ({ ctx, input }) => {
      const ok = await confirmTotp(ctx.user.id, input.code);
      if (!ok) throw new TRPCError({ code: "BAD_REQUEST", message: "That authenticator code is not valid." });
      return { enabled: true };
    }),
  totpDisable: protectedProcedure
    .input(z.object({ code: z.string().min(6).max(8) }))
    .mutation(async ({ ctx, input }) => {
      const ok = await disableTotp(ctx.user.id, input.code);
      if (!ok) throw new TRPCError({ code: "BAD_REQUEST", message: "That authenticator code is not valid." });
      return { enabled: false };
    }),
  totpEnabled: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async () => ({ enabled: false })),
});

void isTotpEnabled;
