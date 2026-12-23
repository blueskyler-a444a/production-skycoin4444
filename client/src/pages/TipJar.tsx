import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TipJar() {
  return (
    <HonestPreviewPage
      feature="Tips"
      title="Tips are not processed"
      description="Creator tips, platform records, and success toasts are disabled in this preview."
      details="No tip is sent, recorded, or paid out. Open Social to browse real posts, or Payments to read the current billing status."
      primaryHref="/social"
      primaryLabel="Open Social"
      secondaryHref="/payments"
      secondaryLabel="Payment status"
    />
  );
}
