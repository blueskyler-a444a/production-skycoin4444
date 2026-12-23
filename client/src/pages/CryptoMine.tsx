import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CryptoMine() {
  return (
    <HonestPreviewPage
      feature="Crypto mining"
      title="Crypto mining is disabled"
      description="This mining PREVIEW does not invent hashes, hash rates, SKY444 rewards, or wallet balances."
      details="Token mining stays disabled while financial features are off. Open the mining preview for the disabled rewards notice."
      primaryHref="/mining"
      primaryLabel="Mining preview"
      secondaryHref="/wallet"
      secondaryLabel="Open wallet"
    />
  );
}
