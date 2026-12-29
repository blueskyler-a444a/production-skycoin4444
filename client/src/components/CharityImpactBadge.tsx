import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export function CharityImpactBadge({ userId }: { userId: number }) {
  const profile = trpc.charityFullCircle.profile.useQuery({ userId }, { enabled: userId > 0 });
  if (!profile.data || profile.data.lifetimePoints <= 0) {
    return (
      <Link href="/impact" className="inline-flex rounded-full border border-rose-400/20 px-2 py-0.5 text-[11px] text-rose-200" data-testid="charity-impact-badge">
        Charity Spark
      </Link>
    );
  }
  return (
    <Link href="/impact" className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-100" data-testid="charity-impact-badge">
      {profile.data.level.label} · {profile.data.lifetimePoints} IP
    </Link>
  );
}
