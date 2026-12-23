import { trpc } from "@/lib/trpc";

export default function ModLog() {
  const { data } = trpc.trust.modlog.useQuery({ limit: 50 });
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-10 text-[var(--noir-fg,#e8fff4)]">
      <div className="mx-auto max-w-3xl space-y-6">
        <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">PUBLIC MODERATION LOG</p>
        <h1 className="font-mono text-3xl font-bold">Tamper-evident operator feed</h1>
        <p className="text-sm text-zinc-300">
          Board locks, pins, removals, vendor verification, and sandbox SKY444T dispute resolutions are appended here with reason codes. Each entry hashes the previous entry.
        </p>
        <div className="space-y-3">
          {(data ?? []).length === 0 && <p className="text-sm text-zinc-500">No public moderation actions yet.</p>}
          {(data ?? []).map(entry => (
            <article key={entry.id} className="cyber-card space-y-1 p-4">
              <p className="font-mono text-xs text-[#f59e0b]">{new Date(entry.createdAt).toISOString()} · {entry.reasonCode}</p>
              <p className="font-mono text-sm text-[#00ff9d]">{entry.action} · {entry.targetType} #{entry.targetId}</p>
              <p className="text-sm text-zinc-300">{entry.reason}</p>
              <p className="break-all font-mono text-[10px] text-zinc-500">{entry.entryHash}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
