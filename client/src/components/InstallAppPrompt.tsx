import { useEffect, useState } from "react";
import { isIosSafari, isStandaloneDisplay, readInstallDismissed, writeInstallDismissed } from "@/lib/pwa";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallAppPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (isStandaloneDisplay() || readInstallDismissed()) return;
    if (isIosSafari()) {
      setIosHint(true);
      setVisible(true);
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    writeInstallDismissed();
    setVisible(false);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    dismiss();
  };

  return (
    <div className="overflow-x-hidden border-b border-cyan-400/20 bg-[#07090d]/95 px-3 py-2" data-testid="install-app-prompt">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-sm text-white/80">
          {iosHint
            ? "Install Sky4444: tap Share, then Add to Home Screen."
            : "Install Skycoin4444 for a standalone cyber-noir app with gaming, dating, messages, and boards shortcuts."}
        </p>
        {!iosHint && deferred && (
          <button type="button" onClick={install} className="rounded-full bg-cyan-400/20 px-3 py-1 text-xs text-cyan-100">
            Install App
          </button>
        )}
        <button type="button" onClick={dismiss} className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/70">
          Dismiss
        </button>
      </div>
    </div>
  );
}
