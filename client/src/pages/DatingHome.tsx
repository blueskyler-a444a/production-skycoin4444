import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DatingHome() {
  return (
    <HonestPreviewPage
      feature="Dating"
      title="Dating is unpublished"
      description="This page does not invent profiles, compatibility scores, boosts, or paid dating plans."
      details="No match catalog is stored for public browsing. Open Explore to find public profiles, or Messages if you already have a conversation."
      primaryHref="/explore"
      primaryLabel="Open Explore"
      secondaryHref="/messages"
      secondaryLabel="Open Messages"
    />
  );
}
