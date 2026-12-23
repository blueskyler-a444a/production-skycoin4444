import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function DatingPremium() {
  return (
    <HonestPreviewPage
      feature="Dating premium"
      title="Paid dating plans are disabled"
      description="This page does not sell boosts, super likes, or premium dating tiers."
      details="Financial features stay disabled. No dating checkout is available."
      primaryHref="/dating"
      primaryLabel="Dating status"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
