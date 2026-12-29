import { featureStatusFor, type FeatureStatus } from "@shared/feature-status";

const TONE: Record<FeatureStatus, string> = {
  Live: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  Beta: "border-cyan-400/40 bg-cyan-400/10 text-cyan-200",
  Planned: "border-amber-400/40 bg-amber-400/10 text-amber-200",
};

export function FeatureStatusBadge({
  status,
  idOrHref,
}: {
  status?: FeatureStatus;
  idOrHref?: string;
}) {
  const value = status ?? (idOrHref ? featureStatusFor(idOrHref) : "Beta");
  return (
    <span
      className={`inline-flex rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${TONE[value]}`}
      data-testid="feature-status-badge"
    >
      {value}
    </span>
  );
}
