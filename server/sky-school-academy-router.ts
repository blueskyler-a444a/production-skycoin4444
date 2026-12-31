import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as academy from "./sky-school-academy-store";
import { consumeSkySchoolQuizSubmission } from "./sky-school-quiz-rate-limit";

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
      quizId: z.string().min(1).max(80),
      answers: z.array(z.number().int().min(0).max(8)).min(1).max(12),
    }))
    .use(async ({ ctx, next }) => {
      const decision = consumeSkySchoolQuizSubmission(ctx.user.id);
      if (!decision.allowed) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Too many quiz submissions. Please wait before trying again.",
        });
      }
      return next();
    })
    .mutation(async ({ ctx, input }) => academy.submitAcademyQuiz(ctx.user.id, input.quizId, input.answers)),
  tutor: protectedProcedure
    .input(z.object({
      lessonId: z.string().min(1).max(80),
      message: z.string().trim().min(1).max(1000),
    }))
    .mutation(async ({ input }) => academy.tutorAcademyLesson(input.lessonId, input.message)),
});
