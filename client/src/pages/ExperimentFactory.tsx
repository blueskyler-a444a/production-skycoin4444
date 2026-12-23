import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ExperimentFactory() {
  return (
    <HonestPreviewPage
      feature="Experiment factory"
      title="Experiment results are unpublished"
      description="This page does not invent running experiments, conversion lifts, or sample sizes."
      details="No experiment platform is connected in this build."
      primaryHref="/system-status"
      primaryLabel="System status"
    />
  );
}
