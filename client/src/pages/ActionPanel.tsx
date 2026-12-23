import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ActionPanel() {
  return (
    <HonestPreviewPage
      feature="Action panel"
      title="Payments and tips are disabled"
      description="Send money, tips, paid listings, and service checkout are not available."
      details="This page does not show fabricated recent actions or process transfers. Messaging and marketplace browsing remain available as previews."
      primaryHref="/messages"
      primaryLabel="Open messages"
      secondaryHref="/marketplace"
      secondaryLabel="Marketplace preview"
    />
  );
}
