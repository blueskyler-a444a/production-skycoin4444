import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ServerInstaller() {
  return (
    <HonestPreviewPage
      feature="Server installer"
      title="Self-host installer is unpublished"
      description="This page does not invent completed install steps, container images, or SSL status."
      details="Follow GO_LIVE_RUNBOOK.md on an operator-controlled host. This preview does not run an installer."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}
