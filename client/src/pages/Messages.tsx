import { useCallback, useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";
import { TipButton } from "@/components/TipButton";
import { InlineTranslateButton } from "@/components/InlineTranslateButton";
import { encryptForPeer } from "@/lib/pgp-dm";
import {
  Phone, Video, PhoneOff, Mic, MicOff, VideoOff, Send, Lock, Shield, ArrowLeft, UserPlus,
} from "lucide-react";

type CallState = "idle" | "outgoing" | "incoming" | "active";

export default function Messages() {
  const { user, isAuthenticated } = useAuth();
  const [threadId, setThreadId] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [peerIdInput, setPeerIdInput] = useState("");
  const [encrypted, setEncrypted] = useState(false);
  const [burn, setBurn] = useState(false);
  const [callState, setCallState] = useState<CallState>("idle");
  const [callId, setCallId] = useState<string | null>(null);
  const [media, setMedia] = useState<"audio" | "video">("video");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const lastSignalId = useRef(0);
  const utils = trpc.useUtils();

  const conversations = trpc.privateInbox.conversations.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 4000 });
  const messages = trpc.privateInbox.messages.useQuery({ threadId: threadId! }, { enabled: Boolean(threadId), refetchInterval: 2500 });
  const unread = trpc.privateInbox.unreadCount.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 4000 });
  const incoming = trpc.privateInbox.incomingCalls.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 2000 });
  const selected = (conversations.data ?? []).find((item) => item.id === threadId);
  const peerKey = trpc.privateInbox.peerKey.useQuery({ userId: selected?.peerId ?? 0 }, { enabled: Boolean(selected?.peerId) });

  const start = trpc.privateInbox.start.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setThreadId(result.thread.id);
        conversations.refetch();
      }
    },
  });
  const send = trpc.privateInbox.send.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setText("");
        messages.refetch();
        conversations.refetch();
      }
    },
  });
  const markRead = trpc.privateInbox.markRead.useMutation();
  const startCall = trpc.privateInbox.startCall.useMutation();
  const updateCall = trpc.privateInbox.updateCall.useMutation();
  const signal = trpc.privateInbox.signal.useMutation();
  const signals = trpc.privateInbox.signals.useQuery(
    { callId: callId ?? "", afterId: lastSignalId.current },
    { enabled: Boolean(callId), refetchInterval: 1000 },
  );

  useEffect(() => {
    if (threadId) markRead.mutate({ threadId });
  }, [threadId]);

  const cleanupCall = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
    setCallState("idle");
    setCallId(null);
    setMuted(false);
    setCameraOff(false);
    lastSignalId.current = 0;
  }, []);

  const ensurePc = useCallback(async (kind: "audio" | "video") => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === "video" });
      localStream.current = stream;
      if (localVideo.current) localVideo.current.srcObject = stream;
      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0] ?? null;
      };
      pc.onicecandidate = (event) => {
        if (event.candidate && callId) {
          signal.mutate({ callId, kind: "ice", payload: JSON.stringify(event.candidate) });
        }
      };
      pcRef.current = pc;
      setCallError(null);
      return pc;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Camera or microphone permission was denied.";
      setCallError(`${message} You can keep chatting without a call.`);
      toast.error("Call media unavailable");
      return null;
    }
  }, [callId, signal]);

  useEffect(() => {
    if (!signals.data?.success || !callId) return;
    (async () => {
      for (const item of signals.data.signals) {
        lastSignalId.current = Math.max(lastSignalId.current, item.id);
        const pc = pcRef.current;
        if (!pc) continue;
        if (item.kind === "offer") {
          await pc.setRemoteDescription(JSON.parse(item.payload));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          signal.mutate({ callId, kind: "answer", payload: JSON.stringify(answer) });
          setCallState("active");
        } else if (item.kind === "answer") {
          await pc.setRemoteDescription(JSON.parse(item.payload));
          setCallState("active");
        } else if (item.kind === "ice") {
          try { await pc.addIceCandidate(JSON.parse(item.payload)); } catch { /* ignore late candidates */ }
        }
      }
      if (signals.data.call?.status === "ended" || signals.data.call?.status === "declined") cleanupCall();
    })().catch(() => undefined);
  }, [signals.data, callId, cleanupCall, signal]);

  const beginCall = async (kind: "audio" | "video") => {
    if (!selected) return;
    setMedia(kind);
    const created = await startCall.mutateAsync({ calleeId: selected.peerId, media: kind });
    if (!created.success) {
      toast.error(created.message);
      return;
    }
    setCallId(created.call.id);
    setCallState("outgoing");
    const pc = await ensurePc(kind);
    if (!pc) {
      await updateCall.mutateAsync({ callId: created.call.id, status: "offline" });
      cleanupCall();
      return;
    }
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await signal.mutateAsync({ callId: created.call.id, kind: "offer", payload: JSON.stringify(offer) });
  };

  const answerIncoming = async (incomingCall: { id: string; media: string }) => {
    setCallId(incomingCall.id);
    setMedia(incomingCall.media === "audio" ? "audio" : "video");
    await updateCall.mutateAsync({ callId: incomingCall.id, status: "answered" });
    const pc = await ensurePc(incomingCall.media === "audio" ? "audio" : "video");
    if (!pc) {
      await updateCall.mutateAsync({ callId: incomingCall.id, status: "offline" });
      cleanupCall();
      return;
    }
    setCallState("active");
  };

  const hangUp = async () => {
    if (callId) await updateCall.mutateAsync({ callId, status: "ended" });
    cleanupCall();
  };

  const handleSend = async () => {
    if (!threadId || !text.trim()) return;
    if (encrypted) {
      if (!peerKey.data?.publicKey) {
        toast.error("Peer has no published PGP key. Turn off encrypted mode or ask them to publish a key.");
        return;
      }
      try {
        const ciphertext = await encryptForPeer(text.trim(), peerKey.data.publicKey);
        send.mutate({ threadId, content: text.trim(), ciphertext, encrypted: true, burnAfterReading: burn });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "PGP encryption failed");
      }
      return;
    }
    send.mutate({ threadId, content: text.trim(), burnAfterReading: burn });
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-lg items-center px-4 py-8 pb-24">
        <div className="rounded-xl border border-white/10 p-6 text-center text-white">
          <Lock className="mx-auto mb-3 h-8 w-8 text-[#00ff9d]" />
          <h1 className="text-xl font-bold">Private Messages</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in with PGP to open your inbox, tips, and calls.</p>
          <a href={getLoginUrl()}><Button className="mt-4">Sign in</Button></a>
        </div>
      </div>
    );
  }

  const ringing = incoming.data?.[0];

  return (
    <div className="cyber-shell flex min-h-[calc(100vh-5rem)] overflow-x-hidden pb-20 text-white md:pb-0" data-testid="private-inbox">
      {ringing && callState === "idle" && (
        <div className="fixed left-3 right-3 top-20 z-[80] rounded-xl border border-[#f59e0b]/40 bg-[#07090d] p-3 shadow-xl" data-testid="incoming-call-banner">
          <p className="text-sm">Incoming {ringing.media} call from {ringing.callerName}</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={() => answerIncoming(ringing)}>Answer</Button>
            <Button size="sm" variant="outline" onClick={() => updateCall.mutate({ callId: ringing.id, status: "declined" })}>Decline</Button>
          </div>
        </div>
      )}

      <aside className={`${threadId ? "hidden md:flex" : "flex"} w-full flex-col border-r border-white/10 md:w-80`}>
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <h1 className="font-mono text-lg text-[#00ff9d]">Messages</h1>
            {unread.data && unread.data.count > 0 && <Badge>{unread.data.count}</Badge>}
          </div>
          <p className="mt-1 text-xs text-zinc-500">PGP-verified private inbox · optional E2E · burn-after-reading</p>
          <div className="mt-3 flex gap-2">
            <Input value={peerIdInput} onChange={(e) => setPeerIdInput(e.target.value)} placeholder="User ID" className="border-white/10 bg-white/5" />
            <Button size="icon" onClick={() => start.mutate({ recipientId: Number(peerIdInput) })} aria-label="Start conversation"><UserPlus className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {(conversations.data ?? []).length === 0 && <p className="p-3 text-sm text-zinc-500">No conversations yet.</p>}
          {(conversations.data ?? []).map((convo) => (
            <button
              key={convo.id}
              type="button"
              onClick={() => setThreadId(convo.id)}
              className={`mb-1 w-full rounded-lg border p-3 text-left ${threadId === convo.id ? "border-[#00ff9d]/40 bg-[#00ff9d]/10" : "border-transparent hover:bg-white/5"}`}
            >
              <div className="flex justify-between text-sm">
                <span>{convo.participantName}</span>
                {convo.unreadCount > 0 && <Badge>{convo.unreadCount}</Badge>}
              </div>
              <p className="truncate text-xs text-zinc-500">{convo.pinned ? "📌 " : ""}{convo.lastMessage}</p>
            </button>
          ))}
        </div>
      </aside>

      <section className={`${threadId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {!threadId ? (
          <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">Select a conversation</div>
        ) : (
          <>
            <header className="flex flex-wrap items-center gap-2 border-b border-white/10 p-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setThreadId(null)}><ArrowLeft className="h-4 w-4" /></Button>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{selected?.participantName}</p>
                <p className="flex items-center gap-1 text-xs text-zinc-500"><Shield className="h-3 w-3" /> Private 1:1</p>
              </div>
              {selected && <TipButton recipientId={selected.peerId} recipientName={selected.participantName} surface="dm" targetId={String(threadId)} />}
              <Button size="icon" variant="ghost" onClick={() => beginCall("audio")} aria-label="Start voice call" data-testid="voice-call-button"><Phone className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => beginCall("video")} aria-label="Start video call" data-testid="video-call-button"><Video className="h-4 w-4" /></Button>
            </header>

            {callState !== "idle" && (
              <div className="border-b border-white/10 bg-black/40 p-3" data-testid="call-panel">
                <div className="grid gap-2 md:grid-cols-2">
                  <video ref={localVideo} autoPlay muted playsInline className="aspect-video w-full rounded-lg bg-black" />
                  <video ref={remoteVideo} autoPlay playsInline className="aspect-video w-full rounded-lg bg-black" />
                </div>
                {callError && <p className="mt-2 text-xs text-[#f59e0b]">{callError}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    localStream.current?.getAudioTracks().forEach((track) => { track.enabled = muted; });
                    setMuted(!muted);
                  }}>{muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />} Mute</Button>
                  {media === "video" && (
                    <Button size="sm" variant="outline" onClick={() => {
                      localStream.current?.getVideoTracks().forEach((track) => { track.enabled = cameraOff; });
                      setCameraOff(!cameraOff);
                    }}>{cameraOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />} Camera</Button>
                  )}
                  <Button size="sm" variant="destructive" onClick={hangUp}><PhoneOff className="mr-1 h-4 w-4" /> Hang up</Button>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {(messages.data ?? []).map((message) => (
                <div key={message.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${message.senderId === user?.id ? "ml-auto bg-[#00ff9d]/15" : "bg-white/5"} ${message.pinned ? "border border-[#f59e0b]/40" : ""}`}>
                  {message.encrypted ? "PGP encrypted message" : message.content}
                  {!message.encrypted && message.content && <InlineTranslateButton text={message.content} surface="dm" contentId={message.id} />}
                  {message.burnAfterReading && <span className="ml-2 text-[10px] text-[#f59e0b]">burn after reading</span>}
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="mb-2 flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-2"><Switch checked={encrypted} onCheckedChange={setEncrypted} /> PGP E2E</label>
                <label className="flex items-center gap-2"><Switch checked={burn} onCheckedChange={setBurn} /> Burn after reading</label>
              </div>
              <div className="flex gap-2">
                <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSend()} placeholder="Private message" className="border-white/10 bg-white/5" />
                <Button onClick={handleSend} disabled={!text.trim() || send.isPending}><Send className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
