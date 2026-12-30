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
import { SPRINT95_REACTIONS, SPRINT95_REPORT_REASONS, SPRINT95_RING_TIMEOUT_MS } from "@shared/sprint95";
import { Link } from "wouter";
import { useMessagingRealtime } from "@/hooks/useMessagingRealtime";
import { prepareImageForUpload } from "@/lib/imageUpload";
import {
  Phone, Video, PhoneOff, Mic, MicOff, VideoOff, Send, Lock, Shield, ArrowLeft, UserPlus, MonitorUp, Users,
  ImagePlus, Reply, Search, MoreVertical, BellOff, Volume2, VolumeX, Pin, Archive,
} from "lucide-react";

type CallState = "idle" | "outgoing" | "incoming" | "active";
type Pane = { kind: "dm"; id: number } | { kind: "group"; id: number } | null;
type ReplyTarget = { id: number; preview: string } | null;

export default function Messages() {
  const { user, isAuthenticated } = useAuth();
  const [pane, setPane] = useState<Pane>(null);
  const [text, setText] = useState("");
  const [peerIdInput, setPeerIdInput] = useState("");
  const [groupName, setGroupName] = useState("");
  const [inviteHandle, setInviteHandle] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [search, setSearch] = useState("");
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
  const [replyTo, setReplyTo] = useState<ReplyTarget>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState<"chats" | "requests" | "archived" | "calls">("chats");
  const [speakerOn, setSpeakerOn] = useState(true);
  const [editing, setEditing] = useState<{ id: number; content: string } | null>(null);
  const gifInput = useRef<HTMLInputElement>(null);
  const partyPeers = useRef<Map<number, RTCPeerConnection>>(new Map());
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const lastSignalId = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStarted = useRef(0);
  const imageInput = useRef<HTMLInputElement>(null);
  const ringTimer = useRef<number | null>(null);
  const utils = trpc.useUtils();

  const threadId = pane?.kind === "dm" ? pane.id : null;
  const roomId = pane?.kind === "group" ? pane.id : null;
  const live = useMessagingRealtime(isAuthenticated, () => {
    void utils.privateInbox.conversations.invalidate();
    void utils.privateInbox.messages.invalidate();
    void utils.privateInbox.incomingCalls.invalidate();
    void utils.messaging2.groups.invalidate();
    void utils.messaging2.groupMessages.invalidate();
    void utils.messaging2.typingList.invalidate();
    void utils.sprint95.unread.invalidate();
    void utils.sprint95.requests.invalidate();
    void utils.sprint95.callHistory.invalidate();
  });

  const conversations = trpc.privateInbox.conversations.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 12_000 : 4000 });
  const requests = trpc.sprint95.requests.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 12_000 : 4000 });
  const groups = trpc.messaging2.groups.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 12_000 : 4000 });
  const messages = trpc.privateInbox.messages.useQuery({ threadId: threadId! }, { enabled: Boolean(threadId), refetchInterval: live ? 8000 : 2500 });
  const groupMessages = trpc.messaging2.groupMessages.useQuery({ roomId: roomId! }, { enabled: Boolean(roomId), refetchInterval: live ? 8000 : 2000 });
  const unread = trpc.sprint95.unread.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 12_000 : 4000 });
  const callHistory = trpc.sprint95.callHistory.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 12_000 : 5000 });
  const heartbeat = trpc.sprint95.heartbeat.useMutation();
  const editMessage = trpc.sprint95.editMessage.useMutation({ onSuccess: () => { messages.refetch(); groupMessages.refetch(); setEditing(null); } });
  const deleteMessage = trpc.sprint95.deleteMessage.useMutation({ onSuccess: () => { messages.refetch(); groupMessages.refetch(); } });
  const pinThread = trpc.sprint95.pinThread.useMutation({ onSuccess: () => conversations.refetch() });
  const archiveThread = trpc.sprint95.archiveThread.useMutation({ onSuccess: () => { conversations.refetch(); setPane(null); } });
  const pinGroup = trpc.sprint95.pinGroup.useMutation({ onSuccess: () => groups.refetch() });
  const archiveGroup = trpc.sprint95.archiveGroup.useMutation({ onSuccess: () => { groups.refetch(); setPane(null); } });
  const partyMembers = trpc.sprint95.partyMembers.useQuery({ callId: partyCallId ?? "" }, { enabled: Boolean(partyCallId), refetchInterval: 2000 });
  const incoming = trpc.privateInbox.incomingCalls.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: live ? 4000 : 2000 });
  const ice = trpc.sprint95.iceServers.useQuery();
  const searchHits = trpc.sprint95.search.useQuery({ query: search }, { enabled: isAuthenticated && search.trim().length >= 2 });
  const typing = trpc.messaging2.typingList.useQuery(
    { scope: pane?.kind === "group" ? "group" : "dm", scopeId: pane?.id ?? 0 },
    { enabled: Boolean(pane), refetchInterval: live ? 4000 : 1500 },
  );
  const inboxItems = (conversations.data ?? []).filter((item) => !item.incomingRequest && (tab === "archived" ? item.archived : !item.archived));
  const groupItems = (groups.data ?? []).filter((item) => tab === "archived" ? item.archived : !item.archived);
  const selected = inboxItems.find((item) => item.id === threadId) ?? (requests.data ?? []).find((item) => item.id === threadId);
  const selectedGroup = (groups.data ?? []).find((item) => item.id === roomId);
  const peerKey = trpc.privateInbox.peerKey.useQuery({ userId: selected?.peerId ?? 0 }, { enabled: Boolean(selected?.peerId) });

  const startHandle = trpc.sprint95.startHandle.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setPane({ kind: "dm", id: result.thread.id });
        setPeerIdInput("");
        conversations.refetch();
        requests.refetch();
        if (result.requested) toast.success("Conversation request sent.");
      }
    },
  });
  const send = trpc.privateInbox.send.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        setText("");
        setReplyTo(null);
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
        setReplyTo(null);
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
  const partySignal = trpc.messaging2.partySignal.useMutation();
  const partySignals = trpc.messaging2.partySignals.useQuery(
    { callId: partyCallId ?? "", afterId: 0 },
    { enabled: Boolean(partyCallId), refetchInterval: 1500 },
  );
  const endParty = trpc.messaging2.endPartyCall.useMutation();
  const createFlip = trpc.charityArcade.createCoinflip.useMutation();
  const startTrivia = trpc.charityArcade.startTrivia.useMutation();
  const upload = trpc.sprint95.uploadAttachment.useMutation();
  const respond = trpc.sprint95.respondRequest.useMutation({
    onSuccess: () => {
      conversations.refetch();
      requests.refetch();
    },
  });
  const muteThread = trpc.sprint95.muteThread.useMutation({ onSuccess: () => conversations.refetch() });
  const muteGroup = trpc.sprint95.muteGroup.useMutation({ onSuccess: () => groups.refetch() });
  const report = trpc.sprint95.report.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else toast.success("Report submitted.");
    },
  });
  const block = trpc.sprint95.block.useMutation({
    onSuccess: () => {
      toast.success("User blocked.");
      setPane(null);
      conversations.refetch();
    },
  });
  const signals = trpc.privateInbox.signals.useQuery(
    { callId: callId ?? "", afterId: lastSignalId.current },
    { enabled: Boolean(callId), refetchInterval: live ? 1500 : 1000 },
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("group");
    if (code && isAuthenticated) joinGroup.mutate({ inviteCode: code });
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    heartbeat.mutate();
    const timer = window.setInterval(() => heartbeat.mutate(), 30_000);
    return () => window.clearInterval(timer);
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
    partyPeers.current.forEach((pc) => pc.close());
    partyPeers.current.clear();
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
    if (ringTimer.current) window.clearTimeout(ringTimer.current);
    setCallState("idle");
    setCallId(null);
    setPartyCallId(null);
    setMuted(false);
    setCameraOff(false);
    setSharing(false);
    setCallStartedAt(null);
    lastSignalId.current = 0;
  }, []);

  const ensurePc = useCallback(async (kind: "audio" | "video", activeCallId?: string | null) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === "video" });
      localStream.current = stream;
      if (localVideo.current) localVideo.current.srcObject = stream;
      const pc = new RTCPeerConnection({ iceServers: ice.data?.iceServers ?? [{ urls: "stun:stun.l.google.com:19302" }] });
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0] ?? null;
      };
      pc.onicecandidate = (event) => {
        const id = activeCallId ?? callId;
        if (event.candidate && id) {
          signal.mutate({ callId: id, kind: "ice", payload: JSON.stringify(event.candidate) });
        }
      };
      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === "failed" || pc.iceConnectionState === "disconnected") {
          const message = ice.data?.fallbackMessage
            ?? "Direct call connection failed. No TURN relay is configured, so this network cannot complete the call.";
          setCallError(message);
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
  }, [callId, ice.data, signal]);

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
      if (signals.data.call?.status === "ended" || signals.data.call?.status === "declined" || signals.data.call?.status === "missed") cleanupCall();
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
    const pc = await ensurePc(kind, created.call.id);
    if (!pc) {
      await updateCall.mutateAsync({ callId: created.call.id, status: "offline" });
      cleanupCall();
      return;
    }
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await signal.mutateAsync({ callId: created.call.id, kind: "offer", payload: JSON.stringify(offer) });
    ringTimer.current = window.setTimeout(() => {
      void updateCall.mutateAsync({ callId: created.call.id, status: "missed" }).then(() => cleanupCall());
    }, SPRINT95_RING_TIMEOUT_MS);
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

  useEffect(() => {
    if (!partyCallId || !user?.id || !partyMembers.data?.success) return;
    const others = partyMembers.data.members.filter((id) => id !== user.id).slice(0, 3);
    (async () => {
      for (const peerId of others) {
        if (partyPeers.current.has(peerId)) continue;
        const pc = new RTCPeerConnection({ iceServers: ice.data?.iceServers ?? [{ urls: "stun:stun.l.google.com:19302" }] });
        localStream.current?.getTracks().forEach((track) => pc.addTrack(track, localStream.current!));
        pc.onicecandidate = (event) => {
          if (event.candidate) partySignal.mutate({ callId: partyCallId, targetId: peerId, kind: "ice", payload: JSON.stringify(event.candidate) });
        };
        partyPeers.current.set(peerId, pc);
        if (user.id < peerId) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          partySignal.mutate({ callId: partyCallId, targetId: peerId, kind: "offer", payload: JSON.stringify(offer) });
        }
      }
    })().catch(() => undefined);
  }, [partyCallId, partyMembers.data, user?.id, ice.data]);

  useEffect(() => {
    if (!partyCallId || !partySignals.data?.success || !user?.id) return;
    (async () => {
      for (const item of partySignals.data.signals) {
        let pc = partyPeers.current.get(item.senderId);
        if (!pc) {
          pc = new RTCPeerConnection({ iceServers: ice.data?.iceServers ?? [{ urls: "stun:stun.l.google.com:19302" }] });
          localStream.current?.getTracks().forEach((track) => pc!.addTrack(track, localStream.current!));
          pc.onicecandidate = (event) => {
            if (event.candidate) partySignal.mutate({ callId: partyCallId, targetId: item.senderId, kind: "ice", payload: JSON.stringify(event.candidate) });
          };
          partyPeers.current.set(item.senderId, pc);
        }
        if (item.kind === "offer") {
          await pc.setRemoteDescription(JSON.parse(item.payload));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          partySignal.mutate({ callId: partyCallId, targetId: item.senderId, kind: "answer", payload: JSON.stringify(answer) });
        } else if (item.kind === "answer") {
          await pc.setRemoteDescription(JSON.parse(item.payload));
        } else if (item.kind === "ice") {
          try { await pc.addIceCandidate(JSON.parse(item.payload)); } catch { /* ignore late candidates */ }
        }
      }
    })().catch(() => undefined);
  }, [partyCallId, partySignals.data, user?.id, ice.data, partySignal]);

  const answerIncoming = async (incomingCall: { id: string; media: string }) => {
    setCallId(incomingCall.id);
    setMedia(incomingCall.media === "audio" ? "audio" : "video");
    await updateCall.mutateAsync({ callId: incomingCall.id, status: "answered" });
    const pc = await ensurePc(incomingCall.media === "audio" ? "audio" : "video", incomingCall.id);
    if (!pc) {
      await updateCall.mutateAsync({ callId: incomingCall.id, status: "offline" });
      cleanupCall();
      return;
    }
    setCallState("active");
    setCallStartedAt(Date.now());
  };

  const hangUp = async () => {
    if (callId) await updateCall.mutateAsync({ callId, status: callState === "outgoing" ? "missed" : "ended" });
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

  const fileToDataUrl = (file: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });

  const sendImage = async (file: File) => {
    const prepared = await prepareImageForUpload(file, { preserveGif: true });
    const dataUrl = prepared.dataUrl;
    const stored = await upload.mutateAsync({ filename: prepared.file.name || file.name, contentType: prepared.mimeType, dataUrl, kind: "image" });
    if (!stored.success) {
      toast.error(stored.message);
      return;
    }
    if (!stored.stored) toast.message(stored.message);
    if (roomId) sendGroup.mutate({ roomId, kind: "image", content: "Photo", attachmentUrl: stored.url, attachmentMime: stored.mime, attachmentName: stored.name, replyToId: replyTo?.id });
    else if (threadId) send.mutate({ threadId, kind: "image", content: "Photo", attachmentUrl: stored.url, attachmentMime: stored.mime, attachmentName: stored.name, replyToId: replyTo?.id });
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    if (pane) setTyping.mutate({ scope: pane.kind, scopeId: pane.id });
    if (roomId) {
      sendGroup.mutate({ roomId, content: text.trim(), kind: "text", replyToId: replyTo?.id });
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
        send.mutate({ threadId, content: text.trim(), ciphertext, encrypted: true, burnAfterReading: burn, replyToId: replyTo?.id });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "PGP encryption failed");
      }
      return;
    }
    send.mutate({ threadId, content: text.trim(), burnAfterReading: burn, replyToId: replyTo?.id });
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
        const dataUrl = await fileToDataUrl(blob);
        const stored = await upload.mutateAsync({ filename: "voice-note.webm", contentType: blob.type || "audio/webm", dataUrl, kind: "voice" });
        const payload = stored.success ? stored.url : dataUrl;
        const durationMs = Date.now() - recordStarted.current;
        if (roomId) sendGroup.mutate({ roomId, kind: "voice", content: "Voice note", voicePayload: payload.startsWith("data:") ? payload : undefined, attachmentUrl: payload, durationMs, replyToId: replyTo?.id });
        else if (threadId) sendVoice.mutate({ threadId, voicePayload: payload.startsWith("data:") ? payload : dataUrl, durationMs, burnAfterReading: burn, attachmentUrl: payload });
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
          <h1 className="text-xl font-bold">Messages & Calls</h1>
          <p className="mt-2 text-sm text-zinc-400">Sign in to open real-time chats, requests, voice notes, and calls.</p>
          <a href={getLoginUrl()}><Button className="mt-4">Sign in</Button></a>
        </div>
      </div>
    );
  }

  const ringing = incoming.data?.[0];
  const threadMessages = roomId ? (groupMessages.data ?? []) : (messages.data ?? []);
  const pendingRequest = Boolean(selected?.incomingRequest);

  return (
    <div className="cyber-shell flex min-h-[calc(100vh-5rem)] overflow-x-hidden pb-20 text-white md:pb-0" data-testid="private-inbox">
      {ringing && callState === "idle" && (
        <div className="fixed inset-x-3 top-16 z-[80] rounded-2xl border border-[#f59e0b]/40 bg-[#07090d] p-4 shadow-xl md:left-auto md:right-4 md:w-96" data-testid="incoming-call-banner">
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#f59e0b]">INCOMING CALL</p>
          <p className="mt-1 text-base">{ringing.callerName}</p>
          <p className="text-sm text-zinc-400">{ringing.media === "video" ? "Video" : "Voice"} call · ringing</p>
          <div className="mt-3 flex gap-2">
            <Button className="flex-1" onClick={() => answerIncoming(ringing)}>Answer</Button>
            <Button className="flex-1" variant="outline" onClick={() => updateCall.mutate({ callId: ringing.id, status: "declined" })}>Decline</Button>
          </div>
        </div>
      )}

      {callState === "outgoing" && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4" data-testid="outgoing-call-screen">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#07090d] p-6 text-center">
            <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">CALLING</p>
            <p className="mt-2 text-xl">{selected?.participantName}</p>
            <p className="mt-1 text-sm text-zinc-400">{media === "video" ? "Video" : "Voice"} · ringing</p>
            <Button className="mt-6" variant="destructive" onClick={() => void hangUp()}><PhoneOff className="mr-2 h-4 w-4" /> Cancel</Button>
          </div>
        </div>
      )}

      <aside className={`${pane ? "hidden md:flex" : "flex"} w-full flex-col border-r border-white/10 md:w-80`}>
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <h1 className="font-mono text-lg text-[#00ff9d]">Messages</h1>
            <div className="flex items-center gap-2">
              <Link href="/friends" className="text-xs text-[#00ff9d]">Friends</Link>
              {unread.data && unread.data.count > 0 && <Badge>{unread.data.count}</Badge>}
            </div>
          </div>
          <p className="mt-1 text-xs text-zinc-500">{live ? "Live" : "Connecting"} · requests · reactions · calls</p>
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-zinc-500" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search messages" className="border-white/10 bg-white/5 pl-8" data-testid="message-search" />
            </div>
          </div>
          {search.trim().length >= 2 && (
            <div className="mt-2 max-h-32 overflow-y-auto rounded-lg border border-white/10 p-2 text-xs">
              {(searchHits.data?.direct ?? []).map((hit) => (
                <button key={`d-${hit.messageId}`} type="button" className="block w-full truncate py-1 text-left text-zinc-300" onClick={() => { setPane({ kind: "dm", id: hit.threadId }); setSearch(""); }}>
                  {hit.peerName}: {hit.preview}
                </button>
              ))}
              {(searchHits.data?.groups ?? []).map((hit) => (
                <button key={`g-${hit.messageId}`} type="button" className="block w-full truncate py-1 text-left text-zinc-300" onClick={() => { setPane({ kind: "group", id: hit.roomId }); setSearch(""); }}>
                  {hit.roomName}: {hit.preview}
                </button>
              ))}
              {(searchHits.data?.direct.length ?? 0) + (searchHits.data?.groups.length ?? 0) === 0 && <p className="text-zinc-500">No matches.</p>}
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <Input value={peerIdInput} onChange={(e) => setPeerIdInput(e.target.value)} placeholder="User ID or handle" className="border-white/10 bg-white/5" />
            <Button size="icon" onClick={() => startHandle.mutate({ handle: peerIdInput })} aria-label="Start conversation"><UserPlus className="h-4 w-4" /></Button>
          </div>
          <div className="mt-2 flex gap-2">
            <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="New group name" className="border-white/10 bg-white/5" />
            <Button size="sm" data-hawking-target="create-group" onClick={() => createGroup.mutate({ name: groupName || "Sky party", vanishSeconds })}>Group</Button>
          </div>
          <div className="mt-2 flex gap-2">
            <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Invite code" className="border-white/10 bg-white/5" />
            <Button size="sm" variant="outline" onClick={() => joinGroup.mutate({ inviteCode: joinCode })}>Join</Button>
          </div>
          <div className="mt-3 flex gap-2 text-xs">
            <button type="button" className={`rounded-full px-3 py-1 ${tab === "chats" ? "bg-[#00ff9d]/20 text-[#00ff9d]" : "bg-white/5"}`} onClick={() => setTab("chats")}>Chats</button>
            <button type="button" className={`rounded-full px-3 py-1 ${tab === "requests" ? "bg-[#f59e0b]/20 text-[#f59e0b]" : "bg-white/5"}`} onClick={() => setTab("requests")} data-testid="requests-tab">
              Requests {(requests.data?.length ?? 0) > 0 ? `(${requests.data?.length})` : ""}
            </button>
            <button type="button" className={`rounded-full px-3 py-1 ${tab === "archived" ? "bg-white/15" : "bg-white/5"}`} onClick={() => setTab("archived")}>Archived</button>
            <button type="button" className={`rounded-full px-3 py-1 ${tab === "calls" ? "bg-white/15" : "bg-white/5"}`} onClick={() => setTab("calls")} data-testid="call-history-tab">Calls</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {tab === "calls" ? (
            <div data-testid="call-history">
              {(callHistory.data ?? []).length === 0 && <p className="p-3 text-sm text-zinc-500">No calls yet.</p>}
              {(callHistory.data ?? []).map((call) => (
                <div key={call.id} className="mb-2 rounded-lg border border-white/10 p-3 text-sm">
                  <p>{call.peerName}</p>
                  <p className="text-xs text-zinc-500">{call.direction} · {call.media} · {call.status}</p>
                </div>
              ))}
            </div>
          ) : tab === "requests" ? (
            <>
              {(requests.data ?? []).length === 0 && <p className="p-3 text-sm text-zinc-500">No conversation requests.</p>}
              {(requests.data ?? []).map((convo) => (
                <div key={convo.id} className="mb-2 rounded-lg border border-[#f59e0b]/30 p-3">
                  <p className="text-sm">{convo.participantName}</p>
                  <p className="truncate text-xs text-zinc-500">{convo.lastMessage}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => { respond.mutate({ threadId: convo.id, accept: true }); setPane({ kind: "dm", id: convo.id }); }}>Accept</Button>
                    <Button size="sm" variant="outline" onClick={() => respond.mutate({ threadId: convo.id, accept: false })}>Decline</Button>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              <p className="px-2 pb-1 font-mono text-[10px] tracking-[0.2em] text-white/35">GROUPS</p>
              {groupItems.map((room) => (
                <button
                  key={`g-${room.id}`}
                  type="button"
                  onClick={() => setPane({ kind: "group", id: room.id })}
                  className={`mb-1 w-full rounded-lg border p-3 text-left ${roomId === room.id ? "border-[#00ff9d]/40 bg-[#00ff9d]/10" : "border-transparent hover:bg-white/5"}`}
                >
                  <div className="flex justify-between text-sm">
                    <span>{room.pinned ? "📌 " : ""}{room.name}{room.muted ? " · muted" : ""}</span>
                    <span className="flex items-center gap-1">{(room.unreadCount ?? 0) > 0 && <Badge>{room.unreadCount}</Badge>}<Users className="h-3 w-3" /></span>
                  </div>
                  <p className="truncate text-xs text-zinc-500">{room.lastMessage}</p>
                </button>
              ))}
              <p className="mt-3 px-2 pb-1 font-mono text-[10px] tracking-[0.2em] text-white/35">DIRECT</p>
              {inboxItems.length === 0 && <p className="p-3 text-sm text-zinc-500">No conversations yet.</p>}
              {inboxItems.map((convo) => (
                <button
                  key={convo.id}
                  type="button"
                  onClick={() => setPane({ kind: "dm", id: convo.id })}
                  className={`mb-1 w-full rounded-lg border p-3 text-left ${threadId === convo.id ? "border-[#00ff9d]/40 bg-[#00ff9d]/10" : "border-transparent hover:bg-white/5"}`}
                >
                  <div className="flex justify-between text-sm">
                    <span>{convo.participantName}{convo.muted ? " · muted" : ""}</span>
                    {convo.unreadCount > 0 && <Badge>{convo.unreadCount}</Badge>}
                  </div>
                  <p className="truncate text-xs text-zinc-500">{convo.pinned ? "📌 " : ""}{convo.lastMessage}</p>
                </button>
              ))}
            </>
          )}
        </div>
      </aside>

      <section className={`${pane ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {!pane ? (
          <div className="flex flex-1 items-center justify-center px-4 text-center text-sm text-zinc-500">Select a conversation or create a group</div>
        ) : (
          <>
            <header className="flex flex-wrap items-center gap-2 border-b border-white/10 p-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setPane(null)}><ArrowLeft className="h-4 w-4" /></Button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{selectedGroup?.name ?? selected?.participantName}</p>
                <p className="flex items-center gap-1 text-xs text-zinc-500"><Shield className="h-3 w-3" /> {roomId ? "Group chat" : selected?.requestStatus === "pending" ? "Message request" : "Private 1:1"}</p>
              </div>
              {selected && <TipButton recipientId={selected.peerId} recipientName={selected.participantName} surface="dm" targetId={String(threadId)} />}
              {roomId && (
                <>
                  <Input value={inviteHandle} onChange={(e) => setInviteHandle(e.target.value)} placeholder="Invite" className="h-8 w-24 border-white/10 bg-white/5" />
                  <Button size="sm" variant="outline" onClick={() => invite.mutate({ roomId, handle: inviteHandle })}>Invite</Button>
                </>
              )}
              <Button size="icon" variant="ghost" onClick={() => roomId ? beginParty("audio") : beginCall("audio")} aria-label="Start voice call" data-testid="voice-call-button"><Phone className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => roomId ? beginParty("video") : beginCall("video")} aria-label="Start video call" data-testid="video-call-button"><Video className="h-4 w-4" /></Button>
              <div className="relative">
                <Button size="icon" variant="ghost" onClick={() => setMenuOpen((open) => !open)} aria-label="Conversation actions"><MoreVertical className="h-4 w-4" /></Button>
                {menuOpen && (
                  <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-white/10 bg-[#07090d] p-2 text-xs shadow-xl">
                    <button type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/5" onClick={() => {
                      if (threadId) muteThread.mutate({ threadId, muted: !selected?.muted });
                      if (roomId) muteGroup.mutate({ roomId, muted: !selectedGroup?.muted });
                      setMenuOpen(false);
                    }}><BellOff className="h-3 w-3" /> {selected?.muted || selectedGroup?.muted ? "Unmute" : "Mute"}</button>
                    <button type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/5" onClick={() => {
                      if (threadId) pinThread.mutate({ threadId, pinned: !selected?.pinned });
                      if (roomId) pinGroup.mutate({ roomId, pinned: !selectedGroup?.pinned });
                      setMenuOpen(false);
                    }}><Pin className="h-3 w-3" /> {selected?.pinned || selectedGroup?.pinned ? "Unpin" : "Pin"}</button>
                    <button type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/5" onClick={() => {
                      if (threadId) archiveThread.mutate({ threadId, archived: !selected?.archived });
                      if (roomId) archiveGroup.mutate({ roomId, archived: !selectedGroup?.archived });
                      setMenuOpen(false);
                    }}><Archive className="h-3 w-3" /> {selected?.archived || selectedGroup?.archived ? "Unarchive" : "Archive"}</button>
                    {selected && (
                      <>
                        <button type="button" className="block w-full rounded px-2 py-1.5 text-left hover:bg-white/5" onClick={() => { report.mutate({ targetUserId: selected.peerId, threadId: selected.id, reason: SPRINT95_REPORT_REASONS[0] }); setMenuOpen(false); }}>Report spam</button>
                        <button type="button" className="block w-full rounded px-2 py-1.5 text-left text-rose-300 hover:bg-white/5" onClick={() => { block.mutate({ userId: selected.peerId }); setMenuOpen(false); }}>Block</button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </header>

            {pendingRequest && selected && (
              <div className="border-b border-[#f59e0b]/30 bg-[#f59e0b]/10 p-3 text-sm">
                This is a message request from someone who is not a friend.
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => respond.mutate({ threadId: selected.id, accept: true })}>Accept</Button>
                  <Button size="sm" variant="outline" onClick={() => { respond.mutate({ threadId: selected.id, accept: false }); setPane(null); }}>Decline</Button>
                </div>
              </div>
            )}

            {callState === "active" && (
              <div className="border-b border-white/10 bg-black/40 p-3" data-testid="call-panel">
                <div className="mb-2 flex items-center justify-between text-xs text-amber-200">
                  <span>{partyCallId ? "Party call" : "Private call"} · {timerLabel}</span>
                  {callError && <span className="max-w-[60%] text-right">{callError}</span>}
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
                  <Button size="sm" variant="outline" onClick={() => {
                    const next = !speakerOn;
                    setSpeakerOn(next);
                    if (remoteVideo.current) remoteVideo.current.muted = !next;
                  }}>{speakerOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} Speaker</Button>
                  <Button size="sm" variant="outline" onClick={() => void toggleScreen()}><MonitorUp className="mr-1 h-4 w-4" /> {sharing ? "Sharing" : "Screen share"}</Button>
                  <Button size="sm" variant="destructive" onClick={() => void hangUp()}><PhoneOff className="mr-1 h-4 w-4" /> Hang up</Button>
                </div>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {threadMessages.map((message: any) => (
                <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${message.senderId === user?.id ? "ml-auto bg-[#00ff9d]/15" : "bg-white/5"} ${message.kind === "missed_call" ? "mx-auto max-w-full bg-transparent text-center text-xs text-amber-200" : ""} ${message.pinned ? "border border-[#f59e0b]/40" : ""}`}>
                  {message.replyPreview && (
                    <p className="mb-1 truncate rounded-md bg-black/20 px-2 py-1 text-[11px] text-zinc-400">Reply · {message.replyPreview.content}</p>
                  )}
                  {message.kind === "missed_call" ? (
                    <span>{message.content}</span>
                  ) : message.kind === "image" && message.attachmentUrl ? (
                    <img src={message.attachmentUrl} alt={message.attachmentName || "Photo"} className="max-h-64 rounded-lg" />
                  ) : message.kind === "voice" ? (
                    <VoiceNotePlayer payload={message.attachmentUrl || message.voicePayload || message.ciphertext} label={message.content} />
                  ) : message.encrypted ? "PGP encrypted message" : message.content}
                  {message.linkPreviewUrl && (
                    <a href={message.linkPreviewUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate rounded-md bg-black/20 px-2 py-1 text-[11px] text-cyan-200">
                      {message.linkPreviewTitle || message.linkPreviewUrl}
                    </a>
                  )}
                  {message.editedAt && <span className="ml-2 text-[10px] text-white/35">edited</span>}
                  {message.kind !== "voice" && message.kind !== "image" && message.kind !== "missed_call" && !message.encrypted && message.content && <InlineTranslateButton text={message.content} surface="dm" contentId={message.id} />}
                  {message.burnAfterReading && <span className="ml-2 text-[10px] text-[#f59e0b]">burn after reading</span>}
                  {message.senderId === user?.id && message.kind !== "missed_call" && (
                    <span className="ml-2 text-[10px] text-white/35">{message.readAt ? "Read" : "Sent"}</span>
                  )}
                  {message.kind !== "missed_call" && (
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <button type="button" className="rounded-full bg-black/20 px-1.5 text-[10px]" onClick={() => setReplyTo({ id: message.id, preview: message.encrypted ? "PGP message" : message.content })}>
                        <Reply className="inline h-3 w-3" />
                      </button>
                      {message.senderId === user?.id && message.kind === "text" && !message.deletedAt && (
                        <>
                          <button type="button" className="rounded-full bg-black/20 px-1.5 text-[10px]" onClick={() => setEditing({ id: message.id, content: message.content })}>Edit</button>
                          <button type="button" className="rounded-full bg-black/20 px-1.5 text-[10px]" onClick={() => deleteMessage.mutate({ scope: roomId ? "group" : "dm", messageId: message.id })}>Delete</button>
                        </>
                      )}
                      {SPRINT95_REACTIONS.map((emoji) => {
                        const count = message.reactions?.counts?.[emoji] ?? 0;
                        return (
                          <button
                            key={emoji}
                            type="button"
                            data-hawking-target={`react-${emoji}`}
                            className={`rounded-full px-1.5 text-xs ${count > 0 ? "bg-[#00ff9d]/20" : "bg-black/20"}`}
                            onClick={() => react.mutate({ scope: roomId ? "group" : "dm", messageId: message.id, emoji })}
                          >
                            {emoji}{count > 0 ? ` ${count}` : ""}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
              {(typing.data ?? []).length > 0 && <p className="text-xs text-cyan-200">{typing.data?.map((item) => item.displayName).join(", ")} typing…</p>}
            </div>

            <div className="border-t border-white/10 p-3">
              {editing && (
                <div className="mb-2 flex gap-2">
                  <Input value={editing.content} onChange={(event) => setEditing({ ...editing, content: event.target.value })} className="border-white/10 bg-white/5" />
                  <Button size="sm" onClick={() => editMessage.mutate({ scope: roomId ? "group" : "dm", messageId: editing.id, content: editing.content })}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              )}
              {replyTo && (
                <div className="mb-2 flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-xs text-zinc-400">
                  <span className="truncate">Replying to {replyTo.preview}</span>
                  <button type="button" onClick={() => setReplyTo(null)}>Cancel</button>
                </div>
              )}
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
                <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void sendImage(file);
                  event.target.value = "";
                }} />
                <input ref={gifInput} type="file" accept="image/gif" className="hidden" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void sendImage(file);
                  event.target.value = "";
                }} />
                <Button variant="outline" size="icon" onClick={() => imageInput.current?.click()} aria-label="Send image"><ImagePlus className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" onClick={() => gifInput.current?.click()} aria-label="Send GIF">GIF</Button>
                <Button variant={recording ? "destructive" : "outline"} onClick={() => void toggleRecord()} aria-label="Record voice note">{recording ? "Stop" : "Voice"}</Button>
                <Input
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (pane) setTyping.mutate({ scope: pane.kind, scopeId: pane.id });
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Message"
                  className="border-white/10 bg-white/5"
                />
                <Button onClick={() => void handleSend()} disabled={!text.trim()}><Send className="h-4 w-4" /></Button>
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
      {payload ? <audio controls src={payload} className="h-8 max-w-[180px]" /> : <span>{label}</span>}
    </div>
  );
}
