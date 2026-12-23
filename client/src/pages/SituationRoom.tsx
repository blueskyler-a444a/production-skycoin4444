import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";

export default function SituationRoom() {
  const { user, loading } = useAuth();
  const orchestratorQuery = trpc.orchestrator.status.useQuery(undefined, { enabled: !!user });
  const econQuery = trpc.enterprise.economy.healthReport.useQuery(undefined, { enabled: !!user });
  const govQuery = trpc.enterprise.governanceV2.health.useQuery(undefined, { enabled: !!user });
  const riskQuery = trpc.enterprise.security.myRiskScore.useQuery(undefined, { enabled: !!user });

  if (loading) return <PageSkeleton rows={4} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <SimulatedPreviewBanner feature="Situation room" />
          <EmptyState
            title="Sign in to view stored operations records"
            description="This page does not invent a live civilization score, citizen counts, or threat theater."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
        </div>
      </div>
    );
  }

  const loadingQueries =
    orchestratorQuery.isLoading || econQuery.isLoading || govQuery.isLoading || riskQuery.isLoading;
  const failed = orchestratorQuery.isError || econQuery.isError || govQuery.isError || riskQuery.isError;
  const recommendations = orchestratorQuery.data?.recommendations ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Situation room" />
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Situation room</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Stored orchestrator, economy, governance, and risk records. No LIVE badge or invented citizen counts.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-11 border-white/15 text-white hover:bg-white/5"
            onClick={() => {
              void orchestratorQuery.refetch();
              void econQuery.refetch();
              void govQuery.refetch();
              void riskQuery.refetch();
            }}
          >
            Refresh
          </Button>
        </div>

        {loadingQueries ? (
          <PageSkeleton rows={4} />
        ) : failed ? (
          <EmptyState
            title="Stored operations records could not be loaded"
            description="Retry the signed-in queries, or open system status for public probes."
            actionLabel="Retry"
            onAction={() => {
              void orchestratorQuery.refetch();
              void econQuery.refetch();
              void govQuery.refetch();
              void riskQuery.refetch();
            }}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Platform score</div>
                <div className="mt-2 text-2xl font-semibold">
                  {typeof orchestratorQuery.data?.platformScore === "number"
                    ? orchestratorQuery.data.platformScore
                    : "Unavailable"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Economy health</div>
                <div className="mt-2 text-2xl font-semibold">{econQuery.data?.overallHealth ?? "Unavailable"}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Active proposals</div>
                <div className="mt-2 text-2xl font-semibold">
                  {typeof govQuery.data?.activeProposals === "number" ? govQuery.data.activeProposals : "Unavailable"}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Your risk score</div>
                <div className="mt-2 text-2xl font-semibold">
                  {typeof riskQuery.data?.riskScore === "number" ? riskQuery.data.riskScore : "Unavailable"}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
              <h2 className="text-sm font-medium">Orchestrator recommendations</h2>
              {recommendations.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">No stored recommendations are available.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {recommendations.slice(0, 6).map((rec, index) => (
                    <li key={index}>
                      {typeof rec === "object" && rec !== null && "title" in rec
                        ? String((rec as { title?: unknown }).title)
                        : String(rec)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Link href="/system-status" className="inline-flex text-sm text-cyan-300 hover:text-cyan-200">
              Open system status
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
