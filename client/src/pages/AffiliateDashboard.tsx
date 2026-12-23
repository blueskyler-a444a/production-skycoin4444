import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AffiliateDashboard() {
  return (
    <HonestPreviewPage
      feature="Affiliate rewards"
      title="Affiliate rewards are disabled"
      description="This dashboard does not publish commissions, withdrawable balances, or earn-on-join copy."
      details="Invite links remain available on Referrals. No SKY444 reward is paid for joining or sharing."
      primaryHref="/referrals"
      primaryLabel="Open referrals"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}
