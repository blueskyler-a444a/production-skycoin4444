import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function UnhiddenInterface() {
  return (
    <HonestPreviewPage
      feature="Unhidden interface"
      title="Unhidden operator tools are unpublished"
      description="This page does not invent event logs, database health, or simulated query results."
      details="Open system status for real health probes. Simulated operator consoles are disabled."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
