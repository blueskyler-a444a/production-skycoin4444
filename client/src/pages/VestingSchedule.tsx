import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function VestingSchedule() {
  return (
    <HonestPreviewPage
      feature="Token vesting"
      title="Token vesting is unpublished"
      description="This page does not invent a 1B SKY444 supply, team allocations, cliff months, or circulating percentages."
      details="No public token distribution or vesting claim is open. Financial features remain disabled."
      primaryHref="/wallet"
      primaryLabel="Open wallet"
      secondaryHref="/about"
      secondaryLabel="About"
    />
  );
}
