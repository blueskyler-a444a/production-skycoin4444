import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function BrowserExtension() {
  return (
    <HonestPreviewPage
      feature="Browser extension"
      title="No browser extension is published"
      description="This page does not claim an audited extension, zero-data collection, or a token beta reward."
      details="Privacy and security claims stay unpublished until an independent review exists."
      primaryHref="/privacy"
      primaryLabel="Privacy notes"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
