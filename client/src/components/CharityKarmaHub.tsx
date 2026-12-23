import { KarmaBadge } from "@/components/KarmaBadge";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { MistakeJarPanel } from "@/components/MistakeJarPanel";
import { GoodDeedBoard } from "@/components/GoodDeedBoard";
import { CauseVoteBoard } from "@/components/CauseVoteBoard";

export function CharityKarmaHub() {
  return (
    <div className="space-y-8" id="mistake-jar" data-testid="charity-karma-hub">
      <KarmaBadge />
      <RoundUpToggle amount={10} />
      <MistakeJarPanel />
      <GoodDeedBoard />
      <CauseVoteBoard />
    </div>
  );
}
