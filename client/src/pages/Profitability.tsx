import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function Profitability() {
  return (
    <HonestPreviewPage
      feature="Revenue engine"
      title="Revenue figures are unpublished"
      description="This page does not invent monthly revenue, annual totals, live stream status, or growth percentages."
      details="No commercial results are independently verified. Financial features remain disabled."
      primaryHref="/about"
      primaryLabel="About"
      secondaryHref="/system-status"
      secondaryLabel="System status"
    />
  );
}
