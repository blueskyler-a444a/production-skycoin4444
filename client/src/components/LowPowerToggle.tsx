import { useEffect, useState } from "react";
import { BatteryLow } from "lucide-react";
import { LOW_POWER_EVENT, readLowPower, setLowPower } from "@/lib/lowPower";

export function LowPowerToggle({ compact = false }: { compact?: boolean }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(readLowPower());
    const sync = () => setEnabled(readLowPower());
    window.addEventListener(LOW_POWER_EVENT, sync);
    return () => window.removeEventListener(LOW_POWER_EVENT, sync);
  }, []);

  return (
    <button
      type="button"
      data-testid="low-power-toggle"
      aria-pressed={enabled}
      aria-label={enabled ? "Turn off low-power mode" : "Turn on low-power mode"}
      title="Low-power mode turns off animations, particles, and autoplay"
      onClick={() => setLowPower(!enabled)}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs ${
        enabled ? "bg-amber-400/20 text-amber-200" : "text-slate-400 hover:text-white"
      }`}
    >
      <BatteryLow className="h-3.5 w-3.5" />
      {compact ? null : <span className="hidden xl:inline">Low power</span>}
    </button>
  );
}
