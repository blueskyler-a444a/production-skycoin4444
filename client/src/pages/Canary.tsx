import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OFFICIAL_SITE_DOMAINS } from "@shared/trust-canary";

export default function Canary() {
  const { data } = trpc.trust.canary.useQuery();
  const [domain, setDomain] = useState(typeof window !== "undefined" ? window.location.hostname : "skycoin4444.com");
  const check = trpc.trust.checkDomain.useQuery({ domain }, { enabled: domain.trim().length > 0 });

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-10 text-[var(--noir-fg,#e8fff4)]">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">PGP WARRANT CANARY</p>
        <h1 className="font-mono text-3xl font-bold">Official domains and signed notice</h1>
        <p className="text-sm text-zinc-300">
          Use this page to confirm you are on an authentic Skycoin4444 host. SKY444T remains a $0-value Sepolia test token.
        </p>
        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Official domains</h2>
          <ul className="font-mono text-sm text-zinc-200">
            {(data?.domains ?? OFFICIAL_SITE_DOMAINS).map(item => <li key={item}>{item}</li>)}
          </ul>
          <p className="text-xs text-zinc-400">Last verified: {data?.lastVerified ?? "pending"}</p>
          <p className="font-mono text-xs text-[#f59e0b]">Fingerprint: {data?.fingerprint ?? "unpublished until a canary key is configured"}</p>
        </section>
        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Canary statement</h2>
          <pre className="whitespace-pre-wrap font-mono text-xs text-zinc-200">{data?.statement}</pre>
          {data?.signature && (
            <pre className="max-h-56 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-[#00ff9d]">{data.signature}</pre>
          )}
          <p className="text-xs text-zinc-400">{data?.note}</p>
        </section>
        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Check Domain Authenticity</h2>
          <Input value={domain} onChange={event => setDomain(event.target.value)} className="bg-black/50 font-mono" />
          <Button type="button" variant="outline" onClick={() => check.refetch()}>Check Domain Authenticity</Button>
          {check.data && (
            <p className={check.data.authentic ? "text-sm text-[#00ff9d]" : "text-sm text-[#f59e0b]"}>{check.data.message}</p>
          )}
        </section>
      </div>
    </div>
  );
}
