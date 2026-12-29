import { useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { Headphones, Mic, Radio, Users, Video } from "lucide-react";
import { toast } from "sonner";
import { HANGOUT_CATEGORIES, HANGOUT_REACTIONS, HANGOUT_TIP_AMOUNTS, LITTY_HANGOUT_HOUSE_RULE } from "@shared/hangouts";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JukeboxPanel } from "@/components/JukeboxPanel";
import { VipClubCard } from "@/components/VipClubCard";
import { useHangoutRtc } from "@/hooks/useHangoutRtc";
import { useLittyAgeGate } from "@/components/LittyLounge";
import { celebrate } from "@/lib/celebrationFx";

function requestId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Hangouts() {
  const [, params] = useRoute("/hangouts/:roomId");
  const roomId = params?.roomId ? Number(params.roomId) : null;
  if (roomId && Number.isFinite(roomId)) return <HangoutRoom roomId={roomId} />;
  return <HangoutHub />;
}

function HangoutHub() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [category, setCategory] = useState("All");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [createCategory, setCreateCategory] = useState<(typeof HANGOUT_CATEGORIES)[number]>("Chill");
  const rooms = trpc.hangouts.list.useQuery({ category }, { retry: false, refetchInterval: 5000 });
  const create = trpc.hangouts.create.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Hangout is live.");
        navigate(`/hangouts/${result.room.id}`);
      }
    },
  });

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-3 py-6 text-zinc-100 sm:px-4" data-testid="hangouts-hub">
      <header className="mx-auto max-w-5xl space-y-3" aria-labelledby="hangouts-heading">
        <p className="font-mono text-[11px] tracking-[0.28em] text-[#00ff9d]">DROP-IN HANGOUTS</p>
        <h1 id="hangouts-heading" className="text-3xl font-black">Voice and video rooms that stay alive</h1>
        <p className="max-w-2xl text-sm text-zinc-400">
          Join as a listener, raise a hand for a speaker seat, burst reactions, chat, and tip the host in SKY444T.
          Litty Lounge 21+ rooms stay age-gated. SKY444T is a $0 Sepolia testnet utility credit modeled at $0.44.
        </p>
        <nav aria-label="Hangout categories" className="flex flex-wrap gap-2">
          {["All", ...HANGOUT_CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              data-hawking-target={`hangout-${item}`}
              onClick={() => setCategory(item)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] ${category === item ? "border-[#00ff9d] text-[#00ff9d]" : "border-white/10 text-zinc-400"}`}
            >
              {item}
            </button>
          ))}
        </nav>
      </header>

      <section className="mx-auto mt-6 grid max-w-5xl gap-3 md:grid-cols-2" aria-label="Live hangout rooms">
        {(rooms.data?.rooms ?? []).map((room) => (
          <Link key={room.id} href={`/hangouts/${room.id}`}>
            <article className="cyber-card h-full p-4 hover:border-[#00ff9d]/40" data-testid={`hangout-card-${room.slug}`}>
              <p className="font-mono text-[11px] text-[#f59e0b]">{room.category}{room.ageGated ? " · 21+" : ""}</p>
              <h2 className="mt-1 text-lg font-bold">{room.title}</h2>
              <p className="mt-1 text-sm text-zinc-400">{room.topic}</p>
              <p className="mt-3 font-mono text-[11px] text-zinc-500">
                {room.speakerCount} speaking · {room.listenerCount} listening · host {room.hostName}
              </p>
            </article>
          </Link>
        ))}
      </section>

      <section className="mx-auto mt-6 max-w-5xl cyber-card space-y-3 p-4" aria-labelledby="create-hangout-heading">
        <h2 id="create-hangout-heading" className="font-mono text-sm tracking-[0.18em] text-[#00ff9d]">CREATE A ROOM</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input aria-label="Room title" placeholder="Room title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input aria-label="Room topic" placeholder="Topic" value={topic} onChange={(event) => setTopic(event.target.value)} />
        </div>
        <select
          aria-label="Room category"
          className="w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
          value={createCategory}
          onChange={(event) => setCreateCategory(event.target.value as (typeof HANGOUT_CATEGORIES)[number])}
        >
          {HANGOUT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <Button
          disabled={!isAuthenticated || create.isPending}
          onClick={() => create.mutate({ title, topic, category: createCategory })}
        >
          Go live
        </Button>
        {!isAuthenticated && <p className="text-xs text-zinc-500">Sign in with PGP to host a room. Guests can still browse.</p>}
      </section>
    </div>
  );
}

function HangoutRoom({ roomId }: { roomId: number }) {
  const { isAuthenticated, user } = useAuth();
  const ageGate = useLittyAgeGate();
  const utils = trpc.useUtils();
  const roomQuery = trpc.hangouts.get.useQuery({ roomId }, { retry: false, refetchInterval: 2500 });
  const join = trpc.hangouts.join.useMutation({ onSuccess: () => utils.hangouts.get.invalidate({ roomId }) });
  const raiseHand = trpc.hangouts.raiseHand.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success(result.promoted ? "You are on a speaker seat." : "Hand raised.");
      void utils.hangouts.get.invalidate({ roomId });
    },
  });
  const react = trpc.hangouts.react.useMutation({ onSuccess: () => utils.hangouts.get.invalidate({ roomId }) });
  const sendChat = trpc.hangouts.sendChat.useMutation({ onSuccess: () => utils.hangouts.get.invalidate({ roomId }) });
  const tip = trpc.hangouts.tip.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success(`Tipped ${result.split.amount} SKY444T · 85/10/5`);
        celebrate("tip");
      }
      void utils.hangouts.get.invalidate({ roomId });
    },
  });
  const [chat, setChat] = useState("");
  const data = roomQuery.data && roomQuery.data.success ? roomQuery.data : null;
  const joined = Boolean(data?.viewer);
  const rtc = useHangoutRtc(roomId, joined);
  const littyBlocked = Boolean(data?.room.ageGated && !ageGate.verified);

  const speakers = useMemo(() => data?.members.filter((member) => member.role === "host" || member.role === "speaker") ?? [], [data]);
  const listeners = useMemo(() => data?.members.filter((member) => member.role === "listener" || member.role === "hand_raised") ?? [], [data]);

  if (roomQuery.isLoading) {
    return <div className="p-8 text-sm text-zinc-400">Opening hangout…</div>;
  }
  if (!data) {
    return (
      <div className="p-8">
        <p>That hangout is offline.</p>
        <Link href="/hangouts" className="text-[#00ff9d]">Back to hangouts</Link>
      </div>
    );
  }

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-3 py-6 text-zinc-100 sm:px-4" data-testid="hangout-room">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="space-y-2" aria-labelledby="hangout-room-heading">
          <Link href="/hangouts" className="font-mono text-[11px] text-[#00ff9d]">← All hangouts</Link>
          <p className="font-mono text-[11px] tracking-[0.22em] text-[#f59e0b]">{data.room.category}</p>
          <h1 id="hangout-room-heading" className="text-2xl font-black">{data.room.title}</h1>
          <p className="text-sm text-zinc-400">{data.room.topic}</p>
        </header>

        {littyBlocked && (
          <section className="litty-lounge-panel space-y-3 p-5" data-testid="hangout-age-gate">
            <h2 className="font-mono text-xl text-[#e9d5ff]">21+ Litty Lounge hangout</h2>
            <p className="text-sm text-zinc-300">{LITTY_HANGOUT_HOUSE_RULE}</p>
            <Button data-testid="hangout-age-enter" onClick={ageGate.enter}>I&apos;m 21+ — Enter the Litty Lounge</Button>
          </section>
        )}

        {!littyBlocked && (
          <>
            <section className="grid gap-3 md:grid-cols-[1.4fr_0.8fr]" aria-label="Speaker seats">
              <div className="cyber-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-mono text-sm tracking-[0.18em] text-[#00ff9d]">SPEAKER SEATS</h2>
                  <span className="font-mono text-[10px] text-zinc-500">{rtc.mode === "live" ? "WebRTC live" : rtc.mode === "fallback" ? "Interactive fallback" : "Join to talk"}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {speakers.map((member) => (
                    <div key={member.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-center">
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#00ff9d]/15 text-[#00ff9d]">
                        {member.displayName.slice(0, 1)}
                      </div>
                      <p className="truncate text-xs">{member.displayName}</p>
                      <div className="mt-2 flex h-6 items-end justify-center gap-0.5" aria-hidden="true">
                        {rtc.levels.map((level, index) => (
                          <span key={index} className="w-1 rounded-full bg-[#00ff9d]" style={{ height: `${8 + level * 16}px` }} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <video ref={rtc.videoRef} className="mt-3 hidden w-full rounded-lg md:block" muted playsInline autoPlay />
                {rtc.error && <p className="mt-2 text-xs text-amber-200">{rtc.error}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {!joined && (
                    <Button
                      data-testid="join-hangout"
                      disabled={!isAuthenticated}
                      onClick={() => join.mutate({ roomId, ageConfirmed: data.room.ageGated ? ageGate.verified : true })}
                    >
                      Join as listener
                    </Button>
                  )}
                  {joined && (
                    <>
                      <Button variant="outline" onClick={() => void rtc.start(false)}><Mic className="mr-1 h-4 w-4" />Enable mic</Button>
                      <Button variant="outline" onClick={() => void rtc.start(true)}><Video className="mr-1 h-4 w-4" />Enable camera</Button>
                      <Button data-testid="raise-hand" onClick={() => raiseHand.mutate({ roomId })}>Raise hand</Button>
                    </>
                  )}
                </div>
              </div>
              <div className="cyber-card p-4">
                <h2 className="mb-2 flex items-center gap-2 font-mono text-sm tracking-[0.18em] text-[#00ff9d]"><Users className="h-4 w-4" /> LISTENERS</h2>
                <ul className="space-y-1 text-sm text-zinc-300">
                  {listeners.map((member) => (
                    <li key={member.id}>{member.displayName}{member.role === "hand_raised" ? " · hand raised" : ""}</li>
                  ))}
                  {listeners.length === 0 && <li className="text-zinc-500">No listeners yet. Drop in.</li>}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2" aria-label="Live reactions">
                  {HANGOUT_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="rounded-full border border-white/10 px-3 py-1 text-lg"
                      disabled={!joined}
                      onClick={() => react.mutate({ roomId, emoji })}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(data.reactions ?? []).slice(-8).map((reaction) => (
                    <span key={reaction.id} className="animate-pulse text-lg">{reaction.emoji}</span>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid gap-3 lg:grid-cols-2">
              <div className="cyber-card space-y-3 p-4" aria-labelledby="hangout-chat-heading">
                <h2 id="hangout-chat-heading" className="font-mono text-sm tracking-[0.18em] text-[#00ff9d]">LIVE ROOM CHAT</h2>
                <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
                  {data.chat.map((message) => (
                    <li key={message.id}><span className="text-[#00ff9d]">{message.displayName}</span> {message.body}</li>
                  ))}
                </ul>
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendChat.mutate({ roomId, body: chat });
                    setChat("");
                  }}
                >
                  <Input aria-label="Hangout chat message" value={chat} onChange={(event) => setChat(event.target.value)} placeholder="Say something kind" />
                  <Button type="submit" disabled={!joined}>Send</Button>
                </form>
              </div>
              <div className="cyber-card space-y-3 p-4">
                <h2 className="flex items-center gap-2 font-mono text-sm tracking-[0.18em] text-[#00ff9d]"><Radio className="h-4 w-4" /> TIP THE HOST</h2>
                <p className="text-xs text-zinc-400">1-tap SKY444T tips split 85% host / 10% platform / 5% charity. Room total {data.room.tipTotal}.</p>
                <div className="flex flex-wrap gap-2">
                  {HANGOUT_TIP_AMOUNTS.map((amount) => (
                    <Button
                      key={amount}
                      disabled={!isAuthenticated || user?.id === data.room.hostUserId}
                      onClick={() => tip.mutate({ roomId, amount, clientRequestId: requestId("hangout-tip") })}
                    >
                      Tip {amount}
                    </Button>
                  ))}
                </div>
                <p className="flex items-center gap-1 text-[11px] text-zinc-500"><Headphones className="h-3 w-3" /> VoiceControlBar stays reachable on 390px layouts.</p>
              </div>
            </section>

            <JukeboxPanel roomId={roomId} />
            <VipClubCard creatorId={data.room.hostUserId} />
          </>
        )}
      </div>
    </div>
  );
}
