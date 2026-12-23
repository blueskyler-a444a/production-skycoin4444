import { trpc } from "@/lib/trpc";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function TranslationEnabledSocialFeed() {
  const feedQuery = trpc.social.getFeed.useQuery({ limit: 20 });
  const posts = Array.isArray(feedQuery.data) ? feedQuery.data : [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Translation social feed" />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Translation social feed</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored public posts only. Live translation overlays are unpublished, and this page does not invent authors or engagement counts.
        </p>
        <div className="mt-6">
          {feedQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : feedQuery.isError ? (
            <EmptyState
              title="Stored posts could not be loaded"
              description="Retry the social feed query."
              actionLabel="Retry"
              onAction={() => {
                void feedQuery.refetch();
              }}
            />
          ) : posts.length === 0 ? (
            <EmptyState
              title="No public posts are stored yet"
              description="Open Social to publish or browse stored posts. Translation overlays stay unpublished."
              actionLabel="Open Social"
              actionHref="/social"
            />
          ) : (
            <div className="space-y-3">
              {posts.map((post: { id: number; content?: string | null; author?: { displayName?: string | null; name?: string | null; username?: string | null } | null }) => (
                <div key={post.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="text-sm text-slate-400">
                    {post.author?.displayName || post.author?.name || post.author?.username || "Stored author"}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-200">{post.content || "No post text is stored."}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/social">
            <Button variant="outline" className="h-11 border-white/15 text-white hover:bg-white/5">
              Open Social
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default TranslationEnabledSocialFeed;
