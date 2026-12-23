import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function FeedbackHub() {
  return (
    <HonestPreviewPage
      feature="Feedback hub"
      title="Feedback records are unpublished"
      description="This page does not invent user comments, vote counts, or sentiment charts."
      details="No stored feedback inbox is connected in this build."
      primaryHref="/explore"
      primaryLabel="Open Explore"
    />
  );
}
