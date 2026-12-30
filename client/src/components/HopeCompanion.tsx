/**
 * HopeCompanion — Floating AI Emotional Intelligence Widget
 * Persistent companion that reads emotional signals and offers support
 */

import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Heart, X, Minimize2, Maximize2, Send, Sparkles, Brain } from "lucide-react";
import { useModalOpen } from "@/lib/modalLock";
import { setHopePanelOpen } from "@/lib/hopePanel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { HopeModeSelector } from "@/components/HopeModeSelector";
import { finalizeHopeFollowUps } from "@shared/hope-ai-reply";
import type { HopeAssistantMode } from "@shared/hope-ai-modes";

interface HopeMessage {
  id: string;
  role: "hope" | "user";
  content: string;
  timestamp: Date;
  emotion?: string;
  supportType?: string;
  followUps?: string[];
}

const HOPE_GREETINGS = [
  "Hey, I'm Hope. What's up?",
  "Hey. How's your night going?",
  "I'm here. What do you want to talk about?",
  "Hey, glad you stopped by.",
  "I'm Hope. Say whatever's on your mind.",
];

const QUICK_CHIPS = ["I need support", "I'm anxious", "Just venting", "I'm grateful"];

const EMOTION_COLORS: Record<string, string> = {
  joy: "text-yellow-400",
  sadness: "text-blue-400",
  anxiety: "text-orange-400",
  anger: "text-red-400",
  neutral: "text-gray-400",
  hope: "text-[#00ff9d]",
  love: "text-[#f59e0b]",
  fear: "text-amber-400",
};

function useIsMobileSheet() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return mobile;
}

