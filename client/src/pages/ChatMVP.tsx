import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function ChatMVP() {
  return (
    <HonestPreviewPage
      feature="Action chat"
      title="Action chat is unpublished"
      description="This page does not invent conversations, designer quotes, tips, or payment actions."
      details="Stored direct messages live on Messages. Tips and paid actions stay disabled while financial features are off."
      primaryHref="/messages"
      primaryLabel="Open Messages"
      secondaryHref="/hope-ai"
      secondaryLabel="Hope AI"
    />
  );
}
