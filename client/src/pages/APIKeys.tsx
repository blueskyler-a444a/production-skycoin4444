import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function APIKeys() {
  return (
    <HonestPreviewPage
      feature="API keys"
      title="API keys are unpublished"
      description="This page does not invent live keys, last-used times, or permission grants."
      details="No developer key store is connected. Open API docs for the published endpoint catalog."
      primaryHref="/api-docs"
      primaryLabel="Open API docs"
      secondaryHref="/security"
      secondaryLabel="Security"
    />
  );
}
