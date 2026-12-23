import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GeneratedApiExplorer() {
  return (
    <HonestPreviewPage
      feature="API explorer"
      title="Interactive API explorer is unpublished"
      description="This page does not invent endpoint responses, latency figures, wallet balances, or staking results."
      details="Open the API docs catalog for published procedure names. Live try-it calls stay unpublished."
      primaryHref="/api-docs"
      primaryLabel="Open API docs"
      secondaryHref="/developer-protocol"
      secondaryLabel="Developer protocol"
    />
  );
}
