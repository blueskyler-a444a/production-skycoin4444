import { describe, expect, it } from "vitest";
import {
  skySchoolLessonInputSchema,
  skySchoolQuizInputSchema,
  skySchoolQuizSubmissionInputSchema,
  skySchoolTrackInputSchema,
  skySchoolTutorInputSchema,
} from "./sky-school-academy-router";

describe("Sky School academy input contracts", () => {
  it("trims track identifiers and rejects blank or oversized values", () => {
    expect(skySchoolTrackInputSchema.parse({ trackId: "  engineering  " }).trackId).toBe("engineering");
    expect(skySchoolTrackInputSchema.safeParse({ trackId: "   " }).success).toBe(false);
    expect(skySchoolTrackInputSchema.safeParse({ trackId: "x".repeat(65) }).success).toBe(false);
  });

  it("trims lesson identifiers for read and completion procedures", () => {
    expect(skySchoolLessonInputSchema.parse({ lessonId: "  lesson-1 " }).lessonId).toBe("lesson-1");
    expect(skySchoolLessonInputSchema.safeParse({ lessonId: "  " }).success).toBe(false);
    expect(skySchoolLessonInputSchema.safeParse({ lessonId: "x".repeat(81) }).success).toBe(false);
  });

  it("trims quiz identifiers and preserves bounded answer validation", () => {
    expect(skySchoolQuizInputSchema.parse({ quizId: " quiz-1 " }).quizId).toBe("quiz-1");
    expect(skySchoolQuizSubmissionInputSchema.parse({ quizId: " quiz-1 ", answers: [0, 2] })).toEqual({
      quizId: "quiz-1",
      answers: [0, 2],
    });
    expect(skySchoolQuizSubmissionInputSchema.safeParse({ quizId: "quiz-1", answers: [] }).success).toBe(false);
    expect(skySchoolQuizSubmissionInputSchema.safeParse({ quizId: "quiz-1", answers: [1.5] }).success).toBe(false);
    expect(skySchoolQuizSubmissionInputSchema.safeParse({ quizId: "quiz-1", answers: [9] }).success).toBe(false);
  });

  it("trims tutor lesson identifiers and messages before enforcing limits", () => {
    expect(skySchoolTutorInputSchema.parse({ lessonId: " lesson-1 ", message: "  Explain this  " })).toEqual({
      lessonId: "lesson-1",
      message: "Explain this",
    });
    expect(skySchoolTutorInputSchema.safeParse({ lessonId: "lesson-1", message: "   " }).success).toBe(false);
    expect(skySchoolTutorInputSchema.safeParse({ lessonId: " ", message: "Question" }).success).toBe(false);
    expect(skySchoolTutorInputSchema.safeParse({ lessonId: "lesson-1", message: "x".repeat(1001) }).success).toBe(false);
    expect(skySchoolTutorInputSchema.safeParse({ lessonId: "lesson-1", message: "x".repeat(1000) }).success).toBe(true);
  });
});
