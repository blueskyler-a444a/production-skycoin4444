import { describe, expect, it } from "vitest";
import { learningActivityMessage } from "./learning-event-privacy";

describe("learning activity event privacy", () => {
  it("uses generic public wording for lesson and quiz events", () => {
    expect(learningActivityMessage("schoolLesson", 20)).toBe(
      "A learner completed a Sky School lesson · +20 XP",
    );
    expect(learningActivityMessage("schoolQuiz", 30)).toBe(
      "A learner completed a Sky School quiz · +30 XP",
    );
  });

  it("does not create learning messages containing supplied identity or answer data", () => {
    const message = learningActivityMessage("schoolQuiz", 30)!;
    expect(message).not.toContain("alice");
    expect(message).not.toContain("quiz-answers");
    expect(message).not.toContain("correctIndex");
  });

  it("leaves non-learning activity formatting to its existing path", () => {
    expect(learningActivityMessage("boardPost", 10)).toBeNull();
  });
});
