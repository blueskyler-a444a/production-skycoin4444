import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ShadowRelay() {
  return (
    <HonestPreviewPage
      feature="Shadow relay"
      title="Shadow relay is unpublished"
      description="This page does not invent relay nodes, latency figures, or live onion routes."
      details="No relay network is connected. Open Privacy for stored privacy controls."
      primaryHref="/privacy"
      primaryLabel="Open privacy"
      secondaryHref="/security"
      secondaryLabel="Security"
    />
  );
}
