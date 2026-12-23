/**
 * AlwaysOnVoice — compact voice status that stays inside the header chrome.
 *
 * - Starts MUTED; the header control unmutes voice commands
 * - The muted state does not float over the navigation border
 * - Live transcript appears only while listening
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { Mic, Loader2, Radio, VolumeX, Volume2 } from "lucide-react";
import { useGlobalVoiceEngine } from "@/hooks/useGlobalVoiceEngine";

// Module-level mute state so it persists across re-renders
let _muted = true; // starts muted

function dispatchMute(next: boolean) {
  if ((window as any).__skyVoiceA11y) {
    window.dispatchEvent(new CustomEvent("voice-a11y-toggle"));
    return;
  }
  const engineModule = (window as any).__voiceEngine;
  if (engineModule) {
    if (next) engineModule.pause();
    else engineModule.resume();
  }
  window.dispatchEvent(new CustomEvent("voice-mute-toggle", { detail: { muted: next } }));
}

export function VoiceMuteButton({ className = "" }: { className?: string }) {
  const [voiceState] = useGlobalVoiceEngine();
  const [muted, setMuted] = useState(_muted);

  useEffect(() => {
    setMuted(voiceState.muted ?? _muted);
  }, [voiceState.muted]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    _muted = next;
    setMuted(next);
    dispatchMute(next);
  }, [muted]);

  if (!voiceState.supported || voiceState.status === "denied") return null;

  return (
    <button
      type="button"
      onClick={toggleMute}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${className}`}
      title={muted ? "Unmute voice commands" : "Mute voice commands"}
      aria-label={muted ? "Unmute voice commands" : "Mute voice commands"}
      aria-pressed={!muted}
    >
      {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
    </button>
  );
}

export function AlwaysOnVoice() {
  const [voiceState] = useGlobalVoiceEngine();
  const [muted, setMuted] = useState(_muted);
  const [showCommand, setShowCommand] = useState(false);
  const commandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevLabel = useRef<string | null>(null);

  useEffect(() => {
    setMuted(voiceState.muted ?? _muted);
  }, [voiceState.muted]);

  // Flash command label briefly when a command fires
  useEffect(() => {
    if (
      voiceState.lastCommandLabel &&
      voiceState.lastCommandLabel !== prevLabel.current
    ) {
      prevLabel.current = voiceState.lastCommandLabel;
      setShowCommand(true);
      if (commandTimer.current) clearTimeout(commandTimer.current);
      commandTimer.current = setTimeout(() => setShowCommand(false), 2500);
    }
  }, [voiceState.lastCommandLabel]);

  if (!voiceState.supported) return null;
  if (voiceState.status === "denied") return null;
  if (muted) return null;

  const isListening  = voiceState.status === "listening";
  const isProcessing = voiceState.status === "processing";
  const isConnecting = voiceState.status === "restarting" || voiceState.status === "starting";

  return (
    <div
      className="fixed top-[4.75rem] right-3 z-[90] flex max-w-[220px] flex-col items-end gap-1 pointer-events-none"
    >
      <div
        className="flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-[#0b1220]/90 px-2.5 py-1 text-[11px] font-medium text-cyan-200 backdrop-blur-md"
      >
        {isProcessing ? (
          <Loader2 className="h-2.5 w-2.5 shrink-0 animate-spin" />
        ) : isConnecting ? (
          <Radio className="h-2.5 w-2.5 shrink-0 opacity-60" />
        ) : (
          <Mic className="h-2.5 w-2.5 shrink-0" />
        )}
        <span>
          {isProcessing ? "Heard you…" :
           isConnecting ? "Connecting…" :
           isListening  ? "Listening" :
           "Voice"}
        </span>
      </div>

      {/* Live transcript */}
      {isListening && voiceState.transcript && (
        <div
          className="px-2 py-1 rounded-lg text-[10px] leading-snug max-w-full truncate"
          style={{
            background: "oklch(0.10 0.02 275 / 0.82)",
            border: "1px solid oklch(0.25 0.04 275 / 0.4)",
            backdropFilter: "blur(8px)",
            color: "oklch(0.65 0.05 275)",
            animation: "voiceFadeIn 120ms ease-out",
          }}
        >
          {voiceState.transcript}
        </div>
      )}

      {/* Command matched */}
      {showCommand && voiceState.lastCommandLabel && !muted && (
        <div
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold"
          style={{
            background: "oklch(0.12 0.06 200 / 0.92)",
            border: "1px solid oklch(0.72 0.28 200 / 0.35)",
            backdropFilter: "blur(10px)",
            color: "oklch(0.80 0.20 200)",
            animation: "voiceFadeIn 160ms cubic-bezier(0.23,1,0.32,1)",
          }}
        >
          <span className="text-cyan-400">✓</span>
          <span>{voiceState.lastCommandLabel}</span>
        </div>
      )}

      <style>{`
        @keyframes voiceFadeIn {
          from { opacity:0; transform:translateY(-3px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </div>
  );
}
