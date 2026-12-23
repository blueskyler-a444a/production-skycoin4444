import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

export default function Achievements() {
  const { user, loading } = useAuth();
  const achievementsQuery = trpc.gamefi.achievements.useQuery(undefined, { enabled: !!user });

  if (loading) return <PageSkeleton rows={3} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <EmptyState
            title="Sign in to view stored achievements"
            description="This page does not invent unlocked badges, progress bars, or SKY444 rewards."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
        </div>
      </div>
    );
  }

  const rows = achievementsQuery.data ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Achievements</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored unlocks for the signed-in account. Token rewards are not shown while financial features stay disabled.
        </p>

        <div className="mt-6">
          {achievementsQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : achievementsQuery.isError ? (
            <EmptyState
              title="Achievements could not be loaded"
              description="Retry the stored achievements query."
              actionLabel="Retry"
              onAction={() => {
                void achievementsQuery.refetch();
              }}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              title="No achievements are stored yet"
              description="Unlocks appear here after they are recorded for this account."
              actionLabel="Open dashboard"
              actionHref="/dashboard"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rows.map((achievement) => (
                <div key={achievement.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{achievement.name}</div>
                  {achievement.description ? (
                    <p className="mt-2 text-sm leading-6 text-slate-400">{achievement.description}</p>
                  ) : null}
                  {achievement.category ? (
                    <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">{achievement.category}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6">
          <Link href="/dashboard">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Open dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
