import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { LANGUAGE_PAIRS, LANGUAGE_PROMPTS, LANGUAGE_ROOMS, type LanguagePairId } from "@shared/ecosystem-impact";
import { InlineTranslateButton } from "@/components/InlineTranslateButton";
import { ZapButton } from "@/components/ZapButton";

export default function LanguageExchange() {
  const { isAuthenticated } = useAuth();
  const [pair, setPair] = useState<LanguagePairId>("en-es");
  const [roomId, setRoomId] = useState(LANGUAGE_ROOMS[0].id);
  const [draft, setDraft] = useState("");
  const [tutorDraft, setTutorDraft] = useState("");
  const [tutorReply, setTutorReply] = useState("");
  const rooms = useMemo(() => LANGUAGE_ROOMS.filter((room) => room.pair === pair), [pair]);
  const messages = trpc.ecosystemPillars.languageMessages.useQuery({ roomId }, { refetchInterval: 4000 });
  const send = trpc.ecosystemPillars.languageSend.useMutation({
    onSuccess: () => { setDraft(""); messages.refetch(); },
    onError: (error) => toast.error(error.message || "Could not send practice message"),
  });
  const tutor = trpc.ecosystemPillars.languageTutor.useMutation({
    onSuccess: (result) => setTutorReply(result.reply),
    onError: (error) => toast.error(error.message || "Tutor is unavailable"),
  });

  return (
    <div className="min-h-screen bg-[#061018] text-white">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div>
          <p className="font-mono text-xs tracking-[0.25em] text-emerald-300">LANGUAGE EXCHANGE</p>
          <h1 className="mt-2 text-4xl font-black">Practice rooms and HOPE AI tutor</h1>
          <p className="mt-2 text-sm text-white/50">Filter by pair, join a room, and practice with phrase cards. HOPE AI falls back to offline prompts when no LLM key is configured.</p>
        </div>
        <Sky444tTreasuryBanner compact />
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_PAIRS.map((item) => (
            <button key={item.id} onClick={() => { setPair(item.id); const next = LANGUAGE_ROOMS.find((room) => room.pair === item.id); if (next) setRoomId(next.id); }} className={`rounded-full border px-3 py-1 text-sm ${pair === item.id ? "border-emerald-400 bg-emerald-400/10" : "border-white/10 text-white/60"}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {rooms.map((room) => (
            <button key={room.id} onClick={() => setRoomId(room.id)} className={`rounded-2xl border p-4 text-left ${roomId === room.id ? "border-emerald-400/50 bg-emerald-400/5" : "border-white/10"}`}>
              <p className="font-semibold">{room.title}</p>
              <p className="text-xs text-white/40">{room.level} · {room.seats} illustrative seats</p>
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {LANGUAGE_PROMPTS[pair].map((card) => (
            <div key={card.phrase} className="rounded-2xl border border-white/10 p-4">
              <p className="text-xs text-white/40">{card.prompt}</p>
              <p className="mt-2 text-lg">{card.phrase}</p>
              <p className="text-sm text-emerald-200">{card.gloss}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 p-4">
            <h2 className="mb-3 font-semibold">Practice chat</h2>
            <div className="mb-3 max-h-56 space-y-2 overflow-y-auto text-sm">
              {(messages.data ?? []).length === 0 ? <p className="text-white/40">No messages in this room yet.</p> : (messages.data ?? []).map((msg: any, i: number) => (
                <div key={msg.id ?? i}>
                  <p>{msg.content}</p>
                  {msg.content && <InlineTranslateButton text={msg.content} surface="language-room" contentId={msg.id ?? i} />}
                </div>
              ))}
            </div>
            {!isAuthenticated ? (
              <p className="text-sm text-white/50"><Link href="/login" className="text-emerald-300 underline">Sign in with PGP</Link> to send practice messages.</p>
            ) : (
            <div className="flex gap-2">
              <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a practice sentence" />
              <Button onClick={() => send.mutate({ roomId, pairId: pair, content: draft })} disabled={!draft.trim()}>Send</Button>
            </div>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Practice with HOPE AI</h2>
              <ZapButton toUserId={null} targetType="tutor" targetId={pair} compact />
            </div>
            {!isAuthenticated ? (
              <p className="text-sm text-white/50"><Link href="/login" className="text-emerald-300 underline">Sign in with PGP</Link> to practice with HOPE AI.</p>
            ) : (
            <div className="flex gap-2">
              <Input value={tutorDraft} onChange={(e) => setTutorDraft(e.target.value)} placeholder="Ask the tutor to correct a sentence" />
              <Button onClick={() => tutor.mutate({ pairId: pair, message: tutorDraft })} disabled={!tutorDraft.trim() || tutor.isPending}>Ask</Button>
            </div>
            )}
            {tutorReply && <p className="mt-3 text-sm text-white/70">{tutorReply}</p>}
          </div>
        </div>
        <p className="text-xs text-white/40">Partner discovery remains at <Link href="/language-partners" className="text-emerald-300 underline">/language-partners</Link>.</p>
      </div>
    </div>
  );
}
