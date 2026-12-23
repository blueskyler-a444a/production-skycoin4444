import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function BookPage() {
  return (
    <HonestPreviewPage
      feature="Book preview"
      title="Book waitlist and endorsements are unpublished"
      description="This page does not invent reader quotes, endorsements, or a stored waitlist."
      details="No manuscript, purchase flow, or notification list is published in this build."
      primaryHref="/about"
      primaryLabel="About"
    />
  );
}
