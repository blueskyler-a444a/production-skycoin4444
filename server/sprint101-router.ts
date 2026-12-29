import { z } from "zod";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as store from "./sprint101-store";

export const sprint101Router = router({
  importerStatus: adminProcedure.query(() => store.importerStatus()),
  previewImport: adminProcedure
    .input(z.object({ url: z.string().url().max(500), sku: z.string().max(64).optional() }))
    .mutation(({ input }) => store.previewImport(input.url, input.sku)),
  publishImport: adminProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      url: z.string().url().max(500),
      imageUrls: z.array(z.string().url()).max(12).optional(),
    }))
    .mutation(({ input }) => store.publishImportedListing({ sku: input.sku, sourceUrl: input.url, imageUrls: input.imageUrls })),
  uploadManualImages: adminProcedure
    .input(z.object({
      sku: z.string().min(1).max(64),
      url: z.string().url().max(500).optional(),
      imagesBase64: z.array(z.string().min(20).max(8_000_000)).min(1).max(8),
    }))
    .mutation(({ input }) => store.uploadManualImages({
      sku: input.sku,
      sourceUrl: input.url,
      uploads: input.imagesBase64.map((value) => Buffer.from(value.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, ""), "base64")),
    })),
  refreshImages: adminProcedure
    .input(z.object({ sku: z.string().max(64).optional() }).optional())
    .mutation(({ input }) => store.refreshProductImages(input?.sku)),
  originals: publicProcedure.query(() => store.listOriginalsCatalog()),
  original: publicProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .query(async ({ input }) => {
      const items = await store.listOriginalsCatalog();
      return items.find((item) => item.sku === input.sku) ?? null;
    }),
  checkoutOriginal: protectedProcedure
    .input(z.object({ sku: z.string().min(1).max(64) }))
    .mutation(({ ctx, input }) => store.checkoutOriginal({
      userId: ctx.user.id,
      sku: input.sku,
      origin: ctx.req.headers.origin,
    })),
  confirmOriginal: protectedProcedure
    .input(z.object({ sessionId: z.string().min(8).max(200) }))
    .mutation(({ ctx, input }) => store.confirmOriginalCheckout(ctx.user.id, input.sessionId)),
  myDownloads: protectedProcedure.query(({ ctx }) => store.listMyDownloads(ctx.user.id)),
  generateOriginalDraft: adminProcedure
    .input(z.object({ topic: z.string().trim().min(3).max(180) }))
    .mutation(({ input }) => store.generateOriginalDraft(input.topic)),
  originalDrafts: adminProcedure.query(() => store.listOriginalDrafts()),
  reviewOriginalDraft: adminProcedure
    .input(z.object({ id: z.string().min(1).max(64), status: z.enum(["approved", "rejected"]) }))
    .mutation(({ input }) => store.reviewOriginalDraft(input.id, input.status)),
  setOriginalPublished: adminProcedure
    .input(z.object({ sku: z.string().min(1).max(64), published: z.boolean() }))
    .mutation(({ input }) => store.setOriginalPublished(input.sku, input.published)),
  bundles: publicProcedure.query(() => store.listBundles()),
  checkoutBundle: protectedProcedure
    .input(z.object({ bundleId: z.string().min(1).max(64) }))
    .mutation(({ ctx, input }) => store.checkoutBundle({
      userId: ctx.user.id,
      bundleId: input.bundleId,
      origin: ctx.req.headers.origin,
    })),
});
