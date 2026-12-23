import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function RetentionEngine() {
  return (
    <HonestPreviewPage
      feature="Retention engine"
      title="Retention metrics are unpublished"
      description="This page does not invent day-1, day-7, or day-30 retention, or revenue per user."
      details="No verified retention warehouse is published on this route."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}
