import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export function UnifiedMessaging() {
  return (
    <HonestPreviewPage
      feature="Language messaging"
      title="Language messaging is unpublished"
      description="This page does not invent conversations, translated messages, or online partners."
      details="Stored direct messages live on the Messages page. Open that inbox instead of a simulated language chat."
      primaryHref="/messages"
      primaryLabel="Open Messages"
      secondaryHref="/language-partners"
      secondaryLabel="Language partners"
    />
  );
}

export default UnifiedMessaging;
