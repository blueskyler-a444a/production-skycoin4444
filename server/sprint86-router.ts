import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { SEASON_TROPHY_TABS } from "@shared/sprint86";
import * as store from "./sprint86-store";

const seasonTabSchema = z.enum(["tippers", "gamers", "learners", "heroes"]);

export const sprint86Router = router({
  vault: publicProcedure.query(({ ctx }) => store.getStreakVault(ctx.user?.id ?? null)),
  claimVault: protectedProcedure.mutation(({ ctx }) => store.claimStreakVault(ctx.user.id)),
  buyFreeze: protectedProcedure.mutation(({ ctx }) => store.buyVaultStreakFreeze(ctx.user.id)),
  seasonTabs: publicProcedure.query(() => SEASON_TROPHY_TABS),
  season: publicProcedure
    .input(z.object({ tab: seasonTabSchema.default("tippers") }).optional())
    .query(({ input }) => store.getSeasonLeaderboard(input?.tab ?? "tippers")),
  seasonOverview: publicProcedure.query(() => store.getSeasonOverview()),
  profileTrophies: publicProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(({ input }) => store.getProfileTrophies(input.userId)),
  digest: publicProcedure.query(({ ctx }) => store.getReturnDigest(ctx.user?.id ?? null)),
  markDigestSeen: protectedProcedure.mutation(({ ctx }) => store.markDigestSeen(ctx.user.id)),
  touchPresence: protectedProcedure.mutation(({ ctx }) => store.markPresence(ctx.user.id)),
});
