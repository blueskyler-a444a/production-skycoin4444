import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function MobileApp() {
  return (
    <HonestPreviewPage
      feature="Mobile app"
      title="No mobile app is published"
      description="This page does not invent store ratings, download counts, waitlist size, or token bonuses."
      details="The web preview is the current evaluation surface. Use Explore or Social from this browser."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/social"
      secondaryLabel="Open Social"
    />
  );
}
