/**
 * Wave 1 screen components (contracts in shared/wave1-depth.ts).
 * Simulation labels always shown. Built on SkyPrimitives design tokens.
 * Frontend wiring to live data is a follow-up; these render contract states.
 */
import type { ReactNode } from "react";
import { SkyButton, SkyCard } from "./SkyPrimitives";
import type { Wave1Area } from "@shared/wave1-depth";

export type ScreenState = "loading" | "empty" | "error" | "success";

export function TrustLabel({ label = "Simulation" }: { label?: string }) {
  return (
    <span aria-label={`Trust label: ${label}`} style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.4 }}>
      {label.toUpperCase()}
    </span>
  );
}

export function Wave1Screen({
  area,
  title,
  state,
  children,
  onPrimary,
  primaryLabel,
}: {
  area: Wave1Area;
  title: string;
  state: ScreenState;
  children?: ReactNode;
  onPrimary?: () => void;
  primaryLabel: string;
}) {
  return (
    <SkyCard label={`${area} screen`}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        <TrustLabel />
      </header>
      {state === "loading" && <p role="status">Loading…</p>}
      {state === "empty" && <p>Nothing here yet. Your first step takes under a minute.</p>}
      {state === "error" && (
        <p role="alert">Something went wrong. Nothing was charged. Try again or ask HOPE for help.</p>
      )}
      {state === "success" && children}
      <SkyButton onClick={onPrimary}>{primaryLabel}</SkyButton>
    </SkyCard>
  );
}

export const WAVE1_SCREEN_TITLES: Record<Wave1Area, { title: string; primaryLabel: string }> = {
  shop: { title: "Shop", primaryLabel: "Checkout in simulated credits" },
  identity: { title: "Identity", primaryLabel: "Verify with passkey" },
  hope: { title: "HOPE", primaryLabel: "See today's brief" },
  community: { title: "SkyCommunity", primaryLabel: "Say hello" },
  skychat: { title: "SkyChat", primaryLabel: "Open channels" },
  skyschool: { title: "SkySchool", primaryLabel: "Continue lesson" },
  agents: { title: "Agents", primaryLabel: "Review approvals" },
  charity: { title: "Charity", primaryLabel: "Give in simulated credits" },
};
