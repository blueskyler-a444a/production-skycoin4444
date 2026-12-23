import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from './_core/trpc';

export const authRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => ({
    user: ctx.user,
  })),
  logout: protectedProcedure.mutation(async ({ ctx }) => ({
    success: true,
  })),
  login: publicProcedure.input(z.object({ email: z.string().email(), password: z.string().min(8) })).mutation(async ({ input }) => {
    // Placeholder: real local password auth is not enabled. Enforce basic validation and document rate-limit requirement.
    // TODO: integrate with rate limiter (e.g. per-email lockout after N failures) before enabling.
    return { success: false, error: "Local password login is disabled. Skycoin4444 uses PGP key signed-challenge authentication only." };
  }),
});
