import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "wouter";
import { getSharedAudioDucker } from "@/lib/audioDucker";
import { parseVoiceCommand, VOICE_HELP_LINES, type ParsedVoiceCommand } from "@/lib/voiceCommands";
import { requestOpenExplore } from "@/lib/navRegistry";
import { voiceActionBus } from "@/lib/voiceActionBus";
import {
  DEFAULT_VOICE_A11Y_SETTINGS,
  sanitizeA11ySettings,
  type DwellMs,
  type ScanIntervalMs,
  type VoiceA11ySettings,
} from "@/lib/voiceA11ySettings";

export { sanitizeA11ySettings };

const STORAGE_KEY = "sky-voice-a11y";

export type { DwellMs, ScanIntervalMs, VoiceA11ySettings };

type PendingDating = { kind: "tip" | "spoil" | "raffle"; amount: number } | null;

type VoiceA11yContextValue = VoiceA11ySettings & {
  supported: boolean;
  status: "idle" | "listening" | "processing" | "denied" | "speaking";
  transcript: string;
  lastLabel: string | null;
  helpOpen: boolean;
  pendingDating: PendingDating;
  enableListening: () => Promise<void>;
  disableListening: () => void;
  toggleHawking: () => void;
  toggleSwitchScan: () => void;
  toggleDwellClick: () => void;
  setTrackEyes: (enabled: boolean) => void;
  toggleTts: () => void;
  setScanIntervalMs: (ms: ScanIntervalMs) => void;
  setDwellMs: (ms: DwellMs) => void;
  setHelpOpen: (open: boolean) => void;
  announce: (text: string) => void;
  confirmPending: () => void;
};

const VoiceA11yContext = createContext<VoiceA11yContextValue | null>(null);

function readSettings(): VoiceA11ySettings {
  if (typeof window === "undefined") return DEFAULT_VOICE_A11Y_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_A11Y_SETTINGS;
    return sanitizeA11ySettings(JSON.parse(raw));
  } catch {
    return DEFAULT_VOICE_A11Y_SETTINGS;
  }
}

function writeSettings(next: VoiceA11ySettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
}

function speechSupported() {
  return typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
}

