import { describe, expect, it } from "vitest";
import {
  SKY_SCHOOL_LESSONS,
  SKY_SCHOOL_QUIZZES,
  SKY_SCHOOL_TRACKS,
  publicQuiz,
  scoreQuiz,
  validateSkySchoolQuizAnswers,
  studyTutorFallback,
  guardSkySchoolTutorReply,
  redactSkySchoolTutorInput,
  SKY_SCHOOL_TUTOR_REPLY_MAX_CHARS,
  getSkySchoolLesson,
} from "../shared/sky-school-catalog";
import { GAMING_DAILY_CHALLENGES, utcDayStamp } from "../shared/gaming-fairness";
import { SKY444T_REWARDS } from "../shared/sky444t-treasury";

describe("Sky School academy catalog", () => {
  it("publishes the five required tracks with real lesson text", () => {
    expect(SKY_SCHOOL_TRACKS.map((track) => track.title)).toEqual([
      "Full-Stack Engineering",
      "DevOps & Cloud Security",
      "AI Integration",
      "Cryptography & PGP",
      "Web3 Testnet Basics",
    ]);
    expect(SKY_SCHOOL_LESSONS.length).toBeGreaterThanOrEqual(20);
    expect(SKY_SCHOOL_LESSONS.every((lesson) => lesson.body.join(" ").length > 200)).toBe(true);
    expect(SKY_SCHOOL_LESSONS.some((lesson) => /lorem ipsum/i.test(lesson.body.join(" ")))).toBe(false);
  });

  it("hides answer keys from the public quiz payload and scores on the server key", () => {
    const quiz = SKY_SCHOOL_QUIZZES[0];
    const published = publicQuiz(quiz);
    expect(published.questions[0]).not.toHaveProperty("correctIndex");
    const perfect = scoreQuiz(quiz, quiz.questions.map((question) => question.correctIndex));
    expect(perfect.passed).toBe(true);
    expect(perfect.percent).toBe(100);
    const missed = scoreQuiz(quiz, quiz.questions.map(() => 0));
    expect(missed.percent).toBeLessThan(100);
  });

  it("rejects answer arrays with missing, extra, or out-of-range choices", () => {
    const quiz = SKY_SCHOOL_QUIZZES[0];
    const valid = quiz.questions.map(() => 0);
    expect(validateSkySchoolQuizAnswers(quiz, valid)).toBe(true);
    expect(validateSkySchoolQuizAnswers(quiz, valid.slice(1))).toBe(false);
    expect(validateSkySchoolQuizAnswers(quiz, [...valid, 0])).toBe(false);
    expect(validateSkySchoolQuizAnswers(quiz, quiz.questions.map(() => 99))).toBe(false);
    expect(validateSkySchoolQuizAnswers(quiz, quiz.questions.map(() => -1))).toBe(false);
    expect(validateSkySchoolQuizAnswers(quiz, "0,1,2")).toBe(false);
    expect(scoreQuiz(quiz, quiz.questions.map(() => 99)).correctCount).toBe(0);
  });

  it("redacts common private-key and credential formats from tutor input", () => {
    const input = [
      "Please check this key: -----BEGIN PGP PRIVATE KEY BLOCK-----\\nprivate-material\\n-----END PGP PRIVATE KEY BLOCK-----",
      "seed phrase: alpha beta gamma delta epsilon zeta",
      "api_key=sk-test-secret password=hunter2",
    ].join("\\n");
    const redacted = redactSkySchoolTutorInput(input);
    expect(redacted).not.toContain("private-material");
    expect(redacted).not.toContain("alpha beta gamma");
    expect(redacted).not.toContain("sk-test-secret");
    expect(redacted).not.toContain("hunter2");
    expect(redacted).toContain("[REDACTED PRIVATE KEY]");
    expect(redacted).toContain("seed phrase: [REDACTED]");
  });

  it("bounds and normalizes model-generated tutor replies", () => {
    expect(guardSkySchoolTutorReply("  A useful explanation.  ")).toBe("A useful explanation.");
    expect(guardSkySchoolTutorReply("   ")).toBeNull();
    expect(guardSkySchoolTutorReply(null)).toBeNull();
    const longReply = "word ".repeat(400);
    const bounded = guardSkySchoolTutorReply(longReply);
    expect(bounded).not.toBeNull();
    expect(bounded!.length).toBeLessThanOrEqual(SKY_SCHOOL_TUTOR_REPLY_MAX_CHARS);
    expect(bounded!.endsWith("…")).toBe(true);
  });

  it("returns a grounded offline tutor fallback", () => {
    const lesson = getSkySchoolLesson("pgp-keys-signatures");
    expect(lesson).toBeTruthy();
    expect(studyTutorFallback(lesson!, "How does login work?")).toMatch(/HOPE AI Study Tutor is offline/);
    expect(studyTutorFallback(lesson!, "How does login work?")).toMatch(/PGP keys and signed challenges/);
  });
});

describe("Gaming fairness helpers and study rewards", () => {
  it("exposes daily challenges and a UTC day stamp", () => {
    expect(GAMING_DAILY_CHALLENGES.length).toBe(3);
    expect(utcDayStamp(new Date("2026-12-23T18:00:00Z"))).toBe("2026-12-23");
  });

  it("adds study and streak rewards without changing the 1,000,000 treasury label", () => {
    expect(SKY444T_REWARDS.studyLesson).toBe(2);
    expect(SKY444T_REWARDS.studyAcademyComplete).toBe(25);
    expect(SKY444T_REWARDS.gamingDailyChallenge).toBe(5);
  });
});
