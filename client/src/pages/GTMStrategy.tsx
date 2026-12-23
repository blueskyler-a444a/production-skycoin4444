import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function GTMStrategy() {
  return (
    <HonestPreviewPage
      feature="Go-to-market figures"
      title="Go-to-market figures are unpublished"
      description="This page does not invent ARR, CAC, LTV, MRR milestones, or channel conversion ratios."
      details="No fundraising or revenue plan is published from this evaluation build."
      primaryHref="/about"
      primaryLabel="About"
      secondaryHref="/investor"
      secondaryLabel="Investor preview"
    />
  );
}
