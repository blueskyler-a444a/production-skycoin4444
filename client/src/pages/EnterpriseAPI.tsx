import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EnterpriseAPI() {
  return (
    <HonestPreviewPage
      feature="Enterprise API"
      title="Enterprise API pricing is unpublished"
      description="This page does not invent monthly API prices, request-per-minute quotas, or a live enterprise catalog."
      details="API keys and paid access stay unpublished until a reviewed contract and billing path exist."
      primaryHref="/enterprise"
      primaryLabel="Enterprise status"
      secondaryHref="/api-docs"
      secondaryLabel="API docs"
    />
  );
}
