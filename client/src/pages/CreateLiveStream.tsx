import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import WebRTCBroadcaster from "@/components/WebRTCBroadcaster";
import {
  Radio, MessageSquare, ChevronLeft, Eye,
  Settings, Send, Flame
} from "lucide-react";

const CATEGORIES = ["Gaming", "Music", "Just Chatting", "Crypto", "Art", "Education", "Sports", "Technology", "AMA", "Trading"];

export default function CreateLiveStream() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Just Chatting");
  const [streamId, setStreamId] = useState<number | null>(null);
  const [chatMsg, setChatMsg] = useState("");
  const hasStoredRecord = streamId !== null;

  const createStream = trpc.stream.create.useMutation({
    onSuccess: (data) => {
      if (!data.success) {
        toast.error(data.message);
        return;
      }
      if (!data.streamId) {
        toast.error("The server did not return a stored room ID.");
        return;
      }
      setStreamId(data.streamId);
      toast.success("Stored room created. Live video ingest is not configured.");
    },
    onError: () => {
      toast.error("Could not create the stored room. Try again.");
    },
  });

  const endStream = trpc.stream.end.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      setStreamId(null);
      toast.info("Stored room closed.");
      navigate("/streaming");
    },
    onError: () => toast.error("Could not close the stored room. Try again."),
  });

  const chat = trpc.stream.chat.useQuery(
    { streamId: streamId ?? 0, limit: 100 },
    { enabled: streamId !== null, refetchInterval: 3000 },
  );
  const sendChat = trpc.stream.sendChat.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error("Could not save your chat message.");
        return;
      }
      setChatMsg("");
      void chat.refetch();
    },
    onError: () => toast.error("Could not save your chat message. Try again."),
  });

  const handleCreateRoom = () => {
    if (!isAuthenticated) { window.location.href = getLoginUrl(); return; }
    if (!title.trim()) { toast.error("Please enter a stream title"); return; }
    if (hasStoredRecord || createStream.isPending) return;
    createStream.mutate({ title, category, description: `${category} stream by ${user?.name}` });
  };

  const handleCloseRoom = () => {
    if (streamId !== null && !endStream.isPending) endStream.mutate({ streamId });
  };

  const handleSendChat = () => {
    if (!chatMsg.trim() || streamId === null || sendChat.isPending) return;
    sendChat.mutate({ streamId, message: chatMsg.trim() });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07050f] flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-40 border-b border-white/5 bg-[#07050f]/95 backdrop-blur px-4 py-2.5 flex flex-wrap items-center gap-2">
        <Link href="/streaming">
          <Button variant="ghost" size="sm" className="gap-1 text-slate-400 hover:text-white">
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
        <Badge className={`text-xs font-mono ${hasStoredRecord ? "bg-slate-500/20 text-slate-300 border-slate-500/30" : "bg-white/5 text-slate-400 border-white/10"}`}>
          {hasStoredRecord ? "Stored room" : "Room setup"}
        </Badge>
        {hasStoredRecord && (
          <span className="flex items-center gap-1 text-xs text-slate-400">
            <Eye className="h-3.5 w-3.5" /> Room #{streamId} · no broadcast
          </span>
        )}
        <div className="hidden sm:block flex-1" />
        <Button
          size="sm"
          onClick={hasStoredRecord ? handleCloseRoom : handleCreateRoom}
          disabled={createStream.isPending || endStream.isPending || (!hasStoredRecord && !title.trim())}
          className={hasStoredRecord
            ? "ml-auto bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30"
            : "ml-auto bg-red-500 hover:bg-red-600 text-white font-bold gap-1.5 whitespace-nowrap"
          }
        >
          {hasStoredRecord ? (
            "Close Room"
          ) : (
            <><Radio className="h-4 w-4 shrink-0" /> Create stored room</>
          )}
        </Button>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Main — broadcaster */}
        <div className="flex-1 p-4 overflow-y-auto">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* WebRTC Broadcaster */}
            <WebRTCBroadcaster
              hasStoredRecord={hasStoredRecord}
              isBusy={createStream.isPending || endStream.isPending}
              onCreateRoom={handleCreateRoom}
              onCloseRoom={handleCloseRoom}
            />

            {/* Stream Setup (only before going live) */}
            {!hasStoredRecord && (
              <div className="bg-[#0e0a1a]/80 border border-white/5 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Settings className="w-4 h-4 text-purple-400" /> Room Settings
                </h3>

                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-400">Stream Title *</Label>
                  <Input
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="What are you streaming today?"
                    className="bg-white/5 border-white/10 text-white placeholder:text-slate-600 h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-400">Category</Label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(c => (
                      <button
                        key={c}
                        onClick={() => setCategory(c)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                          category === c
                            ? "border-purple-500/50 bg-purple-500/10 text-purple-300"
                            : "border-white/10 text-slate-500 hover:border-white/20 hover:text-slate-300"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-purple-500/5 border border-purple-500/10 rounded-xl p-3">
                  <p className="text-xs font-semibold text-purple-400 mb-2">Preview and room status</p>
                  <ul className="text-xs text-slate-500 space-y-1">
                    <li>Camera and microphone are only previewed in this browser.</li>
                    <li>Creating a room does not start a broadcast; no media provider is connected.</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Live stats */}
            {hasStoredRecord && (
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Room", value: `#${streamId}`, icon: Eye, color: "text-blue-400" },
                  { label: "Viewers", value: "Unavailable", icon: Flame, color: "text-orange-400" },
                  { label: "Broadcast", value: "Not connected", icon: Radio, color: "text-red-400" },
                ].map(stat => (
                  <div key={stat.label} className="bg-[#0e0a1a]/80 border border-white/5 rounded-xl p-3 text-center">
                    <stat.icon className={`w-5 h-5 mx-auto mb-1 ${stat.color}`} />
                    <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-xs text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat sidebar */}
        <div className="flex h-64 w-full shrink-0 flex-col border-t border-white/5 bg-[#0a0614] lg:h-auto lg:w-72 lg:border-l lg:border-t-0">
          <div className="p-3 border-b border-white/5 flex items-center justify-between">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-400" /> Stored room chat
            </span>
            {hasStoredRecord && (
              <Badge className="bg-slate-500/10 text-slate-300 border-slate-500/20 text-xs">Stored</Badge>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0" aria-live="polite">
            {!hasStoredRecord ? (
              <div className="text-center py-8">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                <p className="text-xs text-slate-600">Create a stored room to use its persistent chat.</p>
              </div>
            ) : chat.isPending ? (
              <p role="status" className="text-xs text-slate-500">Loading room chat…</p>
            ) : chat.isError ? (
              <p role="alert" className="text-xs text-amber-300">Room chat could not load.</p>
            ) : (chat.data ?? []).length === 0 ? (
              <p className="text-xs text-slate-600 text-center py-4">No messages yet.</p>
            ) : (
              (chat.data ?? []).map(msg => (
                <div key={msg.id} className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded-full bg-purple-600 flex items-center justify-center shrink-0 text-[10px] text-white font-bold">
                    {(msg.user?.displayName || msg.user?.name || "U")[0]}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-purple-400 mr-1">{msg.user?.displayName || msg.user?.name || `User ${msg.userId}`}</span>
                    <span className="text-xs text-slate-300">{msg.message}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-3 border-t border-white/5">
            <div className="flex gap-2">
              <Input
                value={chatMsg}
                aria-label="Room chat message"
                onChange={e => setChatMsg(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder={hasStoredRecord ? "Say something..." : "Create a stored room to chat"}
                disabled={!hasStoredRecord || sendChat.isPending}
                className="bg-white/5 border-white/10 text-white placeholder:text-slate-600 text-xs h-9"
              />
              <Button
                size="sm"
                onClick={handleSendChat}
                disabled={!chatMsg.trim() || !hasStoredRecord || sendChat.isPending}
                className="h-9 w-9 p-0 bg-purple-500/20 hover:bg-purple-500/40 border border-purple-500/30"
              >
                <Send className="w-3.5 h-3.5 text-purple-400" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
