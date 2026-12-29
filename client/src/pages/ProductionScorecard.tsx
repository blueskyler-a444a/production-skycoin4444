import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const LABELS: Record<string, string> = {
  designUx: "Design/UX",
  functionality: "Functionality",
  security: "Security",
  mobile: "Mobile performance",
  database: "Database reliability",
  commercial: "Commercial readiness",
  investor: "Investor presentation",
};

export default function ProductionScorecard() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const scorecard = trpc.ecosystem.scorecard.useQuery();
  const save = trpc.ecosystem.saveScorecardNotes.useMutation({
    onSuccess: () => scorecard.refetch(),
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8" data-testid="production-scorecard">
      <h1 className="mb-2 text-3xl font-black text-white">Production Scorecard</h1>
      <p className="mb-6 text-sm text-slate-300">
        Scores are 1-10 and come from automated checks on this host. Missing evidence is reported as unmeasured, not invented.
      </p>
      {scorecard.isError && (
        <p className="mb-4 text-sm text-amber-200">
          Scorecard checks could not load.
          <button type="button" className="ml-2 underline" onClick={() => { void scorecard.refetch(); }}>Retry</button>
        </p>
      )}
      <div className="space-y-4">
        {(scorecard.data?.categories ?? []).map((category) => (
          <section key={category.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-white">{LABELS[category.id] ?? category.id}</h2>
              <p className="font-mono text-xl text-cyan-200">{category.score == null ? "—" : `${category.score}/10`}</p>
            </div>
            <ul className="mb-3 list-disc space-y-1 pl-5 text-xs text-slate-400">
              {category.evidence.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mb-2 text-sm text-slate-300">{category.notes || "No admin notes yet."}</p>
            {isAdmin && (
              <div className="space-y-2">
                <Textarea
                  value={drafts[category.id] ?? category.notes ?? ""}
                  onChange={(event) => setDrafts((current) => ({ ...current, [category.id]: event.target.value }))}
                  className="bg-black/40"
                  aria-label={`${LABELS[category.id]} notes`}
                />
                <Button
                  size="sm"
                  onClick={() => save.mutate({
                    category: category.id as "designUx" | "functionality" | "security" | "mobile" | "database" | "commercial" | "investor",
                    notes: drafts[category.id] ?? category.notes ?? "",
                  })}
                >
                  Save notes
                </Button>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
