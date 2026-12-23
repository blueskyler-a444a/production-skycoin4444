import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ProfileWallet() {
  return (
    <HonestPreviewPage
      feature="Profile wallet balances and activity"
      title="Profile wallet balances are disabled"
      description="This page does not invent SKY444 balances, wallet addresses, send/receive actions, or weekly earnings."
      details="No custodial wallet is connected. Open the wallet preview for the disabled financial notice, or Profile for stored account details."
      primaryHref="/wallet"
      primaryLabel="Open wallet"
      secondaryHref="/profile"
      secondaryLabel="Open profile"
    />
  );
}
