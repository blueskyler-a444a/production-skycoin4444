import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameTokenTap() {
  return (
    <HonestPreviewPage
      feature="Token tap"
      title="Token tap donations are disabled"
      description="This page does not invent SKY444 donations or clean-water totals."
      details="Token donations stay disabled while financial features are off. Open Charity for stored campaigns."
      primaryHref="/charity"
      primaryLabel="Open Charity"
      secondaryHref="/arcade"
      secondaryLabel="Open Arcade"
    />
  );
}
