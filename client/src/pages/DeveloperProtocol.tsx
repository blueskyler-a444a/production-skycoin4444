import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DeveloperProtocol() {
  return (
    <HonestPreviewPage
      feature="Developer protocol"
      title="Developer protocol endpoints are unpublished"
      description="This page does not invent live token prices, payment intents, or NFT collection APIs."
      details="No public developer protocol is offered from this preview."
      primaryHref="/explore"
      primaryLabel="Open Explore"
    />
  );
}
