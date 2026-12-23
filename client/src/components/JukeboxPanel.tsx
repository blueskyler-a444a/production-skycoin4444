import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { JUKEBOX_BUMP_TIP, JUKEBOX_QUEUE_TIP } from "@shared/hangouts";

function requestId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function JukeboxPanel({ roomId }: { roomId: number }) {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const state = trpc.jukebox.state.useQuery({ roomId }, { refetchInterval: 4000, retry: false });
  const upvote = trpc.jukebox.upvote.useMutation({ onSuccess: () => utils.jukebox.state.invalidate({ roomId }) });
  const tipQueue = trpc.jukebox.tipQueue.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Track queued with a sandbox SKY444T tip.");
      void utils.jukebox.state.invalidate({ roomId });
    },
  });
  const bump = trpc.jukebox.bump.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Bumped to next.");
      void utils.jukebox.state.invalidate({ roomId });
    },
  });
  const boost = trpc.jukebox.boost.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      void utils.jukebox.state.invalidate({ roomId });
    },
  });
  const [title, setTitle] = useState("");
  const [mediaUrl, setMediaUrl] = useState("https://www.youtube.com/watch?v=jfKfPfyJRdk");
  const data = state.data && "nowPlaying" in state.data ? state.data : null;
  const playing = data?.nowPlaying;
  const youtubeId = playing?.mediaUrl?.includes("youtube.com")
    ? new URL(playing.mediaUrl).searchParams.get("v")
    : null;

  return (
    <section className="cyber-card space-y-3 p-4" aria-labelledby="jukebox-heading" data-testid="jukebox-panel">
      <div className="flex items-center justify-between gap-2">
        <h2 id="jukebox-heading" className="font-mono text-sm tracking-[0.18em] text-[#00ff9d]">WATCH-TOGETHER JUKEBOX</h2>
        <span className="font-mono text-[10px] text-zinc-500">
          {data?.splitMode === "charity" ? "90/10 charity split" : "85/10/5 split"}
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
        {youtubeId ? (
          <iframe
            title={playing?.title || "Now playing"}
            className="aspect-video w-full"
            src={`https://www.youtube.com/embed/${youtubeId}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          />
        ) : (
          <div className="flex aspect-video items-center justify-center bg-gradient-to-br from-emerald-900/40 to-black p-4 text-center">
            <div>
              <p className="font-mono text-xs text-[#00ff9d]">NOW PLAYING</p>
              <p className="mt-1 text-sm text-white">{playing?.title || "Lounge lo-fi pad"}</p>
              <p className="mt-1 text-[11px] text-zinc-400">Muted-by-default lo-fi stream. Tip to queue the next track.</p>
            </div>
          </div>
        )}
      </div>
      <ol className="space-y-2" aria-label="Up next queue">
        {(data?.queue ?? []).map((item, index) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2">
            <div>
              <p className="text-sm text-white">{index + 1}. {item.title}</p>
              <p className="font-mono text-[10px] text-zinc-500">score {item.score} · boost {item.boostSky444t} · votes {item.upvotes}</p>
            </div>
            <div className="flex flex-wrap gap-1">
              <Button size="sm" variant="outline" disabled={!isAuthenticated} onClick={() => upvote.mutate({ itemId: item.id })}>Upvote</Button>
              <Button size="sm" variant="outline" disabled={!isAuthenticated} onClick={() => boost.mutate({ itemId: item.id, amount: 5, clientRequestId: requestId("boost") })}>Boost 5</Button>
              <Button size="sm" disabled={!isAuthenticated} onClick={() => bump.mutate({ itemId: item.id, clientRequestId: requestId("bump") })}>
                Bump {JUKEBOX_BUMP_TIP}
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <form
        className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isAuthenticated) { toast.error("Sign in to tip the jukebox"); return; }
          tipQueue.mutate({ roomId, title, mediaUrl, amount: JUKEBOX_QUEUE_TIP, clientRequestId: requestId("queue") });
        }}
      >
        <Input aria-label="Track title" placeholder="Track title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <Input aria-label="Track URL" placeholder="https://youtu.be/…" value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} />
        <Button type="submit" disabled={!isAuthenticated || tipQueue.isPending}>Tip {JUKEBOX_QUEUE_TIP} to Queue</Button>
      </form>
      <p className="text-[11px] text-zinc-500">SKY444T is a $0 Sepolia testnet utility credit modeled at $0.44. Queue tips are sandbox-only.</p>
    </section>
  );
}
