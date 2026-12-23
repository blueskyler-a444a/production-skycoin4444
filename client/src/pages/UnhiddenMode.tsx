import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function UnhiddenMode() {
  return (
    <HonestPreviewPage
      feature="Unhidden mode"
      title="Unhidden mode is unpublished"
      description="This page does not invent payment events, live operator telemetry, or control-plane actions."
      details="Operator simulators stay unpublished. Open system status for real probes."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
