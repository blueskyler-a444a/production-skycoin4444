import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Features() {
  return (
    <HonestPreviewPage
      feature="Feature catalog"
      title="Feature counts are unpublished"
      description="This page does not claim that every module is production-ready or invent a platform-wide feature total."
      details="Use the platform map for routed previews, System status for current health, and Explore for public community pages."
      primaryHref="/platform-map"
      primaryLabel="Open platform map"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
