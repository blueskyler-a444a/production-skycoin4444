import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as academy from "./sky-school-academy-store";

export const skySchoolAcademyRouter = router({
  catalog: publicProcedure.query(async ({ ctx }) => academy.getAcademyCatalog(ctx.user?.id ?? null)),
  track: publicProcedure
    .input(z.object({ trackId: z.string().trim().min(1).max(64) }))
    .query(async ({ ctx, input }) => academy.getAcademyTrack(input.trackId, ctx.user?.id ?? null)),
  lesson: publicProcedure
    .input(z.object({ lessonId: z.string().trim().min(1).max(80) }))
    .query(async ({ ctx, input }) => academy.getAcademyLesson(input.lessonId, ctx.user?.id ?? null)),
  quiz: publicProcedure
    .input(z.object({ quizId: z.string().trim().min(1).max(80) }))
    .query(async ({ input }) => academy.getAcademyQuiz(input.quizId)),
  progress: protectedProcedure.query(async ({ ctx }) => academy.getAcademyProgress(ctx.user.id)),
  completeLesson: protectedProcedure
    .input(z.object({ lessonId: z.string().min(1).max(80) }))
    .mutation(async ({ ctx, input }) => academy.completeAcademyLesson(ctx.user.id, input.lessonId)),
  submitQuiz: protectedProcedure
    .input(z.object({
      quizId: z.string().trim().min(1).max(80),
      clientRequestId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/).optional(),
      answers: z.array(z.number().int().min(0).max(8)).min(1).max(12),
    }))
    .mutation(async ({ ctx, input }) => academy.submitAcademyQuiz(ctx.user.id, input.quizId, input.answers, input.clientRequestId)),
  tutor: protectedProcedure
    .input(z.object({
      lessonId: z.string().min(1).max(80),
      message: z.string().trim().min(1).max(1000),
    }))
    .mutation(async ({ input }) => academy.tutorAcademyLesson(input.lessonId, input.message)),
});
