import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function EconomyControl() {
  return (
    <HonestPreviewPage
      feature="Economy control"
      title="Economy controls are disabled"
      description="This page does not invent treasury balances, monthly revenue, or fee edits."
      details="Financial features stay disabled. No treasury or fee console is published."
      primaryHref="/system-status"
      primaryLabel="System status"
      secondaryHref="/knowledge-base"
      secondaryLabel="Knowledge base"
    />
  );
}
