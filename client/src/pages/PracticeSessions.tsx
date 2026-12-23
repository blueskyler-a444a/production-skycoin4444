import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LanguageExchangeNav } from "@/components/LanguageExchangeNav";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function PracticeSessions() {
  const { user, loading } = useAuth();
  const sessionsQuery = trpc.languageExchange.getSessions.useQuery(undefined, { enabled: !!user });

  if (loading) return <PageSkeleton rows={3} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <SimulatedPreviewBanner feature="Practice sessions" />
          <LanguageExchangeNav />
          <EmptyState
            title="Sign in to view stored practice sessions"
            description="This page does not invent partners, schedules, ratings, or session notes."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
        </div>
      </div>
    );
  }

  const sessions = sessionsQuery.data ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Practice sessions" />
        <LanguageExchangeNav />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Practice sessions</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored sessions for the signed-in account. Token rewards stay disabled while financial features are off.
        </p>
        <div className="mt-6">
          {sessionsQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : sessionsQuery.isError ? (
            <EmptyState
              title="Practice sessions could not be loaded"
              description="Retry the stored sessions query."
              actionLabel="Retry"
              onAction={() => {
                void sessionsQuery.refetch();
              }}
            />
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No practice sessions are stored yet"
              description="Sessions appear here after a stored partner request is saved."
              actionLabel="Find partners"
              actionHref="/language-partners"
            />
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div key={session.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{session.partnerName}</div>
                  <p className="mt-1 text-sm text-slate-400">
                    {session.language} · {session.status}
                    {session.topic ? ` · ${session.topic}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/language-partners">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Language partners
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default PracticeSessions;
