import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function APIDocs() {
  return (
    <HonestPreviewPage
      feature="API docs"
      title="Public API keys are unpublished"
      description="This page does not issue live API keys or document a Manus OAuth production contract."
      details="Health probes are available at /api/live, /api/ready, and /api/health. Admin metrics stay authenticated."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/developer"
      secondaryLabel="Developer area"
    />
  );
}
