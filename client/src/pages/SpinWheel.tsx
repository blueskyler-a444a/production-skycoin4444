import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function SpinWheel() {
  return (
    <HonestPreviewPage
      feature="Spin wheel"
      title="Spin rewards are disabled"
      description="This page does not invent prize tables, token payouts, or NFT drops."
      details="Prize spins stay disabled while financial features are off."
      primaryHref="/gaming"
      primaryLabel="Gaming status"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
