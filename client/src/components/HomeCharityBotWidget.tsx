import { CharityBotCard } from "@/components/CharityBotCard";

export function HomeCharityBotWidget() {
  return (
    <div className="mx-auto mb-8 max-w-3xl text-left" data-testid="home-charity-bot-widget">
      <CharityBotCard compact />
    </div>
  );
}
