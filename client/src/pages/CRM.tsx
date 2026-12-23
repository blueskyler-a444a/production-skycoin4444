import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function CRM() {
  return (
    <HonestPreviewPage
      feature="CRM"
      title="CRM pipeline is unpublished"
      description="This page does not invent contacts, deal values, win rates, or activity logs."
      details="No stored CRM records are connected in this build. Pipeline figures stay unpublished until a reviewed data source exists."
      primaryHref="/enterprise"
      primaryLabel="Enterprise preview"
    />
  );
}
