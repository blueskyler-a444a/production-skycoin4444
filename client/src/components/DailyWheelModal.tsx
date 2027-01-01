/** Daily wheel wagering is disabled. Skill games live at /play. */
export function DailyWheelModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!open) return null;
  return (
    <div role="dialog" aria-label="Daily wheel disabled" className="rounded-2xl border border-white/10 p-6 text-center">
      <p className="font-semibold">The daily wheel is disabled.</p>
      <p className="mt-2 text-sm opacity-80">Earn karma through quests, learning, and skill games instead.</p>
      <a className="mt-4 inline-block underline" href="/play">Go to skill games</a>
      <button className="ml-4 underline" onClick={() => onOpenChange(false)}>Close</button>
    </div>
  );
}
export function DailyWheelCard() {
  return (
    <div role="status" className="rounded-2xl border border-white/10 p-6 text-center">
      <p className="font-semibold">Daily wheel disabled.</p>
      <a className="mt-2 inline-block underline" href="/play">Play skill games</a>
    </div>
  );
}
