import { trpc } from "@/lib/trpc";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function TranslationEnabledCommunity() {
  const communitiesQuery = trpc.community.list.useQuery({ limit: 20 });
  const communities = Array.isArray(communitiesQuery.data) ? communitiesQuery.data : [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Translation community" />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Translation community</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored communities only. This page does not invent member counts, translated posts, or language hubs.
        </p>
        <div className="mt-6">
          {communitiesQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : communitiesQuery.isError ? (
            <EmptyState
              title="Communities could not be loaded"
              description="Retry the stored community query."
              actionLabel="Retry"
              onAction={() => {
                void communitiesQuery.refetch();
              }}
            />
          ) : communities.length === 0 ? (
            <EmptyState
              title="No communities are stored yet"
              description="Community records appear here after they are saved. Live translation stays unpublished."
              actionLabel="Open communities"
              actionHref="/community"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {communities.map((community: { id: number; name?: string | null; description?: string | null }) => (
                <div key={community.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{community.name || `Community ${community.id}`}</div>
                  {community.description ? (
                    <p className="mt-2 text-sm leading-6 text-slate-400">{community.description}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/community">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Open communities
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default TranslationEnabledCommunity;
