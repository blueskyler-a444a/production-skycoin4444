import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AutomationWorkflows() {
  return (
    <HonestPreviewPage
      feature="Automation workflows"
      title="Automation workflows are unpublished"
      description="This page does not invent run counts, tip triggers, or wallet top-up automations."
      details="No workflow runner is published. Open system status for real service health."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
