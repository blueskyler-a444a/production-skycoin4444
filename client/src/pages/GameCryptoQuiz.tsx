import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GameCryptoQuiz() {
  return (
    <HonestPreviewPage
      feature="Crypto quiz"
      title="Crypto quiz donations are disabled"
      description="This page does not invent SKY444 donations or education-fund totals."
      details="Token donations stay disabled while financial features are off. Open School for stored courses."
      primaryHref="/school"
      primaryLabel="Open School"
      secondaryHref="/arcade"
      secondaryLabel="Open Arcade"
    />
  );
}
