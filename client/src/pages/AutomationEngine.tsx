import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AutomationEngine() {
  return (
    <HonestPreviewPage
      feature="Automation engine"
      title="Automation jobs are unpublished"
      description="This page does not invent workflow runs, queue progress, or feature-flag state."
      details="No job runner dashboard is published. Open system status for real health."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
