import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LanguageExchangeNav } from "@/components/LanguageExchangeNav";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function ProgressTracking() {
  const { user, loading } = useAuth();
  const progressQuery = trpc.languageExchange.getProgressList.useQuery(undefined, { enabled: !!user });

  if (loading) return <PageSkeleton rows={3} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <SimulatedPreviewBanner feature="Language progress tracking" />
          <LanguageExchangeNav />
          <EmptyState
            title="Sign in to view stored language progress"
            description="This page does not invent streaks, word counts, levels, or XP."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
        </div>
      </div>
    );
  }

  const rows = progressQuery.data ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Language progress tracking" />
        <LanguageExchangeNav />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Progress tracking</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored language progress for the signed-in account. Empty rows mean nothing has been recorded yet.
        </p>
        <div className="mt-6">
          {progressQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : progressQuery.isError ? (
            <EmptyState
              title="Language progress could not be loaded"
              description="Retry the stored progress query."
              actionLabel="Retry"
              onAction={() => {
                void progressQuery.refetch();
              }}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              title="No language progress is stored yet"
              description="Progress appears here after practice is recorded for this account."
              actionLabel="Practice sessions"
              actionHref="/practice-sessions"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rows.map((row) => (
                <div key={row.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{row.language}</div>
                  <p className="mt-1 text-sm text-slate-400">
                    {row.skillLevel} · {row.wordsLearned} words · {row.sessionsCompleted} sessions · {row.dailyStreak}-day streak
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/practice-sessions">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Practice sessions
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ProgressTracking;
