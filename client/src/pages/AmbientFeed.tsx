import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AmbientFeed() {
  return (
    <HonestPreviewPage
      feature="Ambient feed"
      title="Ambient feed is unpublished"
      description="This page does not invent authors, likes, comments, AI highlights, or viral energy scores."
      details="Published posts live on Social. The ambient layout stays unpublished until stored feed records can be shown without demo fallbacks."
      primaryHref="/social"
      primaryLabel="Open Social"
      secondaryHref="/explore"
      secondaryLabel="Open Explore"
    />
  );
}
