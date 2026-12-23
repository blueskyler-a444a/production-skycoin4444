import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AITrading() {
  return (
    <HonestPreviewPage
      feature="AI trading"
      title="AI trading is disabled"
      description="This page does not invent win rates, average returns, Sharpe ratios, or live trading bots."
      details="No broker, wallet execution, or verified market-data strategy is connected. Financial features stay disabled."
      primaryHref="/trading"
      primaryLabel="Trading preview"
    />
  );
}
