import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Economics() {
  return (
    <HonestPreviewPage
      feature="Token economics"
      title="Token economics are unpublished"
      description="This page does not invent supply, burned totals, staked amounts, holder counts, or allocation percentages."
      details="SKY4 remains an in-app progress concept. There is no verified token sale, circulating supply, or live market data to report."
      primaryHref="/token-metrics"
      primaryLabel="Progress metrics"
    />
  );
}
