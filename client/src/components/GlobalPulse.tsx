import { trpc } from "@/lib/trpc";

export function GlobalPulse() {
  const pulse = trpc.growthLoop.pulse.useQuery({ limit: 12 }, { refetchInterval: 6000 });
  const items = pulse.data?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="border-b border-[#00ff9d]/10 bg-black/40 px-4 py-1.5 font-mono text-[11px] text-zinc-500">
        Global Pulse · waiting for sandbox wagers, charity milestones, board threads, and zaps
      </div>
    );
  }
  return (
    <div className="overflow-hidden border-b border-[#00ff9d]/10 bg-black/50">
      <div className="flex animate-[pulse_8s_linear_infinite] gap-6 whitespace-nowrap px-4 py-1.5 font-mono text-[11px] text-[#00ff9d]">
        <span className="text-[#f59e0b]">GLOBAL PULSE</span>
        {items.map((item) => (
          <span key={`${item.id}-${item.createdAt}`} className="text-zinc-300">
            @{item.handle} {item.message}
          </span>
        ))}
      </div>
    </div>
  );
}
