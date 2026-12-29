import { useState } from "react";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ZAP_PRESETS } from "@shared/growth";
import { celebrate } from "@/lib/celebrationFx";

export function ZapButton({
  toUserId,
  targetType,
  targetId,
  compact = false,
}: {
  toUserId?: number | null;
  targetType: "board" | "social" | "video" | "tutor";
  targetId: string;
  compact?: boolean;
}) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("3");
  const zap = trpc.growthLoop.zap.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Zap sent · ${result.split.creator} creator / ${result.split.charity} charity / ${result.split.platform} platform`);
        celebrate("tip");
      }
      setOpen(false);
    },
    onError: (error) => toast.error(error.message || "Could not send zap"),
  });

  if (!isAuthenticated) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
        <Zap className="h-3 w-3" /> Sign in to zap
      </span>
    );
  }

  return (
    <div className="inline-flex flex-col gap-1">
      <button
        type="button"
        className={`inline-flex items-center gap-1 rounded-full border border-[#f59e0b]/40 px-2 py-0.5 font-mono text-[11px] text-[#f59e0b] hover:bg-[#f59e0b]/10 ${compact ? "" : "px-3 py-1"}`}
        onClick={() => setOpen((value) => !value)}
      >
        <Zap className="h-3 w-3" /> Zap
      </button>
      {open && (
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-black/70 p-2">
          {ZAP_PRESETS.map((amount) => (
            <Button
              key={amount}
              type="button"
              size="sm"
              variant="outline"
              disabled={zap.isPending}
              onClick={() => zap.mutate({ toUserId: toUserId ?? null, targetType, targetId, amount })}
            >
              {amount}
            </Button>
          ))}
          <input
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            className="w-14 rounded border border-white/10 bg-transparent px-1 py-0.5 font-mono text-xs"
            inputMode="numeric"
            aria-label="Custom zap amount"
          />
          <Button
            type="button"
            size="sm"
            disabled={zap.isPending}
            onClick={() => zap.mutate({ toUserId: toUserId ?? null, targetType, targetId, amount: Math.max(1, Math.floor(Number(custom) || 0)) })}
          >
            Send
          </Button>
          <p className="w-full font-mono text-[10px] text-zinc-500">90% creator · 5% charity · 5% platform · SKY444T sandbox</p>
        </div>
      )}
    </div>
  );
}
