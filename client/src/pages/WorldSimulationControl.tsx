import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function WorldSimulationControl() {
  return (
    <HonestPreviewPage
      feature="World simulation"
      title="World simulation is unpublished"
      description="This page does not invent persona activity, treasury balances, or transaction volume."
      details="Simulation controls stay unpublished. Open system status for real probes."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
