import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  buildPledgeSharePath,
  buildPledgeShareText,
  computeCharityPledgeImpact,
} from "@shared/charity-pledge";

export function CharityPledgeCard({
  amountSky444t,
  causeId,
}: {
  amountSky444t: number;
  causeId: string;
}) {
  const impact = useMemo(() => computeCharityPledgeImpact(amountSky444t, causeId), [amountSky444t, causeId]);
  const [copied, setCopied] = useState(false);
  const sharePath = buildPledgeSharePath(impact.amountSky444t, impact.causeId);

  const copyShare = async () => {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const text = buildPledgeShareText(impact.amountSky444t, impact.causeId, origin);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Pledge card copied");
    } catch {
      toast.message(text);
    }
  };

  const nativeShare = async () => {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const text = buildPledgeShareText(impact.amountSky444t, impact.causeId, origin);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Skycoin4444 charity pledge", text, url: `${origin}${sharePath}` });
        return;
      } catch {
        // Fall through to clipboard when the share sheet is dismissed or unavailable.
      }
    }
    await copyShare();
  };

  return (
    <article
      className="overflow-hidden rounded-2xl border border-emerald-400/30 bg-[linear-gradient(180deg,rgba(16,185,129,0.12),transparent)] p-4"
      data-testid="charity-pledge-card"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300">Shareable pledge card</p>
      <h3 className="mt-1 text-xl font-black text-white">{impact.causeName}</h3>
      <p className="mt-2 text-sm text-zinc-300">
        Pledge {impact.amountSky444t} SKY444T · {impact.tokenLabel}
      </p>
      <p className="mt-1 font-mono text-sm text-amber-200">
        Modeled {impact.modeledUnits} {impact.unit}
      </p>
      <p className="mt-1 text-xs text-zinc-400">
        {impact.modeledUsd} modeled USD at $0.44 per credit. Illustration only — not a verified disbursement.
      </p>
      <p className="mt-3 break-all font-mono text-[11px] text-zinc-500">{sharePath}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => void nativeShare()}>Share pledge</Button>
        <Button size="sm" variant="outline" onClick={() => void copyShare()}>
          {copied ? "Copied" : "Copy card"}
        </Button>
      </div>
    </article>
  );
}
