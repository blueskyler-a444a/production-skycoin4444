import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GamingForCharity() {
  return (
    <HonestPreviewPage
      feature="Gaming for charity"
      title="Charity gaming donations are disabled"
      description="This page does not invent SKY444 donations, raised totals, or on-chain charity payouts."
      details="Token donations stay disabled while financial features are off. Open Charity for stored campaign records."
      primaryHref="/charity"
      primaryLabel="Open Charity"
      secondaryHref="/arcade"
      secondaryLabel="Open Arcade"
    />
  );
}
