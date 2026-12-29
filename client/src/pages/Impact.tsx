import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { CharityFullCircleHub } from "@/components/CharityFullCircleHub";
import { CHARITY_FULL_CIRCLE_DISCLAIMER } from "@shared/charity-full-circle";

export default function Impact() {
  const impact = trpc.charityFullCircle.impact.useQuery(undefined, { refetchInterval: 10000 });
  const data = impact.data;

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-4 py-8 text-zinc-100" data-testid="impact-page">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-3">
          <p className="font-mono text-[11px] tracking-[0.28em] text-rose-300">PUBLIC IMPACT LEDGER</p>
          <h1 className="text-3xl font-black sm:text-4xl">Where recognition and company gifts are listed</h1>
          <p className="max-w-3xl text-sm leading-6 text-zinc-400">{CHARITY_FULL_CIRCLE_DISCLAIMER}</p>
          <p className="max-w-3xl text-sm leading-6 text-amber-100">{data?.companyNote}</p>
          <p className="text-sm">
            <Link href="/charity" className="text-emerald-300 underline">Charity Hub</Link>
            {" · "}
            <Link href="/impact-map" className="text-cyan-300 underline">Proof of Charity Map</Link>
            {" · "}
            <Link href="/karma" className="text-rose-300 underline">Pledge Card</Link>
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Lifetime Impact Points", data?.totals.lifetimePoints ?? 0],
            ["This month", data?.totals.monthPoints ?? 0],
            ["Contributors", data?.totals.contributors ?? 0],
            ["Company receipts", data?.totals.receipts ?? 0],
          ].map(([label, value]) => (
            <article key={String(label)} className="rounded-2xl border border-white/10 p-4 text-center">
              <p className="font-mono text-2xl font-black text-white">{value}</p>
              <p className="mt-1 text-[11px] text-zinc-400">{label}</p>
            </article>
          ))}
        </div>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black">Where gifts went</h2>
          <p className="mt-1 text-xs text-zinc-400">Community vote picks the monthly cause. Modeled units stay illustrations until a receipt is published.</p>
          <div className="mt-3 space-y-2">
            {(data?.destinations ?? []).map((row) => (
              <div key={row.causeId} className="flex justify-between gap-3 text-sm">
                <span>{row.name}</span>
                <span className="font-mono text-zinc-400">{row.votes} votes</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-black">Admin-entered company receipts</h2>
          {(data?.receipts ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">No company receipts have been published yet.</p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {data?.receipts.map((receipt) => (
                <article key={receipt.id} className="overflow-hidden rounded-2xl border border-white/10">
                  <img src={receipt.photoUrl} alt="" className="h-36 w-full object-cover" />
                  <div className="p-3">
                    <h3 className="font-semibold">{receipt.title}</h3>
                    <p className="text-xs text-zinc-400">{receipt.destination} · {receipt.amountNote}</p>
                    {receipt.notes ? <p className="mt-1 text-xs text-zinc-500">{receipt.notes}</p> : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <CharityFullCircleHub />
      </div>
    </div>
  );
}
