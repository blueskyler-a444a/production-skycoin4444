import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EventPlanner() {
  return (
    <HonestPreviewPage
      feature="Event planner"
      title="Event planner is unpublished"
      description="This page does not invent floor plans, live sync, or saved event telemetry."
      details="No event layout store is connected. Open Events for stored public event records."
      primaryHref="/events"
      primaryLabel="Open Events"
      secondaryHref="/community"
      secondaryLabel="Communities"
    />
  );
}
