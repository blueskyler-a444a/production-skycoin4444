import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { MSG2_REACTIONS } from "@shared/sprint81-fair";
import {
  Phone, Video, PhoneOff, Mic, MicOff, VideoOff, Send, Lock, Shield, ArrowLeft, UserPlus, MonitorUp, Users,
} from "lucide-react";

type CallState = "idle" | "outgoing" | "incoming" | "active";
type Pane = { kind: "dm"; id: number } | { kind: "group"; id: number } | null;

export default function Messages() {
  const { user, isAuthenticated } = useAuth();
  const [pane, setPane] = useState<Pane>(null);
  const [text, setText] = useState("");
  const [peerIdInput, setPeerIdInput] = useState("");
  const [groupName, setGroupName] = useState("");
  const [inviteHandle, setInviteHandle] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [encrypted, setEncrypted] = useState(false);
  const [burn, setBurn] = useState(false);
  const [vanishSeconds, setVanishSeconds] = useState(0);
  const [callState, setCallState] = useState<CallState>("idle");
  const [callId, setCallId] = useState<string | null>(null);
  const [partyCallId, setPartyCallId] = useState<string | null>(null);
  const [media, setMedia] = useState<"audio" | "video">("video");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [recording, setRecording] = useState(false);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const lastSignalId = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStarted = useRef(0);

  const threadId = pane?.kind === "dm" ? pane.id : null;
  const roomId = pane?.kind === "group" ? pane.id : null;

  const conversations = trpc.privateInbox.conversations.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 4000 });
  const groups = trpc.messaging2.groups.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 4000 });
  const messages = trpc.privateInbox.messages.useQuery({ threadId: threadId! }, { enabled: Boolean(threadId), refetchInterval: 2500 });
  const groupMessages = trpc.messaging2.groupMessages.useQuery({ roomId: roomId! }, { enabled: Boolean(roomId), refetchInterval: 2000 });
  const unread = trpc.privateInbox.unreadCount.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 4000 });
  const incoming = trpc.privateInbox.incomingCalls.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 2000 });
  const typing = trpc.messaging2.typingList.useQuery(
    { scope: pane?.kind === "group" ? "group" : "dm", scopeId: pane?.id ?? 0 },
    { enabled: Boolean(pane), refetchInterval: 1500 },
  );
  const selected = (conversations.data ?? []).find((item) => item.id === threadId);
  const selectedGroup = (groups.data ?? []).find((item) => item.id === roomId);
  const peerKey = trpc.privateInbox.peerKey.useQuery({ userId: selected?.peerId ?? 0 }, { enabled: Boolean(selected?.peerId) });

  const start = trpc.privateInbox.start.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setPane({ kind: "dm", id: result.thread.id });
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
  const sendGroup = trpc.messaging2.sendGroup.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setText("");
        groupMessages.refetch();
        groups.refetch();
      }
    },
  });
  const sendVoice = trpc.messaging2.sendVoiceNote.useMutation({ onSuccess: () => messages.refetch() });
  const createGroup = trpc.messaging2.createGroup.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setPane({ kind: "group", id: result.room.id });
        setGroupName("");
        groups.refetch();
        toast.success(`Invite link ready: ${result.invitePath}`);
      }
    },
  });
  const joinGroup = trpc.messaging2.joinGroup.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setPane({ kind: "group", id: result.room.id });
        groups.refetch();
      }
    },
  });
  const invite = trpc.messaging2.inviteHandle.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Friend added to the group.");
    },
  });
  const markRead = trpc.privateInbox.markRead.useMutation();
  const markGroupRead = trpc.messaging2.markGroupRead.useMutation();
  const react = trpc.messaging2.react.useMutation({
    onSuccess: () => {
      messages.refetch();
      groupMessages.refetch();
    },
  });
  const setTyping = trpc.messaging2.typing.useMutation();
  const setVanish = trpc.messaging2.setVanish.useMutation();
  const startCall = trpc.privateInbox.startCall.useMutation();
  const updateCall = trpc.privateInbox.updateCall.useMutation();
  const signal = trpc.privateInbox.signal.useMutation();
  const startParty = trpc.messaging2.startPartyCall.useMutation();
  const endParty = trpc.messaging2.endPartyCall.useMutation();
  const createFlip = trpc.charityArcade.createCoinflip.useMutation();
  const startTrivia = trpc.charityArcade.startTrivia.useMutation();
  const signals = trpc.privateInbox.signals.useQuery(
    { callId: callId ?? "", afterId: lastSignalId.current },
    { enabled: Boolean(callId), refetchInterval: 1000 },
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("group");
    if (code && isAuthenticated) joinGroup.mutate({ inviteCode: code });
  }, [isAuthenticated]);

  useEffect(() => {
    if (threadId) markRead.mutate({ threadId });
    if (roomId) markGroupRead.mutate({ roomId });
  }, [threadId, roomId]);

  useEffect(() => {
    if (!callStartedAt) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - callStartedAt) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [callStartedAt]);

  const cleanupCall = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
    setCallState("idle");
    setCallId(null);
    setPartyCallId(null);
    setMuted(false);
    setCameraOff(false);
    setSharing(false);
    setCallStartedAt(null);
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
          setCallStartedAt(Date.now());
        } else if (item.kind === "answer") {
          await pc.setRemoteDescription(JSON.parse(item.payload));
          setCallState("active");
          setCallStartedAt(Date.now());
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

  const beginParty = async (kind: "audio" | "video") => {
    if (!roomId) return;
    const created = await startParty.mutateAsync({ roomId, media: kind });
    if (!created.success) {
      toast.error(created.message);
      return;
    }
    setPartyCallId(created.call.id);
    setMedia(kind);
    setCallState("active");
    setCallStartedAt(Date.now());
    const pc = await ensurePc(kind);
    if (!pc) setCallError("Party call is live in chat-only fallback because media devices are unavailable.");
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
    setCallStartedAt(Date.now());
  };

  const hangUp = async () => {
    if (callId) await updateCall.mutateAsync({ callId, status: "ended" });
    if (partyCallId) await endParty.mutateAsync({ callId: partyCallId });
    cleanupCall();
  };

  const toggleScreen = async () => {
    try {
      if (!navigator.mediaDevices.getDisplayMedia) throw new Error("Screen share is not available in this browser.");
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = display.getVideoTracks()[0];
      const sender = pcRef.current?.getSenders().find((item) => item.track?.kind === "video");
      if (sender && track) await sender.replaceTrack(track);
      if (localVideo.current) localVideo.current.srcObject = display;
      setSharing(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Screen share unavailable");
    }
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    if (pane) setTyping.mutate({ scope: pane.kind, scopeId: pane.id });
    if (roomId) {
      sendGroup.mutate({ roomId, content: text.trim(), kind: "text" });
      return;
    }
    if (!threadId) return;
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

  const toggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = "";
        bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
        const payload = `data:${blob.type};base64,${btoa(binary)}`;
        const durationMs = Date.now() - recordStarted.current;
        if (roomId) sendGroup.mutate({ roomId, kind: "voice", content: "Voice note", voicePayload: payload, durationMs });
        else if (threadId) sendVoice.mutate({ threadId, voicePayload: payload, durationMs, burnAfterReading: burn });
      };
      recorderRef.current = recorder;
      recordStarted.current = Date.now();
      recorder.start();
      setRecording(true);
    } catch {
      toast.error("Microphone unavailable. You can keep typing.");
    }
  };

  const challengeFlip = async () => {
    const created = await createFlip.mutateAsync({
      stake: 5,
      threadId: threadId ?? undefined,
      roomId: roomId ?? undefined,
      opponentId: selected?.peerId,
    });
    if (!created.success) toast.error(created.message);
    else toast.success("4444 Coinflip challenge posted in this thread.");
  };

  const challengeTrivia = async () => {
    const started = await startTrivia.mutateAsync();
    if (!started.success) {
      toast.error("Could not start Trivia Duel.");
      return;
    }
    const line = `Trivia Duel started · run ${started.runId} · 60 seconds`;
    if (roomId) sendGroup.mutate({ roomId, content: line, kind: "game_invite" });
    else if (threadId) send.mutate({ threadId, content: line });
    toast.success("Trivia Duel posted. Open Gaming to play the sprint.");
  };

  const timerLabel = useMemo(() => {
    const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
    const ss = String(elapsed % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }, [elapsed]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-lg items-center px-4 py-8 pb-24">
        <div className="rounded-xl border border-white/10 p-6 text-center text-white">
          <Lock className="mx-auto mb-3 h-8 w-8 text-[#00ff9d]" />
          <h1 className="text-xl font-bold">Private Messages</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in with PGP to open your inbox, group chats, tips, and calls.</p>
          <a href={getLoginUrl()}><Button className="mt-4">Sign in</Button></a>
        </div>
      </div>
    );
  }

  const ringing = incoming.data?.[0];
  const threadMessages = roomId ? (groupMessages.data ?? []) : (messages.data ?? []);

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

      <aside className={`${pane ? "hidden md:flex" : "flex"} w-full flex-col border-r border-white/10 md:w-80`}>
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <h1 className="font-mono text-lg text-[#00ff9d]">Messages 2.0</h1>
            {unread.data && unread.data.count > 0 && <Badge>{unread.data.count}</Badge>}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Encrypted groups · party calls · voice notes · vanish mode</p>
          <div className="mt-3 flex gap-2">
            <Input value={peerIdInput} onChange={(e) => setPeerIdInput(e.target.value)} placeholder="User ID or handle" className="border-white/10 bg-white/5" />
            <Button size="icon" onClick={() => start.mutate({ recipientId: Number(peerIdInput) })} aria-label="Start conversation"><UserPlus className="h-4 w-4" /></Button>
          </div>
          <div className="mt-2 flex gap-2">
            <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="New group name" className="border-white/10 bg-white/5" />
            <Button size="sm" data-hawking-target="create-group" onClick={() => createGroup.mutate({ name: groupName || "Sky party", vanishSeconds })}>Group</Button>
          </div>
          <div className="mt-2 flex gap-2">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Invite code" className="border-white/10 bg-white/5" />
            <Button size="sm" variant="outline" onClick={() => joinGroup.mutate({ inviteCode: joinCode })}>Join</Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.2em] text-white/35">GROUPS</p>
          {(groups.data ?? []).map((room) => (
            <button
              key={`g-${room.id}`}
              type="button"
              onClick={() => setPane({ kind: "group", id: room.id })}
              className={`mb-1 w-full rounded-lg border p-3 text-left ${roomId === room.id ? "border-[#00ff9d]/40 bg-[#00ff9d]/10" : "border-transparent hover:bg-white/5"}`}
            >
              <div className="flex justify-between text-sm"><span>{room.name}</span><Users className="h-3 w-3" /></div>
              <p className="truncate text-xs text-zinc-500">{room.lastMessage}</p>
            </button>
          ))}
          <p className="mt-3 px-2 pb-1 font-mono text-[10px] tracking-[0.2em] text-white/35">DIRECT</p>
          {(conversations.data ?? []).length === 0 && <p className="p-3 text-sm text-zinc-500">No conversations yet.</p>}
          {(conversations.data ?? []).map((convo) => (
            <button
              key={convo.id}
              type="button"
              onClick={() => setPane({ kind: "dm", id: convo.id })}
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

      <section className={`${pane ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {!pane ? (
          <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">Select a conversation or create a group</div>
        ) : (
          <>
            <header className="flex flex-wrap items-center gap-2 border-b border-white/10 p-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setPane(null)}><ArrowLeft className="h-4 w-4" /></Button>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{selectedGroup?.name ?? selected?.participantName}</p>
                <p className="flex items-center gap-1 text-xs text-zinc-500"><Shield className="h-3 w-3" /> {roomId ? "Encrypted group room" : "Private 1:1"}</p>
              </div>
              {selected && <TipButton recipientId={selected.peerId} recipientName={selected.participantName} surface="dm" targetId={String(threadId)} />}
              {roomId && (
                <>
                  <Input value={inviteHandle} onChange={(e) => setInviteHandle(e.target.value)} placeholder="Invite handle" className="h-8 w-28 border-white/10 bg-white/5" />
                  <Button size="sm" variant="outline" onClick={() => invite.mutate({ roomId, handle: inviteHandle })}>Invite</Button>
                </>
              )}
              <Button size="icon" variant="ghost" onClick={() => roomId ? beginParty("audio") : beginCall("audio")} aria-label="Start voice call" data-testid="voice-call-button"><Phone className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => roomId ? beginParty("video") : beginCall("video")} aria-label="Start video call" data-testid="video-call-button"><Video className="h-4 w-4" /></Button>
            </header>

            {callState !== "idle" && (
              <div className="border-b border-white/10 bg-black/40 p-3" data-testid="call-panel">
                <div className="mb-2 flex items-center justify-between text-xs text-amber-200">
                  <span>{partyCallId ? "Party call" : "Private call"} · {timerLabel}</span>
                  {callError && <span>{callError}</span>}
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  <video ref={localVideo} autoPlay muted playsInline className="aspect-video w-full rounded-lg bg-black" />
                  <video ref={remoteVideo} autoPlay playsInline className="aspect-video w-full rounded-lg bg-black" />
                </div>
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
                  <Button size="sm" variant="outline" onClick={() => void toggleScreen()}><MonitorUp className="mr-1 h-4 w-4" /> {sharing ? "Sharing" : "Screen share"}</Button>
                  <Button size="sm" variant="destructive" onClick={hangUp}><PhoneOff className="mr-1 h-4 w-4" /> Hang up</Button>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {threadMessages.map((message: any) => (
                <div key={message.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${message.senderId === user?.id ? "ml-auto bg-[#00ff9d]/15" : "bg-white/5"} ${message.pinned ? "border border-[#f59e0b]/40" : ""}`}>
                  {message.kind === "voice" ? (
                    <VoiceNotePlayer payload={message.voicePayload || message.ciphertext} label={message.content} />
                  ) : message.encrypted ? "PGP encrypted message" : message.content}
                  {message.kind !== "voice" && !message.encrypted && message.content && <InlineTranslateButton text={message.content} surface="dm" contentId={message.id} />}
                  {message.burnAfterReading && <span className="ml-2 text-[10px] text-[#f59e0b]">burn after reading</span>}
                  {message.readAt && message.senderId === user?.id && <span className="ml-2 text-[10px] text-white/35">read</span>}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {MSG2_REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        data-hawking-target={`react-${emoji}`}
                        className="rounded-full bg-black/20 px-1.5 text-xs"
                        onClick={() => react.mutate({ scope: roomId ? "group" : "dm", messageId: message.id, emoji })}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {(typing.data ?? []).length > 0 && <p className="text-xs text-cyan-200">{typing.data?.map((item) => item.displayName).join(", ")} typing…</p>}
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="mb-2 flex flex-wrap items-center gap-3 text-xs">
                {!roomId && <label className="flex items-center gap-2"><Switch checked={encrypted} onCheckedChange={setEncrypted} /> PGP E2E</label>}
                <label className="flex items-center gap-2"><Switch checked={burn} onCheckedChange={setBurn} /> Burn after reading</label>
                {roomId && (
                  <label className="flex items-center gap-2">
                    Vanish
                    <select
                      className="rounded border border-white/10 bg-black/40 px-2 py-1"
                      value={vanishSeconds}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        setVanishSeconds(next);
                        setVanish.mutate({ roomId, vanishSeconds: next });
                      }}
                    >
                      <option value={0}>Off</option>
                      <option value={10}>10s</option>
                      <option value={30}>30s</option>
                      <option value={60}>60s</option>
                    </select>
                  </label>
                )}
                <Button size="sm" variant="outline" data-hawking-target="challenge-coinflip" onClick={() => void challengeFlip()}>Challenge to 4444 Coinflip</Button>
                <Button size="sm" variant="outline" data-hawking-target="challenge-trivia" onClick={() => void challengeTrivia()}>Trivia Duel</Button>
              </div>
              <div className="flex gap-2">
                <Button variant={recording ? "destructive" : "outline"} onClick={() => void toggleRecord()} aria-label="Record voice note">{recording ? "Stop" : "Voice"}</Button>
                <Input
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (pane) setTyping.mutate({ scope: pane.kind, scopeId: pane.id });
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Private message"
                  className="border-white/10 bg-white/5"
                />
                <Button onClick={handleSend} disabled={!text.trim()}><Send className="h-4 w-4" /></Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function VoiceNotePlayer({ payload, label }: { payload?: string | null; label: string }) {
  const bars = Array.from({ length: 18 }, (_, index) => 8 + ((index * 7) % 16));
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-6 items-end gap-0.5">
        {bars.map((height, index) => <span key={index} className="w-1 rounded-sm bg-[#00ff9d]/70" style={{ height }} />)}
      </div>
      {payload?.startsWith("data:") ? <audio controls src={payload} className="h-8 max-w-[180px]" /> : <span>{label}</span>}
    </div>
  );
}
