import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameBlockBuilder() {
  return (
    <HonestPreviewPage
      feature="Block builder"
      title="Block builder donations are disabled"
      description="This page does not invent SKY444 donations or charity totals."
      details="Token donations stay disabled while financial features are off. Open Charity for stored campaigns."
      primaryHref="/charity"
      primaryLabel="Open Charity"
      secondaryHref="/arcade"
      secondaryLabel="Open Arcade"
    />
  );
}
