import { useEffect, useState } from "react";
import { Gift, Zap } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TIP_GIFT_BADGES, TIP_QUICK_AMOUNTS, UNIVERSAL_TIP_DISCLAIMER, type TipGiftBadge, type TipSurface } from "@shared/universal-tips";
import { getLoginUrl } from "@/const";
import { useModalLock } from "@/lib/modalLock";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { MemePaymentPanel } from "@/components/MemePaymentPanel";
import { celebrate } from "@/lib/celebrationFx";

export function TipModal({
  open,
  onOpenChange,
  recipientId,
  recipientName,
  surface,
  targetId,
  onTipped,
  initialAmount = 5,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipientId: number;
  recipientName: string;
  surface: TipSurface;
  targetId?: string;
  onTipped?: () => void;
  initialAmount?: number;
}) {
  const { isAuthenticated } = useAuth();
  useModalLock(open);
  const [amount, setAmount] = useState<number>(initialAmount);
  const [custom, setCustom] = useState("");
  const [gift, setGift] = useState<TipGiftBadge | "">("");
  const [note, setNote] = useState("");
  const [memeCoin, setMemeCoin] = useState<"doge" | "trump" | "">("");
  const [memeUsd, setMemeUsd] = useState("5");
  const [memePayId, setMemePayId] = useState<string | null>(null);
  const memeOptions = trpc.memeCoins.paymentOptions.useQuery();
  const memeTip = trpc.memeCoins.createTip.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else setMemePayId(result.payment.publicId);
    },
  });
  const send = trpc.universalTips.send.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(`Tipped ${result.split.amount} SKY444T · ${result.split.recipient} to recipient`);
      celebrate("tip");
      onOpenChange(false);
      onTipped?.();
    },
    onError: (error) => toast.error(error.message),
  });
  const credits = trpc.universalTips.ensureCredits.useMutation();

  useEffect(() => {
    if (!open) return;
    setAmount(initialAmount);
    setCustom("");
  }, [open, initialAmount]);

  const chosen = custom ? Number(custom) : amount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[90] max-h-[85vh] overflow-y-auto border-[#00ff9d]/20 bg-[#07090d] text-white sm:max-w-md" data-testid="tip-modal">
        <DialogHeader>
          <DialogTitle className="font-mono text-[#00ff9d]">Tip {recipientName}</DialogTitle>
        </DialogHeader>
        <p className="text-xs leading-5 text-zinc-400">{UNIVERSAL_TIP_DISCLAIMER}</p>
        <p className="font-mono text-[11px] text-[#f59e0b]">85% recipient / 10% platform / 5% Charity Impact</p>
        <RoundUpToggle amount={chosen || 5} compact />
        <div className="flex flex-wrap gap-2">
          {TIP_QUICK_AMOUNTS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => { setAmount(value); setCustom(""); }}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs ${chosen === value && !custom ? "border-[#00ff9d] text-[#00ff9d]" : "border-white/10 text-zinc-300"}`}
            >
              {value}
            </button>
          ))}
        </div>
        <Input
          value={custom}
          onChange={(event) => setCustom(event.target.value.replace(/[^\d]/g, ""))}
          placeholder="Custom SKY444T"
          className="border-white/10 bg-white/5 text-white"
        />
        <div className="flex flex-wrap gap-2">
          {TIP_GIFT_BADGES.map((badge) => (
            <button
              key={badge}
              type="button"
              onClick={() => setGift((current) => current === badge ? "" : badge)}
              className={`rounded-full border px-3 py-1 text-xs ${gift === badge ? "border-[#f59e0b] text-[#f59e0b]" : "border-white/10 text-zinc-300"}`}
            >
              {badge}
            </button>
          ))}
        </div>
        <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note" className="border-white/10 bg-white/5 text-white" />
        {!isAuthenticated ? (
          <a href={getLoginUrl()}><Button className="w-full">Sign in with PGP to tip</Button></a>
        ) : (
          <Button
            className="w-full bg-[#00ff9d] text-[#07090d] hover:bg-[#00ff9d]/90"
            disabled={send.isPending || !Number.isInteger(chosen) || chosen < 1}
            onClick={async () => {
              await credits.mutateAsync();
              send.mutate({
                recipientId,
                amount: chosen,
                surface,
                targetId,
                giftBadge: gift || undefined,
                note: note || undefined,
              });
            }}
          >
            {send.isPending ? "Sending…" : `Send ${chosen || 0} SKY444T`}
          </Button>
        )}
        {(memeOptions.data?.doge || memeOptions.data?.trump) && isAuthenticated ? (
          <div className="space-y-2 rounded-xl border border-white/10 p-3">
            <p className="text-xs text-zinc-400">Optional DOGE or TRUMP tip. Locked quote, QR, and on-chain confirmation. Not an investment.</p>
            <div className="flex flex-wrap gap-2">
              {memeOptions.data?.doge ? <button type="button" onClick={() => setMemeCoin("doge")} className={`rounded-md border px-3 py-1 text-xs ${memeCoin === "doge" ? "border-amber-300 text-amber-200" : "border-white/10"}`}>DOGE</button> : null}
              {memeOptions.data?.trump ? <button type="button" onClick={() => setMemeCoin("trump")} className={`rounded-md border px-3 py-1 text-xs ${memeCoin === "trump" ? "border-amber-300 text-amber-200" : "border-white/10"}`}>TRUMP</button> : null}
            </div>
            {memeCoin ? (
              <>
                <Input value={memeUsd} onChange={(event) => setMemeUsd(event.target.value.replace(/[^\d.]/g, ""))} placeholder="USD amount" className="border-white/10 bg-white/5 text-white" />
                <Button variant="outline" className="w-full" disabled={memeTip.isPending} onClick={() => memeTip.mutate({ coin: memeCoin, usdCents: Math.max(50, Math.round(Number(memeUsd) * 100) || 500), recipientId })}>
                  Lock {memeCoin.toUpperCase()} tip quote
                </Button>
              </>
            ) : null}
            {memePayId ? <MemePaymentPanel publicId={memePayId} /> : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function TipButton({
  recipientId,
  recipientName,
  surface,
  targetId,
  compact = false,
}: {
  recipientId: number;
  recipientName: string;
  surface: TipSurface;
  targetId?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!recipientId) return null;
  return (
    <>
      <button
        type="button"
        data-testid="tip-button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#f59e0b] hover:bg-[#f59e0b]/10 ${compact ? "" : ""}`}
        aria-label={`Tip ${recipientName} with SKY444T`}
      >
        {surface.startsWith("live") ? <Gift className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
        <span>Tip</span>
      </button>
      <TipModal
        open={open}
        onOpenChange={setOpen}
        recipientId={recipientId}
        recipientName={recipientName}
        surface={surface}
        targetId={targetId}
      />
    </>
  );
}

export function LiveTipBanner({ streamId }: { streamId: string }) {
  const live = trpc.universalTips.liveBanner.useQuery(
    { streamId, sinceId: 0 },
    { refetchInterval: 2500, enabled: Boolean(streamId) },
  );
  const latest = live.data?.[0];
  if (!latest) return null;
  return (
    <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 animate-pulse rounded-xl border border-[#f59e0b]/40 bg-black/70 px-3 py-2 text-sm text-[#f59e0b]" data-testid="live-tip-banner">
      Tip · {latest.amount} SKY444T{latest.giftBadge ? ` · ${latest.giftBadge}` : ""} landed on this stream
    </div>
  );
}
