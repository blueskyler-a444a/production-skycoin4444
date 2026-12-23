import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Events() {
  return (
    <HonestPreviewPage
      feature="Events"
      title="No scheduled events are published"
      description="This calendar does not invent attendee counts, prize pools, staking bonuses, or RSVP history."
      details="Community updates belong on Social and Communities. Token launches and paid events are not offered in this preview."
      primaryHref="/community"
      primaryLabel="Open communities"
      secondaryHref="/social"
      secondaryLabel="Open Social"
    />
  );
}
