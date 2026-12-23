import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

const OPTIONS = [
  { id: "off", label: "Off" },
  { id: "plus10", label: "+10%" },
  { id: "plus25", label: "+25%" },
] as const;

export function RoundUpToggle({ amount, compact = false }: { amount?: number; compact?: boolean }) {
  const { isAuthenticated } = useAuth();
  const profile = trpc.charity.getKarmaProfile.useQuery(undefined, { enabled: isAuthenticated });
  const preview = trpc.charity.previewRoundUp.useQuery(
    { amount: Math.max(1, amount ?? 10) },
    { enabled: Boolean(amount && amount > 0) },
  );
  const setPref = trpc.charity.setRoundUpPreference.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Round-Up set to ${result.profile.roundUpPreference === "off" ? "off" : result.profile.roundUpPreference === "plus10" ? "+10%" : "+25%"}`);
        profile.refetch();
        preview.refetch();
      }
    },
    onError: (error) => toast.error(error.message),
  });
  const current = profile.data?.roundUpPreference ?? "off";

  return (
    <div className={`rounded-2xl border border-emerald-400/20 bg-emerald-400/5 ${compact ? "p-2" : "p-4"}`} data-testid="round-up-toggle">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-emerald-300">ROUND-UP FOR CHARITY</p>
          {!compact && <p className="mt-1 text-xs text-zinc-400">Eligible spends add a sandbox charity extra and award 2x Good Karma.</p>}
        </div>
        <div className="flex gap-1">
          {OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={!isAuthenticated || setPref.isPending}
              onClick={() => {
                if (!isAuthenticated) {
                  window.location.href = getLoginUrl();
                  return;
                }
                setPref.mutate({ preference: option.id });
              }}
              className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${current === option.id ? "bg-emerald-400 text-[#07090d]" : "border border-white/10 text-zinc-300"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {amount && amount > 0 && (
        <p className="mt-2 font-mono text-[11px] text-amber-200">
          Live extra: +{preview.data?.extra ?? 0} SKY444T · {preview.data?.karmaMultiplier ?? 1}x karma
        </p>
      )}
    </div>
  );
}
