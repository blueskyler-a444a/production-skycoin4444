import { useEffect, useMemo, useState } from "react";
import { useRoute } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { getOrCreateDeviceId } from "@/lib/deviceId";
import { SPRINT82_DISCLAIMER } from "@shared/sprint82";

export default function ChestClaim() {
  const [, params] = useRoute("/chests/:code");
  const code = (params?.code ?? "").toUpperCase();
  const { user } = useAuth();
  const chest = trpc.chests.get.useQuery({ code }, { enabled: code.length >= 4, refetchInterval: 1000 });
  const [burst, setBurst] = useState(false);
  const claim = trpc.chests.claim.useMutation({
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.message);
      if (result.chest.status === "opened") setBurst(true);
      toast.success(result.chest.status === "opened" ? "Chest cracked open." : "Claim recorded. Waiting for friends.");
      void chest.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const remaining = chest.data?.remainingMs ?? 0;
  const clock = useMemo(() => {
    const total = Math.ceil(remaining / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, [remaining]);

  useEffect(() => {
    if (chest.data?.status === "opened") setBurst(true);
  }, [chest.data?.status]);

  return (
    <div className="cyber-shell relative min-h-screen overflow-x-hidden pb-28 text-white">
      {burst ? <div className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_center,rgba(0,255,157,0.28),transparent_55%)]" aria-hidden="true" /> : null}
      <section aria-label="Claim co-op mystery chest" className="container mx-auto max-w-xl space-y-6 px-4 py-10">
        <p className="font-mono text-xs tracking-[0.25em] text-fuchsia-300">CO-OP CHEST {code}</p>
        <h1 className="text-3xl font-black">Mystery Chest Link</h1>
        <p className="text-sm text-white/60">Two friends must claim this link with you before the timer hits zero. Duplicate user, device, or network claims are rejected.</p>
        <div className="rounded-3xl border border-cyan-300/30 bg-black/40 p-6 text-center">
          <p className="font-mono text-5xl font-black text-cyan-200">{chest.data ? clock : "--:--"}</p>
          <p className="mt-2 text-sm text-zinc-400">{chest.data ? `${chest.data.claimCount}/${chest.data.requiredClaims} claimed · ${chest.data.status}` : "Loading chest…"}</p>
          {burst ? <p className="mt-4 text-lg font-bold text-[#00ff9d]">Cyber-noir crack: chest opened.</p> : null}
        </div>
        <button
          type="button"
          className="h-12 w-full rounded-2xl bg-[#00ff9d] font-semibold text-slate-950"
          onClick={() => {
            if (!user) {
              window.location.href = `${getLoginUrl()}?next=${encodeURIComponent(`/chests/${code}`)}`;
              return;
            }
            claim.mutate({ code, deviceId: getOrCreateDeviceId() });
          }}
        >
          Tap and claim
        </button>
        <ul className="space-y-2 text-sm text-zinc-300">
          {(chest.data?.claims ?? []).map((row) => <li key={row.userId} className="rounded-xl border border-white/10 px-3 py-2">{row.handle} claimed</li>)}
        </ul>
        <p className="text-xs text-zinc-500">{SPRINT82_DISCLAIMER}</p>
      </section>
    </div>
  );
}
