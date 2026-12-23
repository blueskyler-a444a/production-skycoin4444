import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Tournaments() {
  return (
    <HonestPreviewPage
      feature="Tournaments"
      title="Tournament prizes are disabled"
      description="This page does not invent live brackets, prize pools, or SKY444 rewards."
      details="Quest rewards and tournament payouts stay disabled while financial features are off. Open Arcade for casual games that do not pay tokens."
      primaryHref="/arcade"
      primaryLabel="Open Arcade"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}
