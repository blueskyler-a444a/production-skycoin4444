import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TokenDashboard() {
  return (
    <HonestPreviewPage
      feature="Token dashboard"
      title="Token supply and allocation are unpublished"
      description="This page does not invent total supply, circulating supply, burned tokens, staking totals, or allocation percentages."
      details="SKY4 remains an in-app progress concept. There is no verified token sale or live tokenomics dashboard."
      primaryHref="/token-metrics"
      primaryLabel="Progress metrics"
    />
  );
}
