import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSkySchoolReleaseReadiness } from "./sky-school-release-checks.mjs";

const good = {
  "server/sky-school-academy-router.ts": "progress: protectedProcedure submitQuiz: protectedProcedure",
  "server/sky-school-academy-store.ts": "answers.length !== quiz.questions.length Number.isInteger(answers[index]) answers[index] < question.options.length scoreQuiz(quiz, answers)",
  "server/sky-school-academy.test.ts": [
    "rejects answer arrays with missing, extra, or out-of-range choices",
    "redacts common private-key and credential formats from tutor input",
    "bounds and normalizes model-generated tutor replies",
  ].join("\n"),
  "shared/sky-school-catalog.ts": "publicQuiz correctIndex",
};

test("passes when core Sky School safety invariants and regression coverage exist", () => {
  assert.deepEqual(evaluateSkySchoolReleaseReadiness(good), []);
});

test("blocks missing source or test files", () => {
  const failures = evaluateSkySchoolReleaseReadiness({});
  assert.ok(failures.some((item) => item.includes("required Sky School release file is missing")));
});

test("blocks public access to progress or quiz submission routes", () => {
  const failures = evaluateSkySchoolReleaseReadiness({
    ...good,
    "server/sky-school-academy-router.ts": "progress: publicProcedure submitQuiz: publicProcedure",
  });
  assert.ok(failures.some((item) => item.includes("progress reads must require authentication")));
  assert.ok(failures.some((item) => item.includes("quiz submissions must require authentication")));
});

test("blocks missing server-side answer validation and security regression tests", () => {
  const failures = evaluateSkySchoolReleaseReadiness({
    ...good,
    "server/sky-school-academy-store.ts": "scoreQuiz(quiz, answers)",
    "server/sky-school-academy.test.ts": "some unrelated test",
  });
  assert.ok(failures.some((item) => item.includes("validate answers")));
  assert.ok(failures.some((item) => item.includes("regression coverage is missing")));
});
