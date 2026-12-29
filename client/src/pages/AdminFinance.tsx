import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { COMMISSION_DISCLAIMER, formatUsdFromCents, splitSaleCents } from "@shared/commission";
import { Link } from "wouter";

export default function AdminFinance() {
  const { user } = useAuth();
  const report = trpc.ecosystem.commissionReport.useQuery(undefined, { enabled: user?.role === "admin" });
  const [sale, setSale] = useState("100");
  const split = useMemo(() => splitSaleCents(Math.round(Number(sale) * 100) || 0), [sale]);

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-bold text-white">Admin finance</h1>
        <p className="mt-2 text-sm text-slate-300">Sign in with an admin account to view the commission calculator.</p>
        <Link href="/login" className="mt-4 inline-block text-cyan-300 underline">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8" data-testid="admin-finance">
      <h1 className="mb-2 text-3xl font-black text-white">Commission calculator</h1>
      <p className="mb-4 text-sm text-amber-200">{COMMISSION_DISCLAIMER}</p>
      <p className="mb-6 text-sm text-slate-300">
        Each sale is split as 44% admin commission and 56% supplier allocation. Example: $100 = $44 / $56. Customer shop prices are unchanged.
      </p>
      <label className="mb-4 block text-sm text-slate-300">
        Sale amount (USD)
        <Input value={sale} onChange={(event) => setSale(event.target.value)} className="mt-1 max-w-xs bg-black/40" />
      </label>
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-white/10 p-4">
          <p className="text-xs text-slate-400">Sale</p>
          <p className="text-2xl font-bold text-white">{formatUsdFromCents(split.saleCents)}</p>
        </article>
        <article className="rounded-2xl border border-white/10 p-4">
          <p className="text-xs text-slate-400">Admin commission (44%)</p>
          <p className="text-2xl font-bold text-white">{formatUsdFromCents(split.adminCents)}</p>
        </article>
        <article className="rounded-2xl border border-white/10 p-4">
          <p className="text-xs text-slate-400">Supplier allocation (56%)</p>
          <p className="text-2xl font-bold text-white">{formatUsdFromCents(split.supplierCents)}</p>
        </article>
      </div>
      <h2 className="mb-3 text-lg font-semibold text-white">Recorded sales</h2>
      {report.isError && <p className="text-sm text-amber-200">Sales report could not load. Retry after checking the database.</p>}
      {(report.data?.rows ?? []).length === 0 && <p className="text-sm text-slate-400">No recorded shop sales yet.</p>}
      <div className="space-y-2">
        {(report.data?.rows ?? []).map((row) => (
          <div key={row.id} className="rounded-xl border border-white/10 p-3 text-sm text-slate-300">
            #{row.id} · {formatUsdFromCents(row.saleCents)} · admin {formatUsdFromCents(row.adminCents)} · supplier {formatUsdFromCents(row.supplierCents)}
          </div>
        ))}
      </div>
    </div>
  );
}
