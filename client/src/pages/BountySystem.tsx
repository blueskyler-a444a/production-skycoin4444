import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LanguageExchangeNav } from "@/components/LanguageExchangeNav";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export function BountySystem() {
  const { user } = useAuth();
  const bountiesQuery = trpc.languageExchange.getBounties.useQuery({ limit: 20 });
  const completeBounty = trpc.languageExchange.completeBounty.useMutation({
    onSuccess: () => {
      toast.success("Translation stored. Token rewards stay disabled.");
      setSelectedId(null);
      setTranslatedText("");
      void bountiesQuery.refetch();
    },
    onError: (error) => toast.error(error.message),
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [translatedText, setTranslatedText] = useState("");
  const bounties = bountiesQuery.data ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Translation bounties and reward totals" />
        <LanguageExchangeNav />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Translation bounties</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Stored bounty records only. This page does not invent rewards, XP, or payout balances.
        </p>
        <div className="mt-6">
          {bountiesQuery.isLoading ? (
            <PageSkeleton rows={3} />
          ) : bountiesQuery.isError ? (
            <EmptyState
              title="Translation bounties could not be loaded"
              description="Retry the stored bounty query."
              actionLabel="Retry"
              onAction={() => {
                void bountiesQuery.refetch();
              }}
            />
          ) : bounties.length === 0 ? (
            <EmptyState
              title="No translation bounties are stored yet"
              description="Open bounties appear here after they are saved. Token rewards stay disabled."
              actionLabel="Open social"
              actionHref="/social"
            />
          ) : (
            <div className="space-y-3">
              {bounties.map((bounty: { id: string; title: string; sourceLanguage: string; targetLanguage: string; status: string }) => (
                <div key={bounty.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                  <div className="font-medium">{bounty.title}</div>
                  <p className="mt-1 text-sm text-slate-400">
                    {bounty.sourceLanguage} → {bounty.targetLanguage} · {bounty.status}
                  </p>
                  {selectedId === bounty.id ? (
                    <div className="mt-3 space-y-3">
                      <Textarea
                        value={translatedText}
                        onChange={(event) => setTranslatedText(event.target.value)}
                        placeholder="Enter the stored translation"
                        className="min-h-28 border-white/10 bg-[#0a0e1a] text-white"
                      />
                      <Button
                        className="h-11 bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                        disabled={completeBounty.isPending}
                        onClick={() => {
                          if (!user) {
                            window.location.href = getLoginUrl();
                            return;
                          }
                          completeBounty.mutate({ bountyId: bounty.id, translatedText });
                        }}
                      >
                        Store translation
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className="mt-3 h-11 border-white/15 text-white hover:bg-white/5"
                      onClick={() => setSelectedId(bounty.id)}
                    >
                      Open bounty
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default BountySystem;
