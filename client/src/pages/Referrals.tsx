import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { Copy, Gift, Lock, Share2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { GROWTH_DISCLAIMER } from "@shared/growth";

export default function Referrals() {
  const { isAuthenticated } = useAuth();
  const [copied, setCopied] = useState(false);
  const dash = trpc.growthLoop.referralDashboard.useQuery(undefined, { enabled: isAuthenticated });
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const referralLink = dash.data ? `${origin}${dash.data.referralPath}` : `${origin}/signup`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success("Referral link copied");
    setTimeout(() => setCopied(false), 1600);
  };

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07090d] px-4 text-center text-white">
        <div>
          <Lock className="mx-auto mb-4 h-10 w-10 text-[#00ff9d]" />
          <h1 className="text-2xl font-bold">PGP referral loop</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in with PGP to get your shareable referral link and stats.</p>
          <Link href="/login"><Button className="mt-4">Sign in</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090d] text-white">
      <div className="container mx-auto space-y-6 px-4 py-10">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-[#00ff9d]">REFERRALS</p>
          <h1 className="mt-2 flex items-center gap-2 text-4xl font-black"><Gift className="h-8 w-8 text-[#f59e0b]" /> PGP Referral & Affiliate Loop</h1>
          <p className="mt-2 max-w-3xl text-sm text-zinc-400">{GROWTH_DISCLAIMER}</p>
        </div>

        <section className="rounded-2xl border border-[#00ff9d]/20 p-5">
          <p className="font-mono text-xs text-[#f59e0b]">YOUR LINK</p>
          <p className="mt-2 break-all font-mono text-sm text-[#00ff9d]">{referralLink}</p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500">Format: /signup?ref=&lt;shortFingerprint&gt;</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={copyLink}><Copy className="mr-2 h-4 w-4" />{copied ? "Copied" : "Copy link"}</Button>
            <Button
              variant="outline"
              onClick={() => {
                if (navigator.share) navigator.share({ title: "Join SKYCOIN4444", url: referralLink });
                else copyLink();
              }}
            >
              <Share2 className="mr-2 h-4 w-4" /> Share
            </Button>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            Bonus pays after the referred PGP user completes a daily quest, Charity Wager, or Super Shop order.
            Self-referrals are blocked. Payouts are idempotent and drawn from the {dash.data?.poolTotal.toLocaleString() ?? "250,000"} community rewards pool.
          </p>
        </section>

        <section className="grid gap-3 md:grid-cols-4">
          {[
            ["Referred", dash.data?.referredCount ?? 0],
            ["Qualified", dash.data?.qualifiedCount ?? 0],
            ["Pending", dash.data?.pendingCount ?? 0],
            ["Earned SKY444T", dash.data?.earnedSky444t ?? 0],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-white/10 p-4">
              <p className="text-xs text-zinc-500">{label}</p>
              <p className="mt-1 text-3xl font-black text-[#00ff9d]">{value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-white/10 p-5">
          <h2 className="font-semibold">Affiliate commission</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Referrers earn a 5% SKY444T commission on referred Super Shop, Sky School Pro, and HOPE AI credit spends.
            Commission is recorded in the economy ledger and capped so platform net margin stays positive.
          </p>
          <p className="mt-2 font-mono text-xs text-[#f59e0b]">
            Community pool remaining: {dash.data?.poolRemaining?.toLocaleString() ?? "—"} SKY444T sandbox credits
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 p-5">
          <h2 className="mb-3 font-semibold">Referral roster</h2>
          {(dash.data?.referrals ?? []).length === 0 && <p className="text-sm text-zinc-500">No referred PGP signups yet.</p>}
          <div className="space-y-2">
            {(dash.data?.referrals ?? []).map((row) => (
              <div key={row.userId} className="flex justify-between rounded-lg border border-white/5 px-3 py-2 text-sm">
                <span>{row.handle || `user-${row.userId}`}</span>
                <span className="font-mono text-xs text-zinc-400">{row.bonusPaidAt ? `qualified · ${row.qualifyingAction}` : "pending first action"}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
