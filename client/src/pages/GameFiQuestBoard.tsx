import { Link } from "wouter";
import { HonestPreviewPage } from "@/components/HonestPreviewPage";
import { StreakVaultCard } from "@/components/StreakVaultClaimModal";
import { CharityKarmaHub } from "@/components/CharityKarmaHub";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { useAuth } from "@/_core/hooks/useAuth";

export default function GameFiQuestBoard() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <HonestPreviewPage
        feature="Quest board"
        title="Quest rewards are disabled"
        description="This page does not invent quest progress, SKY444 earnings, or wallet payouts."
        details="Daily quests and token claims stay disabled while financial features are off. Open Arcade for casual games that do not pay tokens."
        primaryHref="/arcade"
        primaryLabel="Open Arcade"
        secondaryHref="/gaming"
        secondaryLabel="Gaming status"
      />
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-24">
        {!isAuthenticated ? <GuestBrowseCta surface="Quests" /> : null}
        <StreakVaultCard />
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/karma" className="rounded-full border border-white/15 px-3 py-1.5 text-cyan-200">Open Good Karma</Link>
          <Link href="/leaderboards" className="rounded-full border border-white/15 px-3 py-1.5 text-cyan-200">Weekly seasons</Link>
          <Link href="/gaming" className="rounded-full border border-white/15 px-3 py-1.5 text-cyan-200">Daily wheel and streaks</Link>
        </div>
        <CharityKarmaHub />
      </div>
    </div>
  );
}
