import { Link } from "wouter";
import { Gift, Timer } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { getOrCreateDeviceId } from "@/lib/deviceId";
import { CHEST_REQUIRED_CLAIMS, SPRINT82_DISCLAIMER } from "@shared/sprint82";

export default function Chests() {
  const { user } = useAuth();
  const mine = trpc.chests.mine.useQuery(undefined, { enabled: Boolean(user), refetchInterval: 5000 });
  const create = trpc.chests.create.useMutation({
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.message);
      toast.success("Co-op mystery chest link created. Two friends must tap it before the timer ends.");
      void mine.refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-28 text-white">
      <section aria-label="Co-op mystery chest links" className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <header>
          <p className="font-mono text-xs tracking-[0.25em] text-fuchsia-300">10-MINUTE FRIEND MAGNET</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Co-op Mystery Chests</h1>
          <p className="mt-2 text-sm text-white/60">
            Generate a chest link. When two friends tap and claim it before the countdown expires, all {CHEST_REQUIRED_CLAIMS} participants unlock bonus SKY444T and Charity Impact points.
          </p>
          <p className="mt-2 text-xs text-zinc-500">{SPRINT82_DISCLAIMER}</p>
        </header>
        <button
          type="button"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-fuchsia-400 font-semibold text-slate-950"
          onClick={() => {
            if (!user) {
              window.location.href = getLoginUrl();
              return;
            }
            create.mutate({ deviceId: getOrCreateDeviceId() });
          }}
        >
          <Gift className="h-4 w-4" /> Generate co-op chest link
        </button>
        <div className="space-y-3">
          {(mine.data ?? []).map((chest) => (
            <Link key={chest.code} href={chest.path}>
              <div className="rounded-2xl border border-white/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-sm text-cyan-200">/chests/{chest.code}</p>
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-400"><Timer className="h-3.5 w-3.5" /> {Math.ceil(chest.remainingMs / 1000)}s</span>
                </div>
                <p className="mt-2 text-xs text-zinc-400">{chest.claimCount}/{chest.requiredClaims} claimed · {chest.status}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
