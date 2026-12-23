import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MultiCryptoMine() {
  return (
    <HonestPreviewPage
      feature="Multi-coin mining"
      title="Multi-coin mining is disabled"
      description="This page does not invent hash rates, block rewards, earned totals, or live mining sessions."
      details="BTC, SKY444, TRUMP, DOGE, USDT, and XMR mining stay disabled while financial features are off."
      primaryHref="/mining"
      primaryLabel="Mining rewards"
      secondaryHref="/wallet"
      secondaryLabel="Open wallet"
    />
  );
}
