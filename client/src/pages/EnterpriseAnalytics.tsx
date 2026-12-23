import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";

export default function EnterpriseAnalytics() {
  const { user, loading } = useAuth();
  const analyticsQuery = trpc.enterprise.economy.healthReport.useQuery(undefined, { enabled: !!user });
  const securityQuery = trpc.enterprise.security.myRiskScore.useQuery(undefined, { enabled: !!user });

  if (loading) return <PageSkeleton rows={4} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <SimulatedPreviewBanner feature="Enterprise analytics" />
          <EmptyState
            title="Sign in to view stored enterprise records"
            description="This page does not invent DAU, revenue, retention, or token prices."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
        </div>
      </div>
    );
  }

  const loadingQueries = analyticsQuery.isLoading || securityQuery.isLoading;
  const failed = analyticsQuery.isError || securityQuery.isError;
  const report = analyticsQuery.data;
  const tokens = report?.tokens ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Enterprise analytics" />
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Enterprise analytics</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Stored economy health and your risk score. Charts for DAU, revenue, and retention are unpublished.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-11 border-white/15 text-white hover:bg-white/5"
            onClick={() => {
              void analyticsQuery.refetch();
              void securityQuery.refetch();
            }}
          >
            Refresh
          </Button>
        </div>

        {loadingQueries ? (
          <PageSkeleton rows={4} />
        ) : failed ? (
          <EmptyState
            title="Stored enterprise records could not be loaded"
            description="Retry the health and risk queries, or open system status."
            actionLabel="Retry"
            onAction={() => {
              void analyticsQuery.refetch();
              void securityQuery.refetch();
            }}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Economy health</div>
                <div className="mt-2 text-2xl font-semibold">{report?.overallHealth ?? "Unavailable"}</div>
                <p className="mt-2 text-sm text-slate-400">From stored emission and market-state records. Prices are not shown.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="text-xs uppercase tracking-wide text-slate-500">Your risk score</div>
                <div className="mt-2 text-2xl font-semibold">
                  {typeof securityQuery.data?.riskScore === "number" ? securityQuery.data.riskScore : "Unavailable"}
                </div>
                <p className="mt-2 text-sm text-slate-400">Loaded from the signed-in fraud report. No demo threat counts are shown.</p>
              </div>
            </div>

            {tokens.length === 0 ? (
              <EmptyState
                title="No stored token health rows"
                description="Emission records are empty. Invented circulating-supply figures are not shown."
                actionLabel="Open system status"
                actionHref="/system-status"
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
                <div className="border-b border-white/10 px-5 py-3 text-sm font-medium">Stored token emission</div>
                <div className="divide-y divide-white/5">
                  {tokens.map((token) => (
                    <div key={token.token} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="font-medium">{token.token}</div>
                      <div className="text-sm text-slate-400">
                        Circulating {Number(token.circulatingSupply).toLocaleString()}
                        {token.maxSupply ? ` / cap ${Number(token.maxSupply).toLocaleString()}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(report?.alerts?.length ?? 0) > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <h2 className="text-sm font-medium">Stored alerts</h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {report?.alerts.map((alert) => (
                    <li key={alert}>{alert}</li>
                  ))}
                </ul>
              </div>
            )}

            <Link href="/system-status" className="inline-flex text-sm text-cyan-300 hover:text-cyan-200">
              Open system status
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
