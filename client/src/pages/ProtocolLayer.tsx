import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ProtocolLayer() {
  return (
    <HonestPreviewPage
      feature="Protocol layer"
      title="Public protocol APIs are unpublished"
      description="This page does not invent live payment, wallet, or marketplace endpoints."
      details="Developer documentation stays unpublished until a reviewed public API exists."
      primaryHref="/developer-protocol"
      primaryLabel="Developer protocol"
    />
  );
}
