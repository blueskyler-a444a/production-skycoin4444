import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { validateVideoSubmission } from "@shared/ecosystem-impact";
import { Radio, Upload, Play, Users } from "lucide-react";
import { LiveTipBanner, TipButton } from "@/components/TipButton";
import { TipGoalBar } from "@/components/TipGoalBar";
import { TipGoalCreator } from "@/components/TipGoalCreator";

function CreatorEconomyPanel() {
  const { isAuthenticated } = useAuth();
  const ledger = trpc.economyProfitability.creatorLedger.useQuery();
  const offer = trpc.economyProfitability.creatorOffer.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Creator sandbox offer recorded.");
        ledger.refetch();
      }
    },
  });
  const sandbox = ledger.data?.financialSandboxEnabled ?? false;
  return (
    <div className="rounded-2xl border border-white/10 p-4">
      <h2 className="font-semibold">Creator earnings ledger</h2>
      <p className="mt-1 text-xs text-white/45">Transparent 85/10/5 split. Premium streams and VOD stay gated until sandbox checkout is enabled.</p>
      <p className="mt-2 font-mono text-xs text-cyan-200">Creator {ledger.data?.totals.creator ?? 0} · platform {ledger.data?.totals.platform ?? 0} · charity {ledger.data?.totals.charity ?? 0}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(ledger.data?.offers ?? []).map((item) => (
          <Button key={item.id} size="sm" variant="outline" disabled={!sandbox || !isAuthenticated || offer.isPending} onClick={() => offer.mutate({ creatorId: 1, offerId: item.id })}>
            {item.label}
          </Button>
        ))}
      </div>
      {!sandbox && <p className="mt-2 text-xs text-amber-300">Creator monetization stays fail-closed while ENABLE_FINANCIAL_FEATURES is false.</p>}
    </div>
  );
}

