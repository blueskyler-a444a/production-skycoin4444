import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DataLake() {
  return (
    <HonestPreviewPage
      feature="Data lake"
      title="Data lake telemetry is unpublished"
      description="This page does not invent ingest rates, storage volumes, or live pipeline status."
      details="Open system status for real health probes. No data-lake dashboard is published."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/analytics"
      secondaryLabel="Open analytics"
    />
  );
}
