import type { ReactNode } from "react";
import { trpc } from "@/lib/trpc";

const FRAME_CLASS: Record<string, string> = {
  legend: "profile-frame-legend",
  diamond: "profile-frame-diamond",
  "top-tipper": "profile-frame-tipper",
  "charity-champion": "profile-frame-champion",
  "meme-coin": "profile-frame-tipper",
};

export function ProfileFrameBadges({ userId, compact = false }: { userId: number; compact?: boolean }) {
  const badges = trpc.leaderboards.profileBadges.useQuery({ userId }, { enabled: userId > 0 });
  const earned = (badges.data ?? []).filter((badge) => badge.earned);
  if (earned.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-testid="profile-frame-badges">
      {earned.map((badge) => (
        <span
          key={badge.id}
          title={badge.summary}
          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${FRAME_CLASS[badge.id] ?? "border-white/20 text-white"} ${compact ? "text-[9px]" : ""}`}
        >
          {badge.label}
        </span>
      ))}
    </div>
  );
}

export function ProfileFrameRing({ userId, children }: { userId: number; children: ReactNode }) {
  const badges = trpc.leaderboards.profileBadges.useQuery({ userId }, { enabled: userId > 0 });
  const earned = (badges.data ?? []).filter((badge) => badge.earned);
  const top = earned.find((badge) => badge.id === "legend")
    ?? earned.find((badge) => badge.id === "diamond")
    ?? earned.find((badge) => badge.id === "charity-champion")
    ?? earned.find((badge) => badge.id === "top-tipper");
  return (
    <div className={`rounded-2xl p-[2px] ${top ? FRAME_CLASS[top.id] : ""}`}>
      {children}
    </div>
  );
}
