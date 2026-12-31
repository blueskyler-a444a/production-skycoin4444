import { useState, useRef, useEffect, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { getLoginUrl } from "@/const";
import { ONBOARDING_HOPE_KEY, markOnboardingFlag } from "@/lib/rewardFx";
import { Eye, Lock, Unlock, Trash2 } from "lucide-react";
import { HopeModeSelector } from "@/components/HopeModeSelector";
import { HOPE_MODE_DISCLAIMER, type HopeAssistantMode } from "@shared/hope-ai-modes";
import { finalizeHopeFollowUps } from "@shared/hope-ai-reply";

interface GraySignal { feature: string; score: number; label: string; severity: string; }
const SEVERITY_COLORS: Record<string, string> = {
  low: "bg-green-500/10 text-green-400 border-green-500/20",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  critical: "bg-red-500/10 text-red-400 border-red-500/20",
};

type ToneMode = "empathetic"|"hype"|"mentor"|"savage"|"poetic"|"clinical"|"playful"|"spiritual"|"strategic"|"raw"|"visionary"|"unhinged";
type EmotionalState = "calm"|"focused"|"anxious"|"excited"|"frustrated"|"sad"|"confident"|"lost"|"inspired"|"tired"|"neutral";

interface Message { id: string; role: "user"|"assistant"; content: string; tone?: ToneMode; state?: EmotionalState; followUps?: string[]; innerThought?: string; ts: number; }

const TONE_META: Record<ToneMode, { label: string; emoji: string; color: string; desc: string }> = {
  empathetic:  { label: "Empathetic",  emoji: "💙", color: "text-blue-400",    desc: "Warm, validating, present" },
  hype:        { label: "Hype",        emoji: "🔥", color: "text-orange-400",  desc: "High energy, lets go" },
  mentor:      { label: "Mentor",      emoji: "🧠", color: "text-purple-400",  desc: "Wise, Socratic, structured" },
  savage:      { label: "Savage",      emoji: "⚡", color: "text-yellow-400",  desc: "Blunt, no filter, truth" },
  poetic:      { label: "Poetic",      emoji: "🌙", color: "text-indigo-400",  desc: "Metaphorical, lyrical, deep" },
  clinical:    { label: "Clinical",    emoji: "🔬", color: "text-cyan-400",    desc: "Precise, data-driven" },
  playful:     { label: "Playful",     emoji: "😄", color: "text-pink-400",    desc: "Jokes, light, fun" },
  spiritual:   { label: "Spiritual",   emoji: "✝️", color: "text-amber-400",   desc: "God-first, purpose-driven" },
  strategic:   { label: "Strategic",   emoji: "♟️", color: "text-green-400",   desc: "Chess player, long game" },
  raw:         { label: "Raw",         emoji: "🎯", color: "text-red-400",     desc: "Unfiltered, real, honest" },
  visionary:   { label: "Visionary",   emoji: "🚀", color: "text-sky-400",     desc: "Future-focused, big picture" },
  unhinged:    { label: "Unhinged",    emoji: "🌀", color: "text-fuchsia-400", desc: "Chaotic creative, wild takes" },
};

const STATE_META: Record<EmotionalState, { emoji: string; color: string }> = {
  calm:       { emoji: "😌", color: "text-teal-400" },
  focused:    { emoji: "🎯", color: "text-blue-400" },
  anxious:    { emoji: "😰", color: "text-yellow-400" },
  excited:    { emoji: "🤩", color: "text-orange-400" },
  frustrated: { emoji: "😤", color: "text-red-400" },
  sad:        { emoji: "💙", color: "text-blue-300" },
  confident:  { emoji: "💪", color: "text-green-400" },
  lost:       { emoji: "🌫️", color: "text-gray-400" },
  inspired:   { emoji: "✨", color: "text-purple-400" },
  tired:      { emoji: "😴", color: "text-slate-400" },
  neutral:    { emoji: "🤍", color: "text-gray-300" },
};

export default function HopeAI() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [selectedTone, setSelectedTone] = useState<ToneMode | "auto">("auto");
  // Saving conversation history is opt-in for each page session.
  const [saveHistoryConsent, setSaveHistoryConsent] = useState(false);
  const [currentState, setCurrentState] = useState<EmotionalState>("neutral");
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [showTonePanel, setShowTonePanel] = useState(false);
  const [sessionStartMs] = useState(Date.now());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const failedMessageRef = useRef("");
  const failedMessageIdRef = useRef("");

  const [showGrayArea, setShowGrayArea] = useState(false);
  const [graySignals, setGraySignals] = useState<GraySignal[]>([]);
  const [dominantSignal, setDominantSignal] = useState("");
  const [overallRisk, setOverallRisk] = useState(0);
  const [hopeMode, setHopeMode] = useState("companion");
  const [assistantMode, setAssistantMode] = useState<HopeAssistantMode>("companion");
  const [topicHistory, setTopicHistory] = useState<string[]>([]);
  const [msgCount, setMsgCount] = useState(0);
  const [lastCost, setLastCost] = useState<string | null>(null);
  const [guestRemaining, setGuestRemaining] = useState(3);
  const [guestLocked, setGuestLocked] = useState(false);
  const [revealId, setRevealId] = useState<string | null>(null);
  const [revealedText, setRevealedText] = useState("");
  const aiCredits = trpc.dropship.aiCredits.useQuery(undefined, { enabled: !!user });
  const guestTrialQuery = trpc.hopeAI.guestTrial.useQuery(undefined, { enabled: !user });

  const grayAreaMutation = trpc.hopeAI.grayArea.useMutation({
    onSuccess(data) {
      setGraySignals((data.activeSignals as GraySignal[]) || []);
      setDominantSignal(data.dominantSignal || "");
      setOverallRisk(data.overallRisk || 0);
    }
  });

  // Persistent session ID per browser session
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).slice(2)}`);

  // Load chat history from DB on mount (authenticated users only)
  const { data: savedHistory } = trpc.hopeAI.getChatHistory.useQuery(
    { consent: true, limit: 50, sessionId },
    { enabled: !!user && saveHistoryConsent, staleTime: Infinity }
  );

  const saveMessage = trpc.hopeAI.saveChatMessage.useMutation();
  const clearHistory = trpc.hopeAI.clearChatHistory.useMutation({
    onSuccess: () => setMessages([{
      id: "welcome-cleared", role: "assistant",
      content: "Your saved conversation for this session has been cleared. What would you like to work on next?",
      tone: "empathetic", state: "neutral", ts: Date.now(),
    }]),
  });

  // Restore history when loaded
  useEffect(() => {
    if (savedHistory && savedHistory.length > 0 && messages.length <= 1) {
      const restored = savedHistory.map(m => ({
        id: crypto.randomUUID(),
        role: m.role as "user" | "assistant",
        content: m.content,
        tone: m.tone as ToneMode | undefined,
        state: m.emotionalState as EmotionalState | undefined,
        ts: m.createdAt || Date.now(),
      }));
      setMessages(restored);
    }
  }, [savedHistory]);

  const chatMutation = trpc.hopeAI.chat.useMutation({
    onSuccess(data) {
      const msg: Message = {
        id: crypto.randomUUID(), role: "assistant",
        content: data.message, tone: data.tone as ToneMode,
        state: data.emotionalState as EmotionalState,
        followUps: finalizeHopeFollowUps(data.followUpPrompts || [], data.message, assistantMode),
        innerThought: data.innerThought,
        ts: Date.now(),
      };
      setMessages(prev => [...prev, msg]);
      setRevealId(msg.id);
      failedMessageRef.current = "";
      failedMessageIdRef.current = "";
      setCurrentState(data.emotionalState as EmotionalState);
      setIsLoading(false);
      const billed = data.metering && "displayCost" in data.metering ? data.metering.displayCost : data.metering && "meter" in data.metering ? data.metering.meter.displayCost : null;
      if (billed) setLastCost(billed);
      if (data.guestTrial) {
        setGuestRemaining(data.guestTrial.remaining);
        setGuestLocked(Boolean(data.requiresSignIn || data.guestTrial.exhausted));
      }
      aiCredits.refetch();
      // Persist assistant message to DB
      if (user && saveHistoryConsent) saveMessage.mutate({ consent: true, role: "assistant", content: data.message, tone: data.tone, emotionalState: data.emotionalState, sessionId });
    },
    onError(error) {
      if (failedMessageIdRef.current) {
        setMessages(prev => prev.filter(message => message.id !== failedMessageIdRef.current));
      }
      setIsLoading(false);
      setChatError(error.message || "Hope couldn't reply just now. Please try again.");
      setInput(current => current || failedMessageRef.current);
    },
  });

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, revealedText]);

  useEffect(() => {
    const target = messages.find(msg => msg.id === revealId);
    if (!target) {
      setRevealedText("");
      return;
    }
    setRevealedText("");
    let index = 0;
    const step = Math.max(1, Math.ceil(target.content.length / 48));
    const timer = window.setInterval(() => {
      index = Math.min(target.content.length, index + step);
      setRevealedText(target.content.slice(0, index));
      if (index >= target.content.length) {
        window.clearInterval(timer);
        setRevealId(null);
      }
    }, 16);
    return () => window.clearInterval(timer);
  }, [revealId, messages]);

  useEffect(() => {
    const cmd = new URLSearchParams(window.location.search).get("cmd");
    if (cmd?.trim()) setInput(cmd.trim());
  }, []);

  useEffect(() => {
    if (!user && guestTrialQuery.data && !guestTrialQuery.data.signedIn) {
      setGuestRemaining(guestTrialQuery.data.remaining);
      setGuestLocked(guestTrialQuery.data.exhausted);
    }
  }, [user, guestTrialQuery.data]);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: "welcome", role: "assistant",
        content: "Hey. I'm Hope.\n\nI'm here to help you think, learn, plan, and create. I can adapt my response style to what you need, but I can get things wrong.\n\nWhat would you like to work on today?",
        tone: "empathetic", state: "neutral",
        followUps: ["Tell me what's on your mind", "Show me what you're building", "I just need to think out loud"],
        ts: Date.now(),
      }]);
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
  };

  const handleSend = useCallback(() => {
    if (!input.trim() || isLoading || (!user && guestLocked)) return;
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: input.trim(), ts: Date.now() };
    const history = messages.filter(m => m.role !== "assistant" || m.id !== "welcome").slice(-10).map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setChatError("");
    failedMessageRef.current = userMsg.content;
    failedMessageIdRef.current = userMsg.id;
    setIsLoading(true);
    setMsgCount(c => c + 1);
    // Persist user message to DB
    if (user) {
      if (saveHistoryConsent) saveMessage.mutate({ consent: true, role: "user", content: userMsg.content, sessionId });
      markOnboardingFlag(ONBOARDING_HOPE_KEY);
    }
    const words = userMsg.content.toLowerCase().split(/\s+/).filter(w => w.length > 4);
    setTopicHistory(prev => [...prev.slice(-9), ...words.slice(0, 2)]);
    // Gray Area analysis is explicitly opt-in: never send a second copy by default.
    if (showGrayArea) {
      grayAreaMutation.mutate({
        text: userMsg.content,
        sessionDurationMs: Date.now() - sessionStartMs,
        messageCount: msgCount,
        timeOfDay: new Date().getHours(),
        dayOfWeek: new Date().getDay(),
        topicHistory,
      });
    }
    chatMutation.mutate({
      messageText: userMsg.content,
      conversationHistory: history,
      overrideTone: selectedTone === "auto" ? undefined : selectedTone,
      assistantMode,
      // Do not collect or transmit keystroke cadence, backspaces, or behavioral telemetry.
      signals: { lastEmotionalState: currentState },
    });
  }, [input, isLoading, messages, selectedTone, sessionStartMs, currentState, showGrayArea, msgCount, topicHistory, user, sessionId, saveMessage, grayAreaMutation, chatMutation, assistantMode, guestLocked, saveHistoryConsent]);

  const sm = STATE_META[currentState];
  const activeTones = (Object.keys(TONE_META) as ToneMode[]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#050510] text-white flex flex-col">
      {/* ═══ CINEMATIC HOPE AI HEADER ═══ */}
      <div className="border-b border-fuchsia-500/20" style={{ background: 'oklch(0.07 0.04 290 / 0.95)', backdropFilter: 'blur(24px)' }}>
        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" aria-label="Back to home" className="shrink-0 text-white/40 hover:text-white/70 text-sm transition-colors">← Back</Link>
            <div className="hidden h-4 w-px bg-white/20 sm:block" />
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-base font-black shadow-lg" style={{ background: 'linear-gradient(135deg, oklch(0.65 0.30 305), oklch(0.65 0.28 200))', boxShadow: '0 0 20px oklch(0.65 0.30 305 / 0.4)' }}>H</div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-[#050510] animate-pulse" />
              </div>
              <div>
                <div className="font-black text-sm text-rainbow-fast">Hope AI</div>
                <div className="text-[10px] font-medium desc-metallic truncate">Emotionally Intelligent Companion</div>
              </div>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {/* AI-estimated state: informational only, not a diagnosis. */}
            <div className="flex items-center gap-2 rounded-full px-3 py-1.5 border border-fuchsia-500/20" style={{ background: 'oklch(0.12 0.04 290)' }} title="A fallible AI estimate based on the conversation, not a diagnosis">
              <span className="text-sm">{sm.emoji}</span>
              <span className={`text-xs font-bold capitalize ${sm.color}`}>{currentState} · AI estimate</span>
            </div>
            {/* Tone indicator */}
            {selectedTone !== "auto" && (
              <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 border border-fuchsia-500/20" style={{ background: 'oklch(0.12 0.04 290)' }}>
                <span className="text-sm">{TONE_META[selectedTone].emoji}</span>
                <span className={`text-xs font-bold ${TONE_META[selectedTone].color}`}>{TONE_META[selectedTone].label}</span>
              </div>
            )}
            {user && <Button variant="outline" size="sm" aria-pressed={saveHistoryConsent} onClick={() => setSaveHistoryConsent(value => !value)} className={`text-xs ${saveHistoryConsent ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-white/15 bg-white/5 text-white/60"}`}>
              {saveHistoryConsent ? "Chat saving: On" : "Chat saving: Off"}
            </Button>}
            {user && <Button variant="outline" size="sm" disabled={clearHistory.isPending} onClick={() => { if (window.confirm("Clear your saved HOPE AI conversation for this session?")) clearHistory.mutate({ sessionId }); }} className="text-xs border-white/15 bg-white/5 text-white/60">
              <Trash2 className="w-3 h-3 mr-1" /> Clear chat
            </Button>}
            <Button variant="outline" size="sm" onClick={() => setShowTonePanel(!showTonePanel)} className="text-xs border-fuchsia-500/30 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-300">
              {selectedTone === "auto" ? "🎭 Auto Tone" : "🎭 Change Tone"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowGrayArea(!showGrayArea)}
              className={`text-xs gap-1 ${showGrayArea ? "border-red-500/40 text-red-400 bg-red-500/10" : "border-white/20 bg-white/5 hover:bg-white/10"}`}>
              <Eye className="w-3 h-3" />
              {showGrayArea ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              Gray Area
            </Button>
          </div>
        </div>
      </div>

      <div className="border-b border-cyan-500/10 bg-[#070b14] px-4 py-3" data-testid="hope-specialized-modes">
        <div className="mx-auto max-w-4xl space-y-2">
          <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-300">SPECIALIZED MODES</p>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#070b14] to-transparent sm:hidden" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[#070b14] to-transparent sm:hidden" />
            <HopeModeSelector value={assistantMode} onChange={setAssistantMode} />
          </div>
          <p className="text-[11px] leading-5 text-zinc-500">{HOPE_MODE_DISCLAIMER}</p>
        </div>
      </div>

      {/* Mode Nav */}
      <div className="border-b border-white/5 bg-[#0a0a1a]/60 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto py-2 [-ms-overflow-style:none] [scrollbar-width:none]">
            {([
              { id: "companion", label: "Companion", emoji: "💜", desc: "Warm, supportive conversation", tone: "empathetic" as ToneMode },
              { id: "coding", label: "Coding", emoji: "💻", desc: "Structured problem-solving style", tone: "strategic" as ToneMode },
              { id: "business", label: "Business", emoji: "📊", desc: "Practical strategy and planning", tone: "strategic" as ToneMode },
              { id: "education", label: "Education", emoji: "🎓", desc: "Patient, step-by-step explanations", tone: "mentor" as ToneMode },
              { id: "translation", label: "Translation", emoji: "🌐", desc: "Clear and precise wording", tone: "clinical" as ToneMode },
              { id: "research", label: "Research", emoji: "🔭", desc: "Analytical, evidence-aware responses", tone: "clinical" as ToneMode },
              { id: "reflection", label: "Reflection", emoji: "🧠", desc: "Gentle reflection, not therapy", tone: "empathetic" as ToneMode },
              { id: "coach", label: "Coach", emoji: "🔥", desc: "Encouragement and accountability", tone: "hype" as ToneMode },
              { id: "advisor", label: "Advisor", emoji: "💡", desc: "Trade-offs and decision support", tone: "strategic" as ToneMode },
              { id: "creative", label: "Creative", emoji: "🎨", desc: "Playful brainstorming", tone: "playful" as ToneMode },
              { id: "mentor", label: "Mentor", emoji: "⭐", desc: "Guidance and thoughtful questions", tone: "mentor" as ToneMode },
            ] as const).map(mode => (
              <button
                key={mode.id}
                onClick={() => { setHopeMode(mode.id); setSelectedTone(mode.tone); }}
                className={`flex min-w-max shrink-0 items-center gap-1.5 overflow-visible px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  hopeMode === mode.id
                    ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30"
                    : "text-white/40 hover:text-white/70 hover:bg-white/5"
                }`}
              >
                <span>{mode.emoji}</span>
                <span>{mode.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tone Panel */}
      {showTonePanel && (
        <div className="border-b border-white/10 bg-[#0a0a1a]/90 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="text-xs text-white/40 mb-3 uppercase tracking-wider">Select Hope's Tone — or let her decide</div>
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-13 gap-2">
              <button onClick={() => { setSelectedTone("auto"); setShowTonePanel(false); }}
                className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all text-xs ${selectedTone === "auto" ? "border-fuchsia-500 bg-fuchsia-500/20" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                <span className="text-lg">🎭</span>
                <span className="text-white/70">Auto</span>
              </button>
              {activeTones.map(tone => {
                const tm = TONE_META[tone];
                return (
                  <button key={tone} onClick={() => { setSelectedTone(tone); setShowTonePanel(false); }}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border transition-all text-xs ${selectedTone === tone ? "border-fuchsia-500 bg-fuchsia-500/20" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                    <span className="text-lg">{tm.emoji}</span>
                    <span className={`${tm.color} font-medium`}>{tm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Gray Area HUD Sidebar */}
      {showGrayArea && (
        <div className="fixed right-4 top-24 z-30 w-[min(18rem,calc(100vw-2rem))] bg-[#0a0a1a]/95 border border-red-500/20 rounded-2xl p-4 space-y-3 backdrop-blur-xl shadow-2xl shadow-red-500/5 max-h-[calc(100vh-120px)] overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold text-red-400 uppercase tracking-widest">Gray Area</span>
            </div>
            <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 rounded-full px-2 py-0.5">Risk: {overallRisk}</span>
          </div>
          {dominantSignal && (
            <div className="px-3 py-2 rounded-lg bg-red-500/5 border border-red-500/10">
              <p className="text-[10px] text-red-400/50 uppercase tracking-widest mb-0.5">Dominant Signal</p>
              <p className="text-xs text-red-300 font-medium">{dominantSignal}</p>
            </div>
          )}
          <div>
            <div className="flex justify-between text-[10px] text-white/30 mb-1"><span>Overall Risk</span><span>{overallRisk}/100</span></div>
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${overallRisk}%`, background: overallRisk > 70 ? "#ef4444" : overallRisk > 40 ? "#f97316" : "#22c55e" }} />
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-[10px] text-white/20 uppercase tracking-widest">Active Signals</p>
            {graySignals.length === 0 ? (
              <p className="text-[10px] text-white/20 italic">Send a message to activate scan...</p>
            ) : graySignals.map((sig, i) => (
              <div key={i} className={`px-2.5 py-1.5 rounded-lg border text-[10px] ${SEVERITY_COLORS[sig.severity] || SEVERITY_COLORS.low}`}>
                <div className="flex justify-between"><span className="font-medium">{sig.feature}</span><span className="opacity-60">{sig.score}</span></div>
                <div className="opacity-60 mt-0.5">{sig.label}</div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-white/55 leading-relaxed pt-2 border-t border-white/10">Opt-in analysis sends the message and limited session context to the server for processing. Emotional signals are estimates, not diagnoses, and may be wrong. Do not use this as medical or crisis care.</p>
        </div>
      )}

      {/* Messages */}
      <div className="px-4 py-2 text-center text-[10px] text-white/40 bg-white/[0.02] border-b border-white/5">AI-generated support and information can be inaccurate. Hope is not a therapist, doctor, financial adviser, or emergency service.</div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="flex gap-3 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex-shrink-0 flex items-center justify-center text-xs font-bold mt-1">H</div>
                  <div className="space-y-2">
                    <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-white/90">{msg.id === revealId ? revealedText : msg.content}</p>
                    </div>
                    {/* Tone + State badges */}
                    {(msg.tone || msg.state) && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {msg.tone && <span className={`text-xs ${TONE_META[msg.tone]?.color || "text-white/40"}`}>{TONE_META[msg.tone]?.emoji} {TONE_META[msg.tone]?.label}</span>}
                        {msg.state && <span className={`text-xs ${STATE_META[msg.state]?.color || "text-white/40"}`}>{STATE_META[msg.state]?.emoji} {msg.state}</span>}
                      </div>
                    )}
                    {/* Inner thought (subtle) */}
                    {msg.innerThought && (
                      <div className="text-xs text-white/20 italic pl-1">💭 {msg.innerThought}</div>
                    )}
                    {/* Follow-up prompts */}
                    {msg.followUps && msg.followUps.length > 0 && msg.id !== revealId && (
                      <div className="relative mt-1">
                        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none]">
                          {msg.followUps.map((fp, i) => (
                            <button key={i} onClick={() => { setInput(fp); textareaRef.current?.focus(); }}
                              className="shrink-0 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1 text-white/60 hover:text-white/90 transition-all">
                              {fp}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {msg.role === "user" && (
                <div className="max-w-[75%] bg-gradient-to-br from-fuchsia-600/30 to-cyan-600/30 border border-fuchsia-500/30 rounded-2xl rounded-tr-sm px-4 py-3">
                  <p className="text-sm leading-relaxed text-white/90 whitespace-pre-wrap">{msg.content}</p>
                </div>
              )}
            </div>
          ))}
          {messages.length === 1 && messages[0]?.id === "welcome" && user && (
            <div className="ml-11 space-y-3">
              <p className="text-xs uppercase tracking-wider text-white/40">A few ways to begin</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { label: "💻 Build something", prompt: "Help me break a project idea into clear first steps." },
                  { label: "📚 Learn a skill", prompt: "Teach me a useful skill step by step, starting with the basics." },
                  { label: "📈 Plan my business", prompt: "Help me think through a business idea, its customers, and the next test." },
                  { label: "🎨 Create something", prompt: "Let's brainstorm an original creative idea and shape it into a plan." },
                  { label: "🧠 Think it through", prompt: "I have something on my mind. Help me sort the facts, feelings, and options." },
                ].map(item => (
                  <button key={item.label} onClick={() => { setInput(item.prompt); textareaRef.current?.focus(); }}
                    className="text-left rounded-xl border border-white/10 bg-white/[0.03] hover:bg-fuchsia-500/10 hover:border-fuchsia-500/30 px-3 py-2 text-xs text-white/75 transition-colors">
                    {item.label}<span className="block text-[10px] text-white/35 mt-1">Start with a guided prompt</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {chatError && (
            <div role="alert" className="ml-11 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              <p>Hope couldn't reply just now. {chatError}</p>
              <p className="text-xs text-red-200/70 mt-1">Your message is back in the input so you can edit it or try again.</p>
              <div className="mt-2 flex gap-3">
                <button onClick={() => { setChatError(""); handleSend(); }} className="text-xs underline">Retry</button>
                <button onClick={() => { setChatError(""); textareaRef.current?.focus(); }} className="text-xs underline">Dismiss</button>
              </div>
            </div>
          )}
          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex-shrink-0 flex items-center justify-center text-xs font-bold">H</div>
              <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center">
                  <div className="w-2 h-2 rounded-full bg-fuchsia-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-2 h-2 rounded-full bg-fuchsia-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-2 h-2 rounded-full bg-fuchsia-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-white/10 bg-[#0a0a1a]/80 backdrop-blur-xl sticky bottom-0">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                enterKeyHint="send"
                placeholder={user ? "Tell Hope what's on your mind..." : guestLocked ? "Sign in to keep talking with Hope..." : `Guest trial · ${guestRemaining} free message${guestRemaining === 1 ? "" : "s"} left`}
                disabled={isLoading || (!user && guestLocked)}
                rows={1}
                className="resize-none bg-white/5 border-white/20 text-white placeholder:text-white/30 rounded-2xl pr-4 min-h-[48px] max-h-[200px] focus:border-fuchsia-500/50 transition-all"
                style={{ height: "auto" }}
              />
            </div>
            <Button onClick={handleSend} disabled={!input.trim() || isLoading || (!user && guestLocked)}
              className="bg-gradient-to-r from-fuchsia-600 to-cyan-600 hover:from-fuchsia-500 hover:to-cyan-500 text-white rounded-2xl px-5 h-12 font-medium transition-all">
              {isLoading ? "..." : "Send"}
            </Button>
          </div>
          <p className="text-[10px] text-white/40 mt-2 px-1">Messages are sent to the service to generate replies. Signed-in chat history may be saved to your account. Avoid sharing passwords, payment details, or highly sensitive information.</p>
          <p className="text-[10px] text-fuchsia-200/70 mt-1 px-1">
            HOPE AI is metered at Groq cost + 25%. Last turn {lastCost ?? "—"}. Credits ${aiCredits.data?.balanceUsd?.toFixed(4) ?? "0.0000"}.
            {" "}<Link href="/token-store" className="underline">Top up SKY444T</Link>
          </p>
          <div className="flex items-center justify-between mt-2 px-1">
            <p className="text-xs text-white/45">Enter to send · Shift+Enter for a new line. Hope responds to the words you choose to share.</p>
            {!user && <Link href={getLoginUrl()} className="text-xs text-fuchsia-400 hover:text-fuchsia-300">{guestLocked ? "Sign in to continue →" : `${guestRemaining} guest messages left · Sign in for saved history →`}</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}
