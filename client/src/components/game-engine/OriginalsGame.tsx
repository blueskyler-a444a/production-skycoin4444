/** Legacy wagering originals are disabled. Skill games live at /play. */
export type OriginalId = string;
export function OriginalsGame(_props: { game: OriginalId; token: string | null; chips: number; onSettled?: () => void }) {
  return (
    <div role="status" className="rounded-2xl border border-white/10 p-6 text-center">
      <p className="font-semibold">Wagering games are disabled.</p>
      <p className="mt-2 text-sm opacity-80">Play skill games instead — no chips, no cash-out, no gambling.</p>
      <a className="mt-4 inline-block underline" href="/play">Go to skill games</a>
    </div>
  );
}
