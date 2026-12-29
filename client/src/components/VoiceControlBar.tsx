import { Accessibility, Ear, Eye, Mic, MicOff, Scan, Volume2 } from "lucide-react";
import { useVoiceAccessibility } from "@/contexts/VoiceAccessibilityContext";
import { VOICE_HELP_LINES } from "@/lib/voiceCommandParser";
import { useHopePanelOpen } from "@/lib/hopePanel";

export function VoiceControlBar() {
  const a11y = useVoiceAccessibility();
  const hopeOpen = useHopePanelOpen();

  if (hopeOpen) return null;

  return (
    <>
      <div
        className="pointer-events-none fixed z-[46] left-[4.25rem] right-2 bottom-[5.6rem] flex justify-end md:bottom-4 md:left-auto md:right-24"
        data-testid="voice-control-bar"
      >
        <div className="pointer-events-auto flex max-w-[min(100%,22rem)] flex-col items-end gap-1">
          {(a11y.listening || a11y.hawking || a11y.pendingDating) && (
            <div className="w-full rounded-xl border border-cyan-400/25 bg-[#07090d]/92 px-2.5 py-1.5 text-[11px] text-cyan-100 shadow-lg backdrop-blur-md">
              <p className="truncate font-medium">
                {a11y.status === "speaking" ? "Speaking…" : a11y.listening ? "Listening — just talk" : "Hawking mode"}
                {a11y.lastLabel ? ` · ${a11y.lastLabel}` : ""}
              </p>
              {a11y.transcript && a11y.listening && (
                <p className="truncate text-[10px] text-slate-400">{a11y.transcript}</p>
              )}
              {a11y.pendingDating && (
                <p className="mt-1 text-[10px] text-amber-200">
                  Pending {a11y.pendingDating.kind} {a11y.pendingDating.amount} SKY444T — say confirm or send it
                </p>
              )}
            </div>
          )}
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#080b12]/95 p-1 shadow-xl backdrop-blur-xl">
            <button
              type="button"
              data-hawking-target="voice-listen"
              aria-pressed={a11y.listening}
              aria-label={a11y.listening ? "Pause voice listening" : "Enable continuous voice listening"}
              onClick={() => (a11y.listening ? a11y.disableListening() : void a11y.enableListening())}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${a11y.listening ? "bg-cyan-500 text-slate-950" : "bg-white/5 text-slate-200"}`}
            >
              {a11y.listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              data-hawking-target="hawking-mode"
              aria-pressed={a11y.hawking}
              aria-label="Toggle Hawking accessibility mode"
              onClick={a11y.toggleHawking}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${a11y.hawking ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-200"}`}
            >
              <Accessibility className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-hawking-target="switch-scan"
              aria-pressed={a11y.switchScan}
              aria-label="Toggle single-switch scanning"
              onClick={a11y.toggleSwitchScan}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${a11y.switchScan ? "bg-amber-400/80 text-slate-950" : "bg-white/5 text-slate-200"}`}
            >
              <Scan className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-hawking-target="track-eyes"
              aria-pressed={a11y.trackEyes}
              aria-label="Track Eyes"
              title="Track Eyes"
              onClick={a11y.toggleDwellClick}
              className={`inline-flex h-9 items-center justify-center rounded-full px-2 ${a11y.trackEyes ? "bg-cyan-400 text-slate-950" : "bg-white/5 text-slate-200"}`}
            >
              <Eye className="h-4 w-4" />
              <span className="ml-1 hidden text-[10px] font-semibold sm:inline">Track Eyes</span>
            </button>
            <button
              type="button"
              data-hawking-target="tts"
              aria-pressed={a11y.tts}
              aria-label="Toggle spoken feedback"
              onClick={a11y.toggleTts}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${a11y.tts ? "bg-emerald-400 text-slate-950" : "bg-white/5 text-slate-200"}`}
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Voice command help"
              onClick={() => a11y.setHelpOpen(!a11y.helpOpen)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-slate-200"
            >
              <Ear className="h-4 w-4" />
            </button>
          </div>
          {a11y.hawking && (
            <div className="flex flex-wrap justify-end gap-1 text-[10px] text-slate-300">
              {[1200, 2000, 3000].map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => a11y.setScanIntervalMs(ms as 1200 | 2000 | 3000)}
                  className={`rounded-full border px-2 py-0.5 ${a11y.scanIntervalMs === ms ? "border-amber-300 text-amber-200" : "border-white/10"}`}
                >
                  Scan {ms / 1000}s
                </button>
              ))}
              {[800, 1200, 1800].map((ms) => (
                <button
                  key={`d-${ms}`}
                  type="button"
                  onClick={() => a11y.setDwellMs(ms as 800 | 1200 | 1800)}
                  className={`rounded-full border px-2 py-0.5 ${a11y.dwellMs === ms ? "border-cyan-300 text-cyan-200" : "border-white/10"}`}
                >
                  Dwell {ms}ms
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {a11y.helpOpen && (
        <div className="fixed inset-x-3 bottom-[9.5rem] z-[47] mx-auto max-w-md rounded-2xl border border-white/10 bg-[#07090d]/96 p-4 text-sm text-slate-200 shadow-2xl md:bottom-24" data-testid="voice-help-panel">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold text-white">What can I say</p>
            <button type="button" className="text-xs text-slate-400" onClick={() => a11y.setHelpOpen(false)}>Close</button>
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {VOICE_HELP_LINES.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <p className="mt-2 text-[11px] text-amber-200/80">Dating tips and raffles stay consensual 18+ Charity Date Raffle / Super-Gift Spotlight. Coins move only after confirm.</p>
        </div>
      )}
    </>
  );
}

export function HeaderAccessibilityButton() {
  const a11y = useVoiceAccessibility();
  return (
    <button
      type="button"
      data-hawking-target="header-a11y"
      aria-label="Open accessibility and Hawking mode"
      onClick={() => {
        a11y.toggleHawking();
        a11y.setHelpOpen(true);
      }}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white ${a11y.hawking ? "border-amber-300/50 text-amber-200" : ""}`}
    >
      <Accessibility className="h-3.5 w-3.5" />
    </button>
  );
}