function useVisualViewportBox(active: boolean) {
  const [box, setBox] = useState({ top: 0, height: typeof window !== "undefined" ? window.innerHeight : 0 });
  useEffect(() => {
    if (!active) return;
    const sync = () => {
      const viewport = window.visualViewport;
      if (viewport) setBox({ top: viewport.offsetTop, height: viewport.height });
      else setBox({ top: 0, height: window.innerHeight });
    };
    sync();
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [active]);
  return box;
}

function useTypewriter(text: string, enabled: boolean) {
  const [visible, setVisible] = useState(enabled ? "" : text);
  useEffect(() => {
    if (!enabled) {
      setVisible(text);
      return;
    }
    setVisible("");
    let index = 0;
    const step = Math.max(1, Math.ceil(text.length / 48));
    const timer = window.setInterval(() => {
      index = Math.min(text.length, index + step);
      setVisible(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, 16);
    return () => window.clearInterval(timer);
  }, [text, enabled]);
  return visible;
}

function ChipScroller({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <div className="relative" data-testid={testId}>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#10141c] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[#10141c] to-transparent" />
      <div className="flex gap-1.5 overflow-x-auto px-3 py-1 scroll-x [-webkit-overflow-scrolling:touch]">
        {children}
      </div>
    </div>
  );
}

export function HopeCompanion() {
  const modalOpen = useModalOpen();
  const isMobile = useIsMobileSheet();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<HopeMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState("neutral");
  const [pulseCount, setPulseCount] = useState(0);
  const [assistantMode, setAssistantMode] = useState<HopeAssistantMode>("companion");
  const [chatError, setChatError] = useState("");
  const [revealId, setRevealId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const failedTextRef = useRef("");
  const failedUserIdRef = useRef("");
  const viewport = useVisualViewportBox(isOpen && isMobile);

  const chatMutation = trpc.sprint105.hubChat.useMutation();

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isOpen) setPulseCount((c) => c + 1);
    }, 30000);
    return () => clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, revealId]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const greeting = HOPE_GREETINGS[Math.floor(Math.random() * HOPE_GREETINGS.length)];
      setMessages([
        {
          id: "greeting",
          role: "hope",
          content: greeting,
          timestamp: new Date(),
          emotion: "hope",
        },
      ]);
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    setHopePanelOpen(isOpen);
    if (!isOpen || !isMobile) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      setHopePanelOpen(false);
    };
  }, [isOpen, isMobile]);

  useEffect(() => () => setHopePanelOpen(false), []);

  const sendMessage = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    const userId = `user-${Date.now()}`;
    const userMsg: HopeMessage = {
      id: userId,
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatError("");
    failedTextRef.current = trimmed;
    failedUserIdRef.current = userId;
    setIsTyping(true);

    try {
      const history = messages
        .filter((m) => m.role !== "hope" || m.id !== "greeting")
        .slice(-8)
        .map((m) => ({ role: m.role === "user" ? "user" as const : "assistant" as const, content: m.content }));

      const result = await chatMutation.mutateAsync({
        messageText: trimmed,
        conversationHistory: history,
      });

      setCurrentEmotion("hope");
      const content = result.message || getDefaultResponse("hope");
      const hopeMsg: HopeMessage = {
        id: `hope-${Date.now()}`,
        role: "hope",
        content,
        timestamp: new Date(),
        emotion: "hope",
        supportType: result.feature,
        followUps: finalizeHopeFollowUps(result.followUpPrompts || [], content, assistantMode).slice(0, 3),
      };
      setRevealId(hopeMsg.id);
      setMessages((prev) => [...prev, hopeMsg]);
      failedTextRef.current = "";
      failedUserIdRef.current = "";
    } catch {
      setMessages((prev) => prev.filter((message) => message.id !== failedUserIdRef.current));
      setChatError("Hope couldn't reply just now. Your message is still here if you want to retry.");
      setInput((current) => current || failedTextRef.current);
    } finally {
      setIsTyping(false);
    }
  };

  const getDefaultResponse = (emotion?: string): string => {
    const responses: Record<string, string> = {
      sadness: "I hear you. You don't have to carry this alone.",
      anxiety: "Take a breath with me. You're safe right now.",
      anger: "That frustration makes sense. I'm not dismissing it.",
      joy: "Love seeing you like this. What's going well?",
      fear: "Fear is real. What's worrying you most?",
      neutral: "I'm here. Tell me more.",
      hope: "There's something strong in holding onto hope.",
    };
    return responses[emotion || "neutral"] || responses.neutral;
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  if (modalOpen) return null;

  const lastHope = [...messages].reverse().find((msg) => msg.role === "hope");
  const sheetOpen = isOpen && isMobile && !isMinimized;

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`fixed bottom-[5.75rem] left-3 z-40 h-12 w-12 rounded-full bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] shadow-lg shadow-[#00ff9d]/30 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 md:bottom-6 md:left-auto md:right-6 md:h-14 md:w-14 ${
            pulseCount > 0 ? "animate-pulse" : ""
          }`}
          title="Talk to Hope"
          data-testid="hope-companion-open"
        >
          <Heart className="w-6 h-6 text-white" fill="white" />
          {pulseCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#f59e0b] rounded-full border-2 border-background animate-bounce" />
          )}
        </button>
      )}

      {isOpen && (
        <div
          data-testid="hope-companion-panel"
          className={
            sheetOpen
              ? "fixed inset-x-0 z-[120] flex flex-col bg-[#10141c] shadow-2xl shadow-[#00ff9d]/20"
              : `fixed z-[120] flex flex-col bg-[#10141c] border border-[#00ff9d]/30 shadow-2xl shadow-[#00ff9d]/20 transition-all duration-300 ${
                  isMobile
                    ? "left-0 right-0 bottom-0 rounded-t-2xl"
                    : "bottom-6 right-6 w-80 max-w-[calc(100vw-2rem)] rounded-2xl"
                } ${isMinimized ? "h-14" : isMobile ? "h-[min(480px,calc(100dvh-1rem))]" : "h-[480px]"}`
          }
          style={
            sheetOpen
              ? {
                  top: viewport.top,
                  height: viewport.height,
                  paddingTop: "env(safe-area-inset-top, 0px)",
                  paddingBottom: "env(safe-area-inset-bottom, 0px)",
                }
              : isMobile
                ? { paddingBottom: "env(safe-area-inset-bottom, 0px)" }
                : undefined
          }
        >
          <div className={`flex items-center gap-3 px-4 py-3 border-b border-[#00ff9d]/20 bg-gradient-to-r from-[#00ff9d]/15 to-[#f59e0b]/15 ${sheetOpen ? "" : "rounded-t-2xl"}`}>
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] flex items-center justify-center">
                <Heart className="w-4 h-4 text-white" fill="white" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-[#10141c]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-white">Hope</span>
                <Badge variant="outline" className="text-[10px] px-1 py-0 border-[#00ff9d]/40 text-[#00ff9d]">
                  AI
                </Badge>
              </div>
              <div className="flex items-center gap-1">
                <span className={`text-[10px] ${EMOTION_COLORS[currentEmotion] || "text-gray-400"}`}>
                  {currentEmotion !== "neutral" ? `Sensing: ${currentEmotion}` : "Here for you"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
                aria-label={isMinimized ? "Expand Hope" : "Minimize Hope"}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
                aria-label="Close Hope"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-[#00ff9d]/20">
                {messages.map((msg) => (
                  <HopeBubble
                    key={msg.id}
                    msg={msg}
                    reveal={msg.id === revealId}
                    onRevealDone={() => setRevealId((current) => (current === msg.id ? null : current))}
                  />
                ))}

                {isTyping && (
                  <div className="flex justify-start" data-testid="hope-typing-indicator">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] flex items-center justify-center mr-2 mt-0.5">
                      <Heart className="w-3 h-3 text-white" fill="white" />
                    </div>
                    <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-sm px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-[#00ff9d] rounded-full animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 bg-[#00ff9d] rounded-full animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 bg-[#00ff9d] rounded-full animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {lastHope?.followUps && lastHope.followUps.length > 0 && !isTyping && (
                <ChipScroller testId="hope-followup-chips">
                  {lastHope.followUps.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendMessage(chip)}
                      className="flex-shrink-0 text-[10px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 transition-colors whitespace-nowrap"
                    >
                      {chip}
                    </button>
                  ))}
                </ChipScroller>
              )}

              <div className="pt-1">
                <ChipScroller testId="hope-mode-chips">
                  <HopeModeSelector compact value={assistantMode} onChange={setAssistantMode} />
                </ChipScroller>
              </div>

              <ChipScroller testId="hope-quick-chips">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setInput(chip)}
                    className="flex-shrink-0 text-[10px] px-2.5 py-1 rounded-full bg-[#00ff9d]/10 border border-[#00ff9d]/20 text-[#00ff9d] hover:bg-[#00ff9d]/20 transition-colors whitespace-nowrap"
                  >
                    {chip}
                  </button>
                ))}
              </ChipScroller>

              {chatError && (
                <div role="alert" className="mx-3 mb-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-100">
                  <p>{chatError}</p>
                  <button
                    type="button"
                    className="mt-1 underline"
                    onClick={() => void sendMessage(failedTextRef.current || input)}
                  >
                    Retry
                  </button>
                </div>
              )}

              <form onSubmit={onSubmit} className="p-3 pt-1 flex gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Talk to Hope..."
                  enterKeyHint="send"
                  className="flex-1 min-h-[40px] max-h-[80px] text-sm resize-none bg-white/5 border-white/10 text-white placeholder:text-gray-500 rounded-xl focus:border-[#00ff9d]/50"
                  rows={1}
                />
                <Button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  size="icon"
                  aria-label="Send message"
                  className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] hover:from-[#00ff9d] hover:to-[#f59e0b] flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>

              <div className="px-3 pb-3 flex items-center justify-center gap-1">
                <Sparkles className="w-3 h-3 text-[#00ff9d]/50" />
                <Link href="/hope" className="text-[10px] text-[#00ff9d]/80 underline">Open HOPE hub</Link>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

function HopeBubble({
  msg,
  reveal,
  onRevealDone,
}: {
  msg: HopeMessage;
  reveal: boolean;
  onRevealDone: () => void;
}) {
  const visible = useTypewriter(msg.content, reveal && msg.role === "hope");
  useEffect(() => {
    if (reveal && visible === msg.content) onRevealDone();
  }, [reveal, visible, msg.content, onRevealDone]);

  return (
    <div className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
      {msg.role === "hope" && (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#00ff9d] to-[#f59e0b] flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
          <Heart className="w-3 h-3 text-white" fill="white" />
        </div>
      )}
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
          msg.role === "user"
            ? "bg-[#00ff9d]/80 text-[#07090d] rounded-br-sm"
            : "bg-white/5 text-gray-200 rounded-bl-sm border border-white/5"
        }`}
      >
        {visible}
        {msg.supportType && visible === msg.content && (
          <div className="mt-1 flex items-center gap-1">
            <Brain className="w-3 h-3 text-[#00ff9d]" />
            <span className="text-[10px] text-[#00ff9d]">{msg.supportType}</span>
          </div>
        )}
      </div>
    </div>
  );
}
