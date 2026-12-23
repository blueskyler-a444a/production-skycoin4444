import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { PageHeader } from "@/components/PageHeader";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PredictiveSystems() {
  const statsQuery = trpc.platform.stats.useQuery();
  const stats = statsQuery.data;

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="container max-w-5xl py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Predictive systems" />
        <PageHeader
          backHref="/dashboard"
          icon={TrendingUp}
          title="Predictive Systems"
          subtitle="Stored platform counts only. Churn, trend, and revenue forecasts are unpublished."
        />

        {statsQuery.isLoading ? (
          <PageSkeleton rows={4} />
        ) : statsQuery.isError ? (
          <EmptyState
            title="Platform counts could not be loaded"
            description="The stored stats query failed. Retry, or open system status for probe health."
            actionLabel="Retry"
            onAction={() => {
              void statsQuery.refetch();
            }}
          />
        ) : !stats ? (
          <EmptyState
            title="No platform counts are stored yet"
            description="Predictive models stay unpublished until real training telemetry exists."
            actionLabel="Open system status"
            actionHref="/system-status"
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Users", value: stats.totalUsers },
                { label: "Posts", value: stats.totalPosts },
                { label: "Communities", value: stats.totalCommunities },
                { label: "Online now", value: stats.onlineUsers },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="text-2xl font-semibold tracking-tight">{item.value.toLocaleString()}</div>
                  <div className="mt-1 text-xs text-slate-400">{item.label}</div>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Forecasts are unpublished</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                This page does not invent churn risk, hourly trend scores, MRR, or model accuracy.
                The counts above come from stored platform records.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link href="/analytics">
                  <Button className="h-11 w-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 sm:w-auto">Open analytics</Button>
                </Link>
                <Link href="/system-status">
                  <Button variant="outline" className="h-11 w-full border-white/15 text-white hover:bg-white/5 sm:w-auto">
                    System status
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
