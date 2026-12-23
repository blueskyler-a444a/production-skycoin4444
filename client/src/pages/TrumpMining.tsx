import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TrumpMining() {
  return (
    <HonestPreviewPage
      feature="TRUMP mining"
      title="TRUMP mining is disabled"
      description="This page does not invent TRUMP prices, hashes, difficulty, or payouts."
      details="No verified TRUMP price is published. Token mining stays disabled while financial features are off. Open the mining preview for the disabled rewards notice."
      primaryHref="/mining"
      primaryLabel="Mining preview"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
