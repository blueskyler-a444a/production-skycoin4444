import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EntityProfile() {
  return (
    <HonestPreviewPage
      feature="Entity profile"
      title="Entity profiles are unpublished"
      description="This page does not invent earnings, trust scores, or payment history."
      details="Open a stored public profile from Explore. Simulated entity intelligence is disabled."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/dashboard"
      secondaryLabel="Open dashboard"
    />
  );
}
