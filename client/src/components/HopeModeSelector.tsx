import { HOPE_SPECIALIZED_MODES, type HopeAssistantMode } from "@shared/hope-ai-modes";

export function HopeModeSelector({
  value,
  onChange,
  compact = false,
}: {
  value: HopeAssistantMode;
  onChange: (mode: HopeAssistantMode) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex min-w-max gap-2 ${compact ? "pb-0" : "overflow-x-auto pb-2"}`}
      data-testid="hope-mode-selector"
      role="tablist"
      aria-label="HOPE AI specialized modes"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === "companion"}
        data-hawking-target="hope-mode-companion"
        onClick={() => onChange("companion")}
        className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] ${value === "companion" ? "border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-100" : "border-white/10 text-zinc-400"}`}
      >
        Companion
      </button>
      {HOPE_SPECIALIZED_MODES.map((mode) => (
        <button
          key={mode.id}
          type="button"
          role="tab"
          aria-selected={value === mode.id}
          data-hawking-target={`hope-mode-${mode.id}`}
          onClick={() => onChange(mode.id)}
          className={`shrink-0 rounded-full border px-3 py-1 font-mono text-[11px] ${value === mode.id ? "border-cyan-400 bg-cyan-500/20 text-cyan-100" : "border-white/10 text-zinc-400"}`}
          title={mode.description}
        >
          <span className="mr-1">{mode.emoji}</span>
          {compact ? mode.shortLabel : mode.label}
        </button>
      ))}
    </div>
  );
}
