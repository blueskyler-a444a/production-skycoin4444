import { Volume2, VolumeX } from "lucide-react";
import { useCelebrationFx } from "@/hooks/useCelebrationFx";

export function CelebrationMuteToggle({ className = "" }: { className?: string }) {
  const { soundEnabled, toggleSound } = useCelebrationFx();

  return (
    <button
      type="button"
      data-testid="celebration-mute-toggle"
      aria-pressed={soundEnabled}
      aria-label={soundEnabled ? "Mute celebration sounds" : "Unmute celebration sounds"}
      title={soundEnabled ? "Mute celebration sounds" : "Unmute celebration sounds"}
      onClick={toggleSound}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${className}`}
    >
      {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
    </button>
  );
}