export default function VideoLiveHub() {
  const { isAuthenticated } = useAuth();
  const [tab, setTab] = useState<"gallery" | "upload" | "live">("gallery");
  const [form, setForm] = useState({ title: "", description: "", category: "community", videoUrl: "", thumbnailUrl: "" });
  const [activeVideo, setActiveVideo] = useState<any | null>(null);
  const [activeStream, setActiveStream] = useState<any | null>(null);
  const [chatText, setChatText] = useState("");
  const videos = trpc.video.getVideos.useQuery({ limit: 24 });
  const live = trpc.stream.live.useQuery();
  const chat = trpc.stream.chat.useQuery({ streamId: activeStream?.id ?? 0, limit: 50 }, { enabled: !!activeStream?.id, refetchInterval: 4000 });
  const submitVideo = trpc.ecosystemPillars.submitVideo.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Video submitted");
        videos.refetch();
        setForm({ title: "", description: "", category: "community", videoUrl: "", thumbnailUrl: "" });
        setTab("gallery");
      }
    },
  });
  const sendChat = trpc.stream.sendChat.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message ?? "Could not save your chat message.");
        return;
      }
      setChatText("");
      void chat.refetch();
    },
    onError: () => toast.error("Could not save your chat message. Try again."),
  });
  const participate = trpc.ecosystemPillars.award.useMutation();

  const gallery = videos.data ?? [];
  const streams = live.data ?? [];
  const validation = useMemo(() => validateVideoSubmission(form), [form]);

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden pb-24 text-white">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-cyan-400">VIDEO & STORED ROOMS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Upload, watch, and open stored rooms</h1>
          <p className="mt-2 text-sm leading-6 text-white/50">Uploads use HTTPS validation. Rooms show persisted stream records only. Live ingest is unpublished.</p>
          <p className="mt-2 text-xs leading-5 text-cyan-200/80">Creator subscriptions and tips split 85% creator / 10% platform / 5% charity. Premium VOD and streams stay gated. Modeled allocations are listed on the creator ledger. SKY444T is a $0-value Sepolia test token with no fiat cash-out.</p>
        </div>
        <Sky444tTreasuryBanner compact />
        <CreatorEconomyPanel />
        <TipGoalCreator />
        <div className="flex gap-2">
          {(["gallery", "upload", "live"] as const).map((id) => (
            <button key={id} onClick={() => setTab(id)} className={`rounded-full px-4 py-1.5 text-sm capitalize ${tab === id ? "bg-cyan-500/20 text-cyan-200" : "bg-white/5 text-white/50"}`}>{id}</button>
          ))}
        </div>

        {tab === "gallery" && (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
              {activeVideo ? (
                <div>
                  <video className="aspect-video w-full rounded-xl bg-black" src={activeVideo.mediaUrl} controls poster={activeVideo.thumbnailUrl || undefined} />
                  <h2 className="mt-3 text-lg font-semibold">{activeVideo.content?.split("\n")[0] || "Video"}</h2>
                  <p className="text-xs text-white/40">{activeVideo.viewCount || 0} views · {activeVideo.likeCount || 0} reactions</p>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl bg-white/5 text-white/40">Select a video to play</div>
              )}
            </div>
            <div className="space-y-3">
              {videos.isLoading ? <p className="text-sm text-white/40">Loading gallery…</p> : videos.isError ? (
                <div className="rounded-2xl border border-amber-500/30 p-6 text-sm text-amber-200">The video gallery could not load. Retry shortly.</div>
              ) : gallery.length === 0 ? (
                <div className="rounded-2xl border border-white/10 p-6 text-sm text-white/50">No public videos yet. Upload the first one.</div>
              ) : gallery.map((video: any) => (
                <button key={video.id} onClick={() => setActiveVideo(video)} className="flex w-full items-center gap-3 rounded-xl border border-white/10 p-3 text-left hover:border-cyan-400/40">
                  <Play className="h-4 w-4 text-cyan-300" />
                  <div>
                    <p className="text-sm font-medium">{video.content?.split("\n")[0] || "Untitled video"}</p>
                    <p className="text-xs text-white/40">{video.viewCount || 0} views</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "upload" && (
          <div className="max-w-xl space-y-3 rounded-2xl border border-white/10 p-5">
            {!isAuthenticated ? (
              <p className="text-sm text-white/60">Sign in with PGP to upload. <Link href="/login" className="text-cyan-300 underline">Open login</Link></p>
            ) : (
              <>
                <Input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <Textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                <Input placeholder="HTTPS video URL (.mp4/.webm or supported host)" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
                <Input placeholder="Optional HTTPS thumbnail URL" value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })} />
                {!validation.ok && form.videoUrl && <p className="text-xs text-amber-300">{validation.error}</p>}
                <Button disabled={!validation.ok || submitVideo.isPending} onClick={() => submitVideo.mutate(form)}>
                  <Upload className="mr-2 h-4 w-4" /> Submit video
                </Button>
              </>
            )}
          </div>
        )}

        {tab === "live" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-3">
              {live.isLoading ? <div className="rounded-2xl border border-white/10 p-6 text-sm text-white/50">Loading stored rooms…</div> : live.isError ? <div className="rounded-2xl border border-amber-400/30 p-6 text-sm text-amber-200">Stored rooms could not load.</div> : streams.length === 0 ? <div className="rounded-2xl border border-white/10 p-6 text-sm text-white/50">No stored stream records are published right now.</div> : streams.map((stream: any) => (
                <button key={stream.id} onClick={() => { setActiveStream(stream); if (isAuthenticated) participate.mutate({ reason: "liveParticipate", ref: String(stream.id) }); }} className="w-full rounded-xl border border-white/10 p-4 text-left hover:border-red-400/40">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-slate-600 text-white">Stored record</Badge>
                    <span className="font-medium">{stream.title}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-white/40"><Users className="h-3 w-3" /> {stream.viewerCount || 0} stored viewers</p>
                </button>
              ))}
            </div>
            <div className="rounded-2xl border border-white/10 p-4">
              {activeStream ? (
                <>
                  <div className="mb-3 flex items-center gap-2"><Radio className="h-4 w-4 text-red-400" /><span className="font-semibold">{activeStream.title}</span></div>
                  <div className="relative mb-4 flex aspect-video items-center justify-center rounded-xl bg-black/50 text-white/40">
                    <LiveTipBanner streamId={String(activeStream.id)} />
                    {activeStream.hlsUrl ? <video className="h-full w-full" src={activeStream.hlsUrl} controls /> : "Stream preview — waiting for a published playback URL"}
                  </div>
                  <div className="mb-3">
                    <TipButton recipientId={activeStream.streamerId} recipientName={activeStream.title || "Streamer"} surface="live-stream" targetId={String(activeStream.id)} />
                  </div>
                  <div className="mb-3"><TipGoalBar creatorId={activeStream.streamerId} /></div>
                  <div className="mb-3 max-h-48 space-y-2 overflow-y-auto text-sm">
                    {(chat.data ?? []).length === 0 ? <p className="text-white/40">No chat messages yet.</p> : (chat.data ?? []).map((msg: any) => (
                      <p key={msg.id} className="flex items-center gap-2"><span className="text-cyan-300">{msg.userId}</span> {msg.message}<TipButton recipientId={msg.userId} recipientName={`user ${msg.userId}`} surface="live-chat" targetId={String(activeStream.id)} compact /></p>
                    ))}
                  </div>
                  {isAuthenticated ? (
                    <div className="flex gap-2">
                      <Input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Room chat" />
                      <Button onClick={() => sendChat.mutate({ streamId: activeStream.id, message: chatText })} disabled={!chatText.trim()}>Send</Button>
                    </div>
                  ) : <p className="text-sm text-white/50"> <Link href="/login" className="text-cyan-300 underline">Sign in</Link> to chat.</p>}
                </>
              ) : <p className="text-sm text-white/40">Select a stored room.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
