import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  FOUNDER_BIO,
  INVESTOR_DISCLAIMER,
  INVESTOR_REVENUE_LABEL,
  INVESTOR_REVENUE_STREAMS,
  INVESTOR_ROADMAP,
} from "@shared/investors";
import { commissionSplit } from "@shared/hope-hub";
import { LOCAL_MEDIA } from "@/lib/localMedia";

export default function Investors() {
  const { user } = useAuth();
  const portal = trpc.sprint105.investorsPublic.useQuery();
  const saveSection = trpc.sprint105.investorsSaveSection.useMutation({ onSuccess: () => portal.refetch() });
  const saveCost = trpc.sprint105.investorsSaveCost.useMutation({ onSuccess: () => portal.refetch() });
  const [section, setSection] = useState("executive-summary");
  const [body, setBody] = useState("");
  const [costLabel, setCostLabel] = useState("Hosting");
  const [costAmount, setCostAmount] = useState("0");
  const sample = commissionSplit(10000);
  const metrics = portal.data?.metrics;
  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 pb-32 text-white" data-testid="investors-page">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">INVESTOR PORTAL</p>
          <h1 className="text-3xl font-black">SKYCOIN4444 briefing</h1>
          <p className="mt-2 text-sm text-amber-200" data-testid="investors-disclaimer">{INVESTOR_DISCLAIMER}</p>
        </div>

        <section className="rounded-2xl border border-white/10 p-4" data-testid="investors-founder">
          <h2 className="text-lg font-semibold">Founder</h2>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row">
            <img
              src={LOCAL_MEDIA.founderPortrait}
              alt="Skyler Blue smiling in glasses"
              width={720}
              height={542}
              className="h-40 w-40 rounded-2xl border border-white/10 object-cover object-top"
            />
            <div className="min-w-0">
              <p className="text-xl font-bold">{FOUNDER_BIO.name}</p>
              <p className="text-sm text-cyan-200">{FOUNDER_BIO.title}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{FOUNDER_BIO.bio}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {FOUNDER_BIO.chips.map((chip) => (
              <span key={chip} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/75">{chip}</span>
            ))}
          </div>
          <p className="mt-4 text-sm text-white/70">{FOUNDER_BIO.vision}</p>
          <p className="mt-3 text-sm text-cyan-100">{FOUNDER_BIO.tagline}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {FOUNDER_BIO.links.map((href) => (
              <a key={href} href={href} className="text-cyan-300 underline" target="_blank" rel="noreferrer">{href}</a>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Executive summary</h2>
          <p className="mt-2 text-sm text-white/65">
            {portal.data?.content["executive-summary"] || "SKYCOIN4444 is an independent community for learning, games, social tools, Super Shop, and HOPE AI. Evidence on this page comes from stored records. Missing values show as n/a."}
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Where we are</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3" data-testid="investors-stage-tracker">
            {(portal.data?.stage.stages ?? []).map((stage) => (
              <div key={stage.id} className={`rounded-xl border p-3 text-sm ${stage.reached ? "border-cyan-300/40 bg-cyan-300/10" : "border-white/10 text-white/45"}`}>
                {stage.label}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Real user metrics</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="investors-metrics">
            {[
              ["Signups", metrics?.signups],
              ["DAU", metrics?.dau],
              ["WAU", metrics?.wau],
              ["Orders", metrics?.orders],
              ["Charity total", metrics?.charityTotal],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 p-3">
                <p className="text-xs text-white/45">{label}</p>
                <p className="font-mono text-lg">{value ?? "n/a"}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Product demos</h2>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <Link href="/hope" className="rounded-full border border-white/15 px-3 py-1">HOPE hub</Link>
            <Link href="/onboarding" className="rounded-full border border-white/15 px-3 py-1">Onboarding</Link>
            <Link href="/dashboard" className="rounded-full border border-white/15 px-3 py-1">Dashboard</Link>
            <Link href="/shop" className="rounded-full border border-white/15 px-3 py-1">Super Shop</Link>
            <Link href="/sky-school" className="rounded-full border border-white/15 px-3 py-1">Sky School</Link>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Technical architecture</h2>
          <p className="mt-2 text-sm text-white/65">React, TypeScript, Node, tRPC, Drizzle, and MySQL. HOPE uses the shared LLM client. Keys stay on the server.</p>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Roadmap</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {INVESTOR_ROADMAP.map((row) => (
              <li key={row.item} className="flex justify-between gap-3 rounded-xl border border-white/10 p-3">
                <span>{row.item}</span>
                <span className="font-mono text-cyan-300">{row.status}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 p-4" data-testid="investors-revenue">
          <h2 className="text-lg font-semibold">Revenue model</h2>
          <p className="mt-1 text-xs text-amber-200">{INVESTOR_REVENUE_LABEL}</p>
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr className="text-white/45"><th className="py-2">Stream</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {INVESTOR_REVENUE_STREAMS.map((row) => (
                <tr key={row.id} className="border-t border-white/10">
                  <td className="py-2 pr-3">{row.name}</td>
                  <td className="py-2 text-white/60">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-white/50">
            Sample calculation only: $100.00 splits to ${(sample.adminCents / 100).toFixed(2)} admin (44%) and ${(sample.supplierCents / 100).toFixed(2)} supplier (56%). This is not recorded revenue.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Operating costs</h2>
          {(portal.data?.operatingCosts ?? []).length === 0 && <p className="mt-2 text-sm text-white/50">n/a — no admin-entered costs yet.</p>}
          <ul className="mt-2 space-y-2 text-sm">
            {(portal.data?.operatingCosts ?? []).map((row) => (
              <li key={row.id}>{row.label}: ${row.amountUsd.toFixed(2)} / {row.period}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Security and testing</h2>
          <p className="mt-2 text-sm text-white/65">
            CI runs typecheck, lint, unit tests, and migrations. An independent audit document is linked here when it exists.
            {" "}<Link href="/security" className="text-cyan-300 underline">Security overview</Link>
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="text-lg font-semibold">Intellectual property</h2>
          <p className="mt-2 text-sm text-white/65">IP documentation placeholder. No patents, trademarks, or assignment records are claimed on this page.</p>
        </section>

        <p className="text-xs text-white/45">
          SKY444T is a Sepolia testnet utility credit. Financial features stay gated
          {portal.data?.financialFeaturesEnabled ? " (flag currently on)." : " while ENABLE_FINANCIAL_FEATURES is false."}
        </p>

        {isAdmin && (
          <section className="rounded-2xl border border-cyan-300/20 p-4" data-testid="investors-admin-edit">
            <h2 className="text-lg font-semibold">Admin-editable section</h2>
            <Input value={section} onChange={(event) => setSection(event.target.value)} className="mt-3 bg-black/40" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} className="mt-2 bg-black/40" />
            <Button className="mt-2" onClick={() => saveSection.mutate({ section, body })}>Save section</Button>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <Input value={costLabel} onChange={(event) => setCostLabel(event.target.value)} className="bg-black/40" />
              <Input value={costAmount} onChange={(event) => setCostAmount(event.target.value)} className="bg-black/40" />
              <Button onClick={() => saveCost.mutate({ label: costLabel, amountUsd: Number(costAmount) || 0, period: "month" })}>Add cost</Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
