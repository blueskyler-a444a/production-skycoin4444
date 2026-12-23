import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function BlockchainCustody() {
  return (
    <HonestPreviewPage
      feature="Blockchain custody"
      title="On-chain custody is disabled"
      description="This page does not register wallets, sign transactions, broadcast to a network, or publish on-chain balances."
      details="Financial features stay off, and no custody or transfer path is connected in this preview."
      primaryHref="/wallet"
      primaryLabel="Wallet preview"
      secondaryHref="/payments"
      secondaryLabel="Payments status"
    />
  );
}