export function VoiceAccessibilityProvider({ children }: { children: ReactNode }) {
  const [, navigate] = useLocation();
  const [settings, setSettings] = useState<VoiceA11ySettings>(readSettings);
  const [status, setStatus] = useState<VoiceA11yContextValue["status"]>("idle");
  const [transcript, setTranscript] = useState("");
  const [lastLabel, setLastLabel] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingDating, setPendingDating] = useState<PendingDating>(null);
  const recRef = useRef<any>(null);
  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakingRef = useRef(false);
  const listeningRef = useRef(settings.listening);
  const settingsRef = useRef(settings);
  const pendingRef = useRef<PendingDating>(null);
  const handleCommandRef = useRef<(parsed: ParsedVoiceCommand) => void>(() => {});

  listeningRef.current = settings.listening;
  settingsRef.current = settings;
  pendingRef.current = pendingDating;

  const persist = useCallback((patch: Partial<VoiceA11ySettings>) => {
    setSettings((prev) => {
      const next = sanitizeA11ySettings({ ...prev, ...patch });
      writeSettings(next);
      return next;
    });
  }, []);

  const announce = useCallback((text: string) => {
    setLastLabel(text);
    if (!settingsRef.current.tts || typeof window === "undefined" || !window.speechSynthesis) return;
    speakingRef.current = true;
    setStatus("speaking");
    try { recRef.current?.stop(); } catch { /* already stopped */ }
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.onend = () => {
      speakingRef.current = false;
      if (listeningRef.current) startRecognition();
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, []);

  const startRecognition = useCallback(() => {
    if (!listeningRef.current || speakingRef.current) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (restartTimer.current) {
      clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
    try { recRef.current?.abort(); } catch { /* ignore */ }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.maxAlternatives = 3;
    recRef.current = rec;
    rec.onstart = () => setStatus("listening");
    rec.onresult = (event: any) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) finalText += piece;
        else interim += piece;
      }
      const display = (finalText || interim).trim();
      if (display) setTranscript(display);
      if (finalText.trim()) {
        setStatus("processing");
        handleCommandRef.current(parseVoiceCommand(finalText));
      }
    };
    rec.onerror = (event: any) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setStatus("denied");
        persist({ listening: false });
        return;
      }
    };
    rec.onend = () => {
      if (!listeningRef.current || speakingRef.current) return;
      setStatus("listening");
      restartTimer.current = setTimeout(() => startRecognition(), 180);
    };
    try {
      rec.start();
    } catch {
      restartTimer.current = setTimeout(() => startRecognition(), 400);
    }
  }, [persist]);

  const stopRecognition = useCallback(() => {
    if (restartTimer.current) {
      clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
    try { recRef.current?.abort(); } catch { /* ignore */ }
    recRef.current = null;
    setStatus("idle");
  }, []);

  const handleCommand = useCallback((parsed: ParsedVoiceCommand) => {
    setLastLabel(parsed.label);
    const speak = (text: string) => announce(text);

    if (parsed.kind === "help") {
      setHelpOpen(true);
      speak(`You can say: ${VOICE_HELP_LINES.join(". ")}`);
      return;
    }
    if (parsed.kind === "easter-egg" && parsed.eggKey) {
      voiceActionBus.emit("easter:open", { eggKey: parsed.eggKey });
      speak(
        parsed.eggKey === "kids" ? "Opening the kids starlight keepsake."
          : parsed.eggKey === "summer" ? "Opening the Summer Skye sunshine keepsake."
            : parsed.eggKey === "alexis" ? "Opening the Alexis garden of stars keepsake."
              : parsed.eggKey === "luna" ? "Opening the Luna moonlight keepsake."
                : "Opening the Kaylee Alexis aurora keepsake.",
      );
      return;
    }
    if (parsed.kind === "track-eyes") {
      const enabled = parsed.trackEyes === true;
      persist({ trackEyes: enabled, dwellClick: enabled });
      speak(enabled ? "Track Eyes on. Dwell to click is active." : "Track Eyes off.");
      return;
    }
    if (parsed.kind === "hawking") {
      persist({ hawking: true, switchScan: true, tts: true });
      speak("Hawking accessibility mode on. Scanning primary controls. Track Eyes stays off until you enable it.");
      return;
    }
    if (parsed.kind === "scroll") {
      if (parsed.scroll === "down") window.scrollBy({ top: 420, behavior: "smooth" });
      if (parsed.scroll === "up") window.scrollBy({ top: -420, behavior: "smooth" });
      if (parsed.scroll === "top") window.scrollTo({ top: 0, behavior: "smooth" });
      if (parsed.scroll === "bottom") window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
      speak(parsed.label);
      return;
    }
    if (parsed.kind === "history") {
      window.history.back();
      speak("Going back");
      return;
    }
    if (parsed.kind === "dating-confirm") {
      if (!pendingRef.current) {
        speak("Nothing is waiting for confirmation.");
        return;
      }
      voiceActionBus.emit("dating:confirm", {});
      speak(`Confirmed ${pendingRef.current.kind} ${pendingRef.current.amount} SKY444T`);
      setPendingDating(null);
      return;
    }
    if (parsed.kind === "dating-prepare") {
      const pending = { kind: parsed.datingKind ?? "tip", amount: parsed.amount ?? 500 };
      setPendingDating(pending);
      if (!window.location.pathname.startsWith("/dating")) navigate("/dating");
      window.setTimeout(() => {
        voiceActionBus.emit("dating:prepare", pending);
        voiceActionBus.emit("dating:focus", { focus: parsed.focus ?? "tip" });
      }, 250);
      speak(`Prepared ${pending.kind} of ${pending.amount} SKY444T. Say confirm or send it.`);
      return;
    }
    if (parsed.kind === "dating-focus" || (parsed.kind === "navigate" && parsed.route === "/dating")) {
      navigate("/dating");
      window.setTimeout(() => voiceActionBus.emit("dating:focus", { focus: parsed.focus }), 250);
      speak("Opening dating, Super-Gift, and Charity Date Raffle.");
      return;
    }
    if (parsed.kind === "gaming-bet" || parsed.kind === "gaming-play" || parsed.kind === "gaming-action") {
      const path = window.location.pathname;
      if (path !== "/gaming" && path !== "/gaming-for-charity") navigate("/gaming");
      window.setTimeout(() => {
        if (parsed.kind === "gaming-bet" && parsed.amount) {
          voiceActionBus.emit("gaming:bet", { amount: parsed.amount });
          speak(`Selected bet ${parsed.amount} SKY444T`);
        } else if (parsed.kind === "gaming-play") {
          voiceActionBus.emit("gaming:play", { kind: parsed.playKind ?? "play" });
          speak(parsed.label);
        } else if (parsed.gamingAction) {
          voiceActionBus.emit("gaming:action", { action: parsed.gamingAction });
          speak(parsed.label);
        }
      }, 280);
      return;
    }
    if (parsed.kind === "explore") {
      requestOpenExplore();
      speak("Opening explore all areas");
      return;
    }
    if (parsed.kind === "navigate" && parsed.route) {
      navigate(parsed.route);
      speak(`Opening ${parsed.label}`);
      return;
    }
    speak("I did not catch a command. Say help.");
  }, [announce, navigate, persist]);

  handleCommandRef.current = handleCommand;

  const enableListening = useCallback(async () => {
    try {
      await navigator.mediaDevices?.getUserMedia({ audio: true });
    } catch {
      setStatus("denied");
      return;
    }
    persist({ listening: true });
    listeningRef.current = true;
    await getSharedAudioDucker().duck();
    startRecognition();
    announce("Listening. Say help for commands.");
  }, [announce, persist, startRecognition]);

  const disableListening = useCallback(() => {
    persist({ listening: false });
    listeningRef.current = false;
    stopRecognition();
    void getSharedAudioDucker().unduck();
  }, [persist, stopRecognition]);

  useEffect(() => {
    (window as any).__skyVoiceA11y = true;
    const onToggle = () => {
      if (listeningRef.current) disableListening();
      else void enableListening();
    };
    window.addEventListener("voice-a11y-toggle", onToggle);
    return () => {
      window.removeEventListener("voice-a11y-toggle", onToggle);
      stopRecognition();
      void getSharedAudioDucker().unduck();
    };
  }, [disableListening, enableListening, stopRecognition]);

  useEffect(() => {
    if (!settings.listening) return;
    listeningRef.current = true;
    void getSharedAudioDucker().duck();
    startRecognition();
    return () => {
      stopRecognition();
    };
  }, [settings.listening, startRecognition, stopRecognition]);

  const value = useMemo<VoiceA11yContextValue>(() => ({
    ...settings,
    supported: speechSupported(),
    status,
    transcript,
    lastLabel,
    helpOpen,
    pendingDating,
    enableListening,
    disableListening,
    toggleHawking: () => persist({ hawking: !settings.hawking, switchScan: !settings.hawking ? true : settings.switchScan }),
    toggleSwitchScan: () => persist({ switchScan: !settings.switchScan, hawking: !settings.switchScan ? true : settings.hawking }),
    toggleDwellClick: () => persist({ trackEyes: !settings.trackEyes, dwellClick: !settings.trackEyes }),
    setTrackEyes: (enabled: boolean) => persist({ trackEyes: enabled, dwellClick: enabled }),
    toggleTts: () => persist({ tts: !settings.tts }),
    setScanIntervalMs: (scanIntervalMs) => persist({ scanIntervalMs }),
    setDwellMs: (dwellMs) => persist({ dwellMs }),
    setHelpOpen,
    announce,
    confirmPending: () => handleCommand(parseVoiceCommand("confirm")),
  }), [announce, disableListening, enableListening, helpOpen, lastLabel, pendingDating, persist, settings, status, transcript]);

  return <VoiceA11yContext.Provider value={value}>{children}</VoiceA11yContext.Provider>;
}

export function useVoiceAccessibility() {
  const ctx = useContext(VoiceA11yContext);
  if (!ctx) throw new Error("useVoiceAccessibility must be used within VoiceAccessibilityProvider");
  return ctx;
}

export function useOptionalVoiceAccessibility() {
  return useContext(VoiceA11yContext);
}
