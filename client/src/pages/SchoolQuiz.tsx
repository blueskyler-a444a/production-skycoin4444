import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SchoolQuiz() {
  return (
    <HonestPreviewPage
      feature="School quiz"
      title="Assessments are not enabled"
      description="This page does not invent quiz scores, timers, or XP rewards."
      details="Sky School currently publishes curriculum outlines only. Recorded lessons, quizzes, and certificates are not available."
      primaryHref="/school"
      primaryLabel="Sky School outlines"
    />
  );
}
