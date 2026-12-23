import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export function LanguageExchangeAdmin() {
  return (
    <HonestPreviewPage
      feature="Language exchange admin"
      title="Language exchange moderation is unpublished"
      description="This page does not invent moderation cases, teacher complaints, fraud reports, or weekly activity charts."
      details="No language-exchange moderation queue is stored. Open Trust and Safety for the live moderation trail."
      primaryHref="/trust-safety"
      primaryLabel="Trust and Safety"
      secondaryHref="/language-partners"
      secondaryLabel="Language partners"
    />
  );
}

export default LanguageExchangeAdmin;
