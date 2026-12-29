import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { MessageCircle, Plus, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { REEL_TIP_EXPLOSIONS } from "@shared/hangouts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VipClubCard } from "@/components/VipClubCard";
import { ZapButton } from "@/components/ZapButton";
import { celebrate } from "@/lib/celebrationFx";

function requestId() {
  return `reel-tip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Reels() {
  const { isAuthenticated } = useAuth();
  const feed = trpc.skyReels.feed.useQuery(undefined, { retry: false });
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [burst, setBurst] = useState(false);
  const [comment, setComment] = useState("");
  const touchY = useRef<number | null>(null);
  const reels = feed.data?.reels ?? [];
  const reel = reels[index];
  const comments = trpc.skyReels.comments.useQuery({ reelId: reel?.id ?? "" }, { enabled: Boolean(reel?.id), retry: false });
  const utils = trpc.useUtils();
  const tip = trpc.skyReels.tipExplosion.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setBurst(true);
        window.setTimeout(() => setBurst(false), 900);
        toast.success(`Tip Explosion ${result.split.amount} · 85/10/5`);
        celebrate("tip");
      }
      void utils.skyReels.feed.invalidate();
    },
  });
  const addComment = trpc.skyReels.addComment.useMutation({
    onSuccess: () => {
      setComment("");
      if (reel) void utils.skyReels.comments.invalidate({ reelId: reel.id });
    },
  });

  const go = useCallback((delta: number) => {
    setIndex((current) => {
      if (!reels.length) return 0;
      return Math.min(reels.length - 1, Math.max(0, current + delta));
    });
  }, [reels.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown") go(1);
      if (event.key === "ArrowUp") go(-1);
    };
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 24) return;
      go(event.deltaY > 0 ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [go]);

  if (feed.isLoading) {
    return <div className="flex min-h-[70vh] items-center justify-center text-sm text-zinc-400">Loading SkyReels…</div>;
  }

  if (!reel) {
    return (
      <div className="p-8 text-center" data-testid="reels-empty">
        <p>No SkyReels published yet.</p>
        <Link href="/create-reel" className="text-[#00ff9d]">Create a reel</Link>
      </div>
    );
  }

  return (
    <div
      className="page-shell-safe relative mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-lg flex-col overflow-hidden bg-black"
      data-testid="skyreels-stage"
      onTouchStart={(event) => { touchY.current = event.touches[0]?.clientY ?? null; }}
      onTouchEnd={(event) => {
        if (touchY.current == null) return;
        const delta = (event.changedTouches[0]?.clientY ?? touchY.current) - touchY.current;
        if (delta < -40) go(1);
        if (delta > 40) go(-1);
        touchY.current = null;
      }}
    >
      <h1 className="sr-only">SkyReels</h1>
      <div className="relative min-h-[70dvh] flex-1" style={{ background: reel.poster }}>
        <video
          key={reel.id}
          className="absolute inset-0 h-full w-full object-cover"
          src={reel.videoUrl}
          muted={muted}
          loop
          playsInline
          autoPlay
          onError={(event) => { (event.currentTarget as HTMLVideoElement).style.display = "none"; }}
        />
        {burst && (
          <div className="pointer-events-none absolute inset-0 z-20" data-testid="tip-explosion" aria-hidden="true">
            {Array.from({ length: 18 }).map((_, particle) => (
              <span
                key={particle}
                className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-[#00ff9d] shadow-[0_0_12px_#00ff9d]"
                style={{
                  transform: `translate(${Math.cos(particle) * 90}px, ${Math.sin(particle * 1.7) * 120}px)`,
                  opacity: 0.9,
                }}
              />
            ))}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/70 to-transparent p-4 pb-24 md:pb-6">
          <p className="font-mono text-[11px] text-[#00ff9d]">@{reel.creatorName}</p>
          <p className="mt-1 text-sm text-white">{reel.caption}</p>
          <p className="mt-1 font-mono text-[11px] text-amber-200" data-testid="reel-tip-counter">Live tips {reel.tipTotal} SKY444T</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {REEL_TIP_EXPLOSIONS.map((amount) => (
              <Button
                key={amount}
                size="sm"
                disabled={!isAuthenticated}
                data-testid={`tip-explosion-${amount}`}
                onClick={() => tip.mutate({ reelId: reel.id, amount, clientRequestId: requestId() })}
              >
                Tip {amount}
              </Button>
            ))}
            <ZapButton toUserId={typeof reel.creatorId === "number" ? reel.creatorId : null} targetType="video" targetId={reel.id} compact />
            <Button size="sm" variant="outline" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Unmute reel" : "Mute reel"}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-zinc-400">85% creator · 10% platform · 5% charity. SKY444T is a $0 Sepolia credit modeled at $0.44.</p>
        </div>
        <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
          <Link href="/create-reel"><Button size="sm" variant="outline"><Plus className="h-4 w-4" /></Button></Link>
          <span className="rounded-full bg-black/50 px-2 py-1 text-center font-mono text-[10px]">{index + 1}/{reels.length}</span>
        </div>
      </div>
      <section className="space-y-2 border-t border-white/10 bg-[#07090d] p-3" aria-labelledby="reel-comments-heading">
        <h2 id="reel-comments-heading" className="flex items-center gap-2 font-mono text-xs text-[#00ff9d]"><MessageCircle className="h-3 w-3" /> COMMENTS</h2>
        <ul className="max-h-24 space-y-1 overflow-y-auto text-xs text-zinc-300">
          {(comments.data ?? []).map((row) => <li key={row.id}><span className="text-[#00ff9d]">{row.displayName}</span> {/community bot/i.test(row.displayName) ? <span className="ml-1 rounded-full border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">community bot</span> : null} {row.body}</li>)}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!reel) return;
            addComment.mutate({ reelId: reel.id, body: comment });
          }}
        >
          <Input aria-label="Reel comment" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a comment" />
          <Button type="submit" disabled={!isAuthenticated}>Post</Button>
        </form>
        <VipClubCard creatorId={reel.creatorId} />
      </section>
    </div>
  );
}
