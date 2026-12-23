import { trpc } from "@/lib/trpc";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function UnifiedPlatformDashboard() {
  const statsQuery = trpc.languageExchange.getStats.useQuery();
  const stats = statsQuery.data;

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Language exchange dashboard" />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Language exchange dashboard</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored language-exchange counts only. This page does not invent users, sessions, translation accuracy, or ratings.
        </p>
        <div className="mt-6">
          {statsQuery.isLoading ? (
            <PageSkeleton rows={4} />
          ) : statsQuery.isError ? (
            <EmptyState
              title="Language-exchange counts could not be loaded"
              description="Retry the stored stats query."
              actionLabel="Retry"
              onAction={() => {
                void statsQuery.refetch();
              }}
            />
          ) : !stats ? (
            <EmptyState
              title="No language-exchange counts are stored yet"
              description="Counts appear here after partner, session, teacher, or bounty records exist."
              actionLabel="Language partners"
              actionHref="/language-partners"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Partners", value: stats.totalPartners },
                { label: "Sessions", value: stats.totalSessions },
                { label: "Teachers", value: stats.totalTeachers },
                { label: "Bounties", value: stats.totalBounties },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="text-2xl font-semibold tracking-tight">{item.value.toLocaleString()}</div>
                  <div className="mt-1 text-xs text-slate-400">{item.label}</div>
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

export default UnifiedPlatformDashboard;
