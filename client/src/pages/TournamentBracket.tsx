import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function TournamentBracket() {
  return (
    <HonestPreviewPage
      feature="Tournament brackets"
      title="Tournament prizes are unpublished"
      description="This page does not invent SKY444 prize pools, entry fees, weekly brackets, or a join action."
      details="Paid tournament entry and prize payouts stay disabled while financial features are off."
      primaryHref="/tournaments"
      primaryLabel="Tournament status"
      secondaryHref="/gaming"
      secondaryLabel="Gaming status"
    />
  );
}
