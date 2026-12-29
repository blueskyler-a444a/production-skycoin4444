import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as store from "./missing-areas-store";

export const missingAreasRouter = router({
  events: publicProcedure.query(async ({ ctx }) => store.listEvents(ctx.user?.id ?? null)),
  rsvp: protectedProcedure
    .input(z.object({ eventId: z.string().min(1).max(64) }))
    .mutation(async ({ ctx, input }) => store.rsvpEvent(ctx.user.id, input.eventId)),
  changelog: publicProcedure.query(() => store.publicChangelog()),
  help: publicProcedure.query(() => store.publicHelp()),
  support: publicProcedure
    .input(z.object({
      email: z.string().email().max(320),
      topic: z.string().min(1).max(64),
      message: z.string().min(12).max(4000),
    }))
    .mutation(async ({ ctx, input }) => store.submitSupportTicket({ userId: ctx.user?.id ?? null, ...input })),
  wallet: protectedProcedure.query(async ({ ctx }) => store.walletOverview(ctx.user.id)),
  charityTransparency: publicProcedure.query(async () => store.charityTransparency()),
  pinPost: protectedProcedure
    .input(z.object({ postId: z.number().int().positive(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => store.pinPost(ctx.user.id, input.postId, input.pinned)),
  pinnedPosts: publicProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .query(async ({ input }) => store.listPinnedPosts(input.userId)),
  myLinks: protectedProcedure.query(async ({ ctx }) => store.getMyLinkPage(ctx.user.id)),
  saveLinks: protectedProcedure
    .input(z.object({
      handle: z.string().min(3).max(50),
      headline: z.string().min(1).max(160),
      theme: z.string().min(1).max(32),
      links: z.array(z.object({ label: z.string().min(1).max(40), href: z.string().min(1).max(200) })).max(8),
    }))
    .mutation(async ({ ctx, input }) => store.saveLinkPage(ctx.user.id, input)),
  publicLinks: publicProcedure
    .input(z.object({ handle: z.string().min(3).max(50) }))
    .query(async ({ input }) => store.getLinkPageByHandle(input.handle)),
});
