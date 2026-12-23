import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ContentScheduler() {
  return (
    <HonestPreviewPage
      feature="Content scheduler"
      title="Scheduled posts are unpublished"
      description="This page does not seed a demo queue or invent upcoming live sessions."
      details="Publish from Social when you are signed in. Automated scheduling stays unpublished in this preview."
      primaryHref="/social"
      primaryLabel="Open Social"
      secondaryHref="/creator"
      secondaryLabel="Open creator dashboard"
    />
  );
}
