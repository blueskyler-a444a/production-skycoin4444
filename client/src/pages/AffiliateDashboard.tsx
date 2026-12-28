import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function AffiliateDashboard() {
  return (
    <HonestPreviewPage
      feature="Affiliate rewards"
      title="Cash affiliate payouts stay disabled"
      description="This dashboard does not publish withdrawable balances or cash commissions."
      details="The live PGP referral loop on Referrals pays sandbox SKY444T bonuses and a 5% SKY444T commission on qualifying referred spends. Credits are not cash."
      primaryHref="/referrals"
      primaryLabel="Open referrals"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}
