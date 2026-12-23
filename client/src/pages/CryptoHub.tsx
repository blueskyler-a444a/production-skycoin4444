import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CryptoHub() {
  return (
    <HonestPreviewPage
      feature="CryptoHub"
      title="CryptoHub trading and mining are disabled"
      description="This page does not invent token balances, live quotes, hash rates, mined totals, swaps, or staking rewards."
      details="The public Crypto Hub route now opens the wallet preview. Financial features stay off until they are independently reviewed."
      primaryHref="/wallet"
      primaryLabel="Open wallet"
      secondaryHref="/mining"
      secondaryLabel="Mining rewards"
    />
  );
}
