import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LanguageExchangeNav } from "@/components/LanguageExchangeNav";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function LanguagePartnerDiscovery() {
  const { user } = useAuth();
  const partnersQuery = trpc.languageExchange.getPartners.useQuery({ limit: 20 });
  const favoritesQuery = trpc.languageExchange.getFavorites.useQuery(undefined, { enabled: !!user });
  const saveFavorite = trpc.languageExchange.saveFavorite.useMutation({
    onSuccess: () => {
      void favoritesQuery.refetch();
    },
  });
  const requestSession = trpc.languageExchange.requestSession.useMutation();
  const partners = partnersQuery.data ?? [];
  const favoriteIds = new Set((favoritesQuery.data ?? []).map((row) => row.partnerId));

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Language partners" />
        <LanguageExchangeNav />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Language partners</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored partner profiles only. This page does not invent names, ratings, locations, or video intros.
        </p>

        <div className="mt-6">
          {partnersQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : partnersQuery.isError ? (
            <EmptyState
              title="Language partners could not be loaded"
              description="Retry the stored partner query."
              actionLabel="Retry"
              onAction={() => {
                void partnersQuery.refetch();
              }}
            />
          ) : partners.length === 0 ? (
            <EmptyState
              title="No language partners are stored yet"
              description="Partner profiles appear here after they are saved. Open Explore to find public accounts."
              actionLabel="Open Explore"
              actionHref="/explore"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {partners.map((partner) => (
                <div key={partner.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{partner.name}</div>
                  <p className="mt-1 text-sm text-slate-400">
                    {partner.nativeLang}
                    {partner.learningLang ? ` · learning ${partner.learningLang}` : ""}
                    {partner.proficiency ? ` · ${partner.proficiency}` : ""}
                  </p>
                  {partner.bio ? <p className="mt-2 text-sm leading-6 text-slate-300">{partner.bio}</p> : null}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button
                      className="h-11 bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                      disabled={!user || requestSession.isPending}
                      onClick={() => {
                        if (!user) {
                          window.location.href = getLoginUrl();
                          return;
                        }
                        requestSession.mutate({ partnerId: partner.id });
                      }}
                    >
                      {user ? "Request stored session" : "Sign in to request"}
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 border-white/15 text-white hover:bg-white/5"
                      disabled={!user || saveFavorite.isPending}
                      onClick={() => {
                        if (!user) {
                          window.location.href = getLoginUrl();
                          return;
                        }
                        saveFavorite.mutate({ partnerId: partner.id });
                      }}
                    >
                      {favoriteIds.has(partner.id) ? "Saved" : "Save favorite"}
                    </Button>
                  </div>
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
