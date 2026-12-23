import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CompetitiveRadar() {
  return (
    <HonestPreviewPage
      feature="Competitive radar"
      title="Market-share figures are unpublished"
      description="This page does not invent competitor share, growth rates, or sentiment scores."
      details="No verified competitive-intelligence source is connected."
      primaryHref="/enterprise"
      primaryLabel="Enterprise preview"
    />
  );
}
