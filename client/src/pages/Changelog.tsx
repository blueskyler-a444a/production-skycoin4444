import { trpc } from "@/lib/trpc";

export default function Changelog() {
  const changelog = trpc.missingAreas.changelog.useQuery();
  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">CHANGELOG · LIVE</p>
        <h1 className="text-3xl font-black">Release notes</h1>
        <p className="text-sm text-white/60">Public notes from merged main history. No invented user counts or revenue.</p>
        {changelog.isLoading && <p className="text-sm text-white/50">Loading notes…</p>}
        <div className="space-y-3">
          {(changelog.data?.entries ?? []).map((entry) => (
            <article key={entry.id} className="rounded-3xl border border-white/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[10px] text-cyan-200">{entry.status}</span>
                <span className="text-xs text-white/40">{entry.date}</span>
              </div>
              <h2 className="mt-3 text-lg font-semibold">{entry.title}</h2>
              <p className="mt-2 text-sm text-white/60">{entry.summary}</p>
              <p className="mt-2 text-xs text-white/40">{entry.areas.join(" · ")}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
