import type { EngagementAction } from "@shared/engagement";

export function learningActivityMessage(action: EngagementAction, xp: number): string | null {
  if (action !== "schoolLesson" && action !== "schoolQuiz") return null;
  const activity = action === "schoolLesson"
    ? "completed a Sky School lesson"
    : "completed a Sky School quiz";
  return `A learner ${activity} · +${xp} XP`;
}
