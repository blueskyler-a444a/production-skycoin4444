import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SchoolDashboard() {
  return (
    <HonestPreviewPage
      feature="School dashboard"
      title="Course progress is unpublished"
      description="This page does not invent enrolled courses, completion percentages, or XP."
      details="Sky School currently publishes curriculum outlines only. Progress tracking is not enabled."
      primaryHref="/school"
      primaryLabel="Sky School outlines"
    />
  );
}
