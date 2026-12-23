import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DayTradeRoom() {
  return (
    <HonestPreviewPage
      feature="Day trade room"
      title="Paper trading quotes are unpublished"
      description="This page does not invent BTC prices, open positions, or profit and loss."
      details="No live market feed or broker is connected. Trading remains disabled."
      primaryHref="/trading"
      primaryLabel="Trading preview"
    />
  );
}
