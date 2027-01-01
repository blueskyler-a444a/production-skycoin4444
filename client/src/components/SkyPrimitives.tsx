/**
 * Shared UI primitives for the Skycoin4444 design system.
 * Dark sky theme, Skyler blue, big type, generous spacing, mobile-first,
 * 44px touch targets, visible focus, reduced-motion friendly.
 * See DESIGN_SYSTEM.md and shared/design-system.ts for tokens.
 */
import type { ReactNode } from "react";
import { SKY_TOKENS } from "@shared/design-system";

const { color, radius, space } = SKY_TOKENS;

export function SkyCard({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <section
      aria-label={label}
      style={{
        background: color.sky800,
        color: color.textPrimary,
        borderRadius: radius.lg,
        padding: space.lg,
        border: `1px solid ${color.sky700}`,
      }}
    >
      {children}
    </section>
  );
}

export function SkyButton({
  children,
  onClick,
  variant = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        minHeight: SKY_TOKENS.touchTargetMinPx,
        padding: `${space.sm}px ${space.lg}px`,
        borderRadius: radius.pill,
        border: variant === "ghost" ? `1px solid ${color.skylerBlue}` : "none",
        background: variant === "primary" ? color.skylerBlue : "transparent",
        color: variant === "primary" ? color.onPrimary : color.skylerBlue,
        fontSize: SKY_TOKENS.type.body,
        fontWeight: 600,
        cursor: "pointer",
      }}
      className="focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      {children}
    </button>
  );
}

export function CategoryChip({ label, active, onClick }: { label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={Boolean(active)}
      onClick={onClick}
      style={{
        minHeight: SKY_TOKENS.touchTargetMinPx,
        padding: `${space.sm}px ${space.md}px`,
        borderRadius: radius.pill,
        border: `1px solid ${color.sky700}`,
        background: active ? color.skylerBlue : color.sky800,
        color: active ? color.onPrimary : color.textSecondary,
        fontWeight: 600,
        cursor: "pointer",
      }}
      className="focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      {label}
    </button>
  );
}

/** One progression spine, visible everywhere. */
export function ProgressionSpine({ pct, label }: { pct: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div>
      <div style={{ color: color.textSecondary, fontSize: SKY_TOKENS.type.small, marginBottom: space.xs }}>{label}</div>
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        style={{ height: 10, borderRadius: radius.pill, background: color.sky700, overflow: "hidden" }}
      >
        <div
          style={{
            width: `${clamped}%`,
            height: "100%",
            background: color.skylerBlue,
            transition: `width ${SKY_TOKENS.motion.transitionMs}ms ease`,
          }}
        />
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div aria-hidden="true" style={{ background: color.sky800, borderRadius: radius.lg, padding: space.lg }}>
      <div className="animate-pulse" style={{ height: 20, width: "60%", background: color.sky700, borderRadius: radius.sm, marginBottom: space.md }} />
      <div className="animate-pulse" style={{ height: 14, width: "90%", background: color.sky700, borderRadius: radius.sm, marginBottom: space.sm }} />
      <div className="animate-pulse" style={{ height: 14, width: "75%", background: color.sky700, borderRadius: radius.sm }} />
    </div>
  );
}

export function EmptyState({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel: string; onAction?: () => void }) {
  return (
    <SkyCard label={title}>
      <h2 style={{ fontSize: SKY_TOKENS.type.h2, margin: `0 0 ${space.sm}px` }}>{title}</h2>
      <p style={{ color: color.textSecondary, lineHeight: SKY_TOKENS.type.lineHeight, margin: `0 0 ${space.lg}px` }}>{body}</p>
      <SkyButton onClick={onAction}>{actionLabel}</SkyButton>
    </SkyCard>
  );
}

/** Trust-visible identity badges: personhood, credentials, reputation. */
export function TrustBadges({ personhood, reputation }: { personhood: boolean; reputation: number }) {
  return (
    <span style={{ display: "inline-flex", gap: space.sm, flexWrap: "wrap" }}>
      {personhood ? (
        <span style={{ background: color.sky700, color: color.success, borderRadius: radius.pill, padding: "2px 10px", fontSize: SKY_TOKENS.type.small, fontWeight: 600 }}>
          Verified person
        </span>
      ) : null}
      <span style={{ background: color.sky700, color: color.textSecondary, borderRadius: radius.pill, padding: "2px 10px", fontSize: SKY_TOKENS.type.small }}>
        Reputation {Math.round(reputation * 100)}%
      </span>
    </span>
  );
}
