import { describe, expect, it } from "vitest";
import {
  createOrGetQuizAttempt,
  type SkySchoolQuizAttemptRecord,
} from "./sky-school-quiz-idempotency";

function duplicateError() {
  return Object.assign(new Error("duplicate key"), { code: "ER_DUP_ENTRY" });
}

describe("Sky School quiz submission idempotency", () => {
  it("returns an existing attempt without inserting another row", async () => {
    const saved: SkySchoolQuizAttemptRecord = {
      userId: 7,
      quizId: "quiz-a",
      clientRequestId: "request_123",
      trackId: "track-a",
      answers: [1, 0],
      percent: 100,
      passed: true,
    };
    let inserts = 0;
    const result = await createOrGetQuizAttempt({
      find: async () => saved,
      insert: async () => { inserts += 1; },
    }, { ...saved, answers: [0, 0], percent: 50, passed: false });

    expect(result).toEqual({ attempt: saved, created: false });
    expect(inserts).toBe(0);
  });

  it("resolves concurrent insert races to the winner's persisted attempt", async () => {
    let saved: SkySchoolQuizAttemptRecord | null = null;
    const adapter = {
      find: async () => saved,
      insert: async (attempt: SkySchoolQuizAttemptRecord) => {
        await Promise.resolve();
        if (saved) throw duplicateError();
        saved = attempt;
      },
    };
    const input: SkySchoolQuizAttemptRecord = {
      userId: 7,
      quizId: "quiz-a",
      clientRequestId: "request_123",
      trackId: "track-a",
      answers: [1, 0],
      percent: 100,
      passed: true,
    };

    const results = await Promise.all([
      createOrGetQuizAttempt(adapter, input),
      createOrGetQuizAttempt(adapter, { ...input, answers: [0, 0], percent: 50, passed: false }),
    ]);

    expect(results.filter((result) => result.created)).toHaveLength(1);
    expect(results[0].attempt).toEqual(results[1].attempt);
    expect(saved).toEqual(results[0].attempt);
  });

  it("does not hide unrelated database failures", async () => {
    const failure = new Error("database unavailable");
    await expect(createOrGetQuizAttempt({
      find: async () => null,
      insert: async () => { throw failure; },
    }, {
      userId: 7,
      quizId: "quiz-a",
      clientRequestId: "request_123",
      trackId: "track-a",
      answers: [1],
      percent: 100,
      passed: true,
    })).rejects.toBe(failure);
  });
});
