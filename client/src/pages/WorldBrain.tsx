import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function WorldBrain() {
  return (
    <HonestPreviewPage
      feature="World brain"
      title="World brain telemetry is unpublished"
      description="This page does not invent simulation ticks, market signals, or staking yield."
      details="The in-memory simulation is not a live product. Open Explore for stored public posts."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
