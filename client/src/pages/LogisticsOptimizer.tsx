import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function LogisticsOptimizer() {
  return (
    <HonestPreviewPage
      feature="Logistics optimizer"
      title="Logistics telemetry is unpublished"
      description="This page does not invent vehicles, drivers, fuel levels, or live route telemetry."
      details="No fleet records are stored. Open system status for probe health."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/dashboard"
      secondaryLabel="Dashboard"
    />
  );
}
