import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ClanWars() {
  return (
    <HonestPreviewPage
      feature="Clan wars"
      title="Clan wars are unpublished"
      description="This page does not invent clan ranks, war records, or sample clans."
      details="No clan competition is published. Open gaming status for disabled play-to-earn routes."
      primaryHref="/gaming"
      primaryLabel="Gaming status"
      secondaryHref="/community"
      secondaryLabel="Open community"
    />
  );
}
