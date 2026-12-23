import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function BehavioralIntelligence() {
  return (
    <HonestPreviewPage
      feature="Behavioral intelligence"
      title="User segments and churn figures are unpublished"
      description="This page does not invent cohort sizes, lifetime value, sentiment, or churn predictions."
      details="No behavioral analytics warehouse is connected in this build."
      primaryHref="/analytics"
      primaryLabel="Analytics"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
