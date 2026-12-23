import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SystemArchitecture() {
  return (
    <HonestPreviewPage
      feature="System architecture"
      title="Live service load is unpublished"
      description="This page does not invent service status, load percentages, or monthly hosting cost."
      details="Use system status for the current local probe contracts. No production topology is claimed here."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}
