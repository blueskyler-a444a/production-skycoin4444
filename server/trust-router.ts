import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { checkDomainAuthenticity, getCanaryPayload } from "./canary";
import {
  getAntiPhishingPhrase,
  getRuntimeSettings,
  listDeadDrops,
  listModlog,
  lookupRecipient,
  readDeadDrop,
  setAntiPhishingPhrase,
  storeDeadDrop,
} from "./trust-store";

export const trustRouter = router({
  runtime: publicProcedure.query(async () => getRuntimeSettings()),
  canary: publicProcedure.query(async () => getCanaryPayload()),
  checkDomain: publicProcedure
    .input(z.object({ domain: z.string().min(1).max(255) }))
    .query(({ input }) => checkDomainAuthenticity(input.domain)),
  modlog: publicProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(50) }).optional())
    .query(async ({ input }) => listModlog(input?.limit ?? 50)),
  phrase: protectedProcedure.query(async ({ ctx }) => ({
    phrase: await getAntiPhishingPhrase(ctx.user.id),
  })),
  setPhrase: protectedProcedure
    .input(z.object({ phrase: z.string().min(3).max(80) }))
    .mutation(async ({ ctx, input }) => setAntiPhishingPhrase(ctx.user.id, input.phrase)),
  lookupRecipient: protectedProcedure
    .input(z.object({ query: z.string().min(1).max(80) }))
    .query(async ({ input }) => {
      const recipient = await lookupRecipient(input.query);
      if (!recipient) throw new TRPCError({ code: "NOT_FOUND", message: "No registered PGP user matched that handle or fingerprint." });
      return recipient;
    }),
  sendDrop: protectedProcedure
    .input(z.object({
      recipient: z.string().min(1).max(80),
      ciphertext: z.string().min(80).max(200_000),
      ttlSeconds: z.number().int().min(60).max(604800).nullable().optional(),
      burnAfterReading: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const recipient = await lookupRecipient(input.recipient);
      if (!recipient) throw new TRPCError({ code: "NOT_FOUND", message: "Recipient is not a registered PGP user." });
      if (recipient.userId === ctx.user.id) throw new TRPCError({ code: "BAD_REQUEST", message: "Send a dead-drop to another registered key." });
      const stored = await storeDeadDrop({
        senderUserId: ctx.user.id,
        recipientUserId: recipient.userId,
        recipientFingerprint: recipient.fingerprint,
        ciphertext: input.ciphertext,
        ttlSeconds: input.ttlSeconds ?? null,
        burnAfterReading: input.burnAfterReading,
      });
      try {
        const growth = await import("./growth-store");
        await growth.safeGrowthHook(() => growth.notifyDeadDrop(recipient.userId));
      } catch {
        // Dead-drop delivery stays available if the notification inbox is unavailable.
      }
      return stored;
    }),
  inbox: protectedProcedure.query(async ({ ctx }) => listDeadDrops(ctx.user.id)),
  readDrop: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const drop = await readDeadDrop(ctx.user.id, input.id);
      if (!drop) throw new TRPCError({ code: "NOT_FOUND", message: "Dead-drop unavailable, expired, or already burned." });
      return drop;
    }),
});
