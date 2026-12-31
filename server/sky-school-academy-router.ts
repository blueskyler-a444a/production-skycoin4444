import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as academy from "./sky-school-academy-store";

export const skySchoolTrackInputSchema = z.object({ trackId: z.string().trim().min(1).max(64) });
export const skySchoolLessonInputSchema = z.object({ lessonId: z.string().trim().min(1).max(80) });
export const skySchoolQuizInputSchema = z.object({ quizId: z.string().trim().min(1).max(80) });
export const skySchoolTutorInputSchema = z.object({
  lessonId: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(1000),
});
export const skySchoolQuizSubmissionInputSchema = z.object({
  quizId: z.string().trim().min(1).max(80),
  answers: z.array(z.number().int().min(0).max(8)).min(1).max(12),
});

export const skySchoolAcademyRouter = router({
  catalog: publicProcedure.query(async ({ ctx }) => academy.getAcademyCatalog(ctx.user?.id ?? null)),
  track: publicProcedure
    .input(skySchoolTrackInputSchema)
    .query(async ({ ctx, input }) => academy.getAcademyTrack(input.trackId, ctx.user?.id ?? null)),
  lesson: publicProcedure
    .input(skySchoolLessonInputSchema)
    .query(async ({ ctx, input }) => academy.getAcademyLesson(input.lessonId, ctx.user?.id ?? null)),
  quiz: publicProcedure
    .input(skySchoolQuizInputSchema)
    .query(async ({ input }) => academy.getAcademyQuiz(input.quizId)),
  progress: protectedProcedure.query(async ({ ctx }) => academy.getAcademyProgress(ctx.user.id)),
  completeLesson: protectedProcedure
    .input(skySchoolLessonInputSchema)
    .mutation(async ({ ctx, input }) => academy.completeAcademyLesson(ctx.user.id, input.lessonId)),
  submitQuiz: protectedProcedure
    .input(skySchoolQuizSubmissionInputSchema)
    .mutation(async ({ ctx, input }) => academy.submitAcademyQuiz(ctx.user.id, input.quizId, input.answers)),
  tutor: protectedProcedure
    .input(skySchoolTutorInputSchema)
    .mutation(async ({ input }) => academy.tutorAcademyLesson(input.lessonId, input.message)),
});
