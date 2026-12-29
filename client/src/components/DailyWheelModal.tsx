import { useMemo, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { DAILY_WHEEL_SLICES } from "@shared/habit-loops";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { celebrate } from "@/lib/celebrationFx";
import { useGuestPlay } from "@/hooks/useGuestPlay";

const SIZE = 280;
const RADIUS = 126;
const CENTER = SIZE / 2;

function slicePath(index: number, total: number) {
  const start = (index / total) * Math.PI * 2 - Math.PI / 2;
  const end = ((index + 1) / total) * Math.PI * 2 - Math.PI / 2;
  const x1 = CENTER + RADIUS * Math.cos(start);
  const y1 = CENTER + RADIUS * Math.sin(start);
  const x2 = CENTER + RADIUS * Math.cos(end);
  const y2 = CENTER + RADIUS * Math.sin(end);
  return `M ${CENTER} ${CENTER} L ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 0 1 ${x2} ${y2} Z`;
}

function labelPoint(index: number, total: number) {
  const angle = ((index + 0.5) / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: CENTER + 74 * Math.cos(angle),
    y: CENTER + 74 * Math.sin(angle),
  };
}

export function DailyWheelModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { isAuthenticated } = useAuth();
  const guest = useGuestPlay();
  const guestSpin = trpc.guestPlay.play.useMutation();
  const status = trpc.rewards.getDailyWheel.useQuery(undefined, { enabled: open });
  const utils = trpc.useUtils();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const spin = trpc.rewards.spinDailyWheel.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        setSpinning(false);
        return;
      }
      const slice = result.sliceIndex;
      const extra = 360 * 6 + (360 - (slice + 0.5) * (360 / DAILY_WHEEL_SLICES.length));
      setRotation((value) => value + extra);
      window.setTimeout(() => {
        setSpinning(false);
        toast.success(`Wheel landed on ${result.slice.label}`);
        celebrate("wheel");
        utils.rewards.getDailyWheel.invalidate();
        utils.rewards.getStreakChests.invalidate();
        utils.engagement.hud.invalidate();
      }, 4200);
    },
    onError: () => {
      setSpinning(false);
      toast.error("Sign in to spin the Daily Charity Wheel.");
    },
  });

  const slices = status.data?.slices ?? DAILY_WHEEL_SLICES.map((slice, index) => ({ ...slice, index }));
  const canSpin = Boolean(!spinning && (isAuthenticated ? status.data?.canSpin : guest.token));

  const lastLabel = useMemo(() => {
    const last = status.data?.lastSpin;
    if (!last) return "One free server-validated spin every UTC day.";
    const slice = DAILY_WHEEL_SLICES.find((item) => item.id === last.sliceId);
    return `Today's prize: ${slice?.label ?? last.sliceId}`;
  }, [status.data?.lastSpin]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(100vw-1.5rem,28rem)] overflow-x-hidden border-white/10 bg-[#07090d] text-white">
        <DialogHeader>
          <DialogTitle className="font-mono text-lg">Daily Charity Wheel</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-zinc-400">{lastLabel}</p>
        <div className="relative mx-auto mt-2" style={{ width: SIZE, maxWidth: "100%" }}>
          <div className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2 border-x-8 border-t-[14px] border-x-transparent border-t-amber-300" />
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="mx-auto block h-auto w-full max-w-[280px] transition-transform duration-[4000ms] ease-out"
            style={{ transform: `rotate(${rotation}deg)` }}
            data-testid="daily-charity-wheel"
          >
            {slices.map((slice, index) => {
              const point = labelPoint(index, slices.length);
              return (
                <g key={slice.id}>
                  <path d={slicePath(index, slices.length)} fill={slice.color} opacity={0.88} stroke="#07090d" strokeWidth="2" />
                  <text x={point.x} y={point.y} textAnchor="middle" fill="#07090d" fontSize="9" fontWeight="700">
                    {slice.label.replace(" SKY444T", "").replace("Charity ", "")}
                  </text>
                </g>
              );
            })}
            <circle cx={CENTER} cy={CENTER} r="22" fill="#07090d" stroke="#00ff9d" strokeWidth="3" />
          </svg>
        </div>
        <Button
          className="w-full bg-[#00ff9d] text-[#07090d] hover:bg-[#00ff9d]/90"
          disabled={!canSpin}
          onClick={() => {
            setSpinning(true);
            if (!isAuthenticated && guest.token) {
              guestSpin.mutate({ token: guest.token, game: "daily-wheel", wager: 0 }, {
                onSuccess: (result) => {
                  setSpinning(false);
                  if (!result.success) toast.error(result.message);
                  else {
                    toast.success(`Guest wheel paid ${result.payout} demo chips`);
                    celebrate("wheel");
                  }
                },
                onError: () => {
                  setSpinning(false);
                  toast.error("Guest wheel could not spin.");
                },
              });
              return;
            }
            spin.mutate();
          }}
          data-testid="spin-daily-wheel"
        >
          {spinning ? "Spinning…" : isAuthenticated ? (status.data?.canSpin ? "Spin today's free wheel" : "Come back after UTC midnight") : "Spin guest demo wheel"}
        </Button>
        <p className="text-[11px] leading-5 text-zinc-500">{status.data?.disclaimer}</p>
      </DialogContent>
    </Dialog>
  );
}

export function DailyWheelCard() {
  const [open, setOpen] = useState(false);
  const status = trpc.rewards.getDailyWheel.useQuery(undefined, { refetchInterval: 15000 });
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-amber-300/25 bg-[linear-gradient(180deg,rgba(245,158,11,0.12),transparent)] p-4 text-left"
        data-testid="daily-wheel-card"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">Daily habit loop</p>
        <h2 className="mt-1 text-lg font-black text-white">Daily Charity Wheel</h2>
        <p className="mt-1 text-xs text-zinc-400">
          {status.data?.canSpin === false ? "Today's free spin is already claimed." : "One free server-rolled spin every 24h."}
        </p>
      </button>
      <DailyWheelModal open={open} onOpenChange={setOpen} />
    </>
  );
}
