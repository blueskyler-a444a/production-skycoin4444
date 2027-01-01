/**
 * Wave 1 real screens, wired to tRPC `wave1.*` data.
 * Shop, Identity, HOPE, SkyCommunity, SkyChat, SkySchool, Agents, Charity.
 * Loading / empty / error / success states, 44px targets via SkyButton,
 * screen-reader labels + aria-live status, responsive grid with no
 * horizontal overflow, simulation trust label always visible.
 * State is in-memory server-side until staging persistence lands; the UI
 * says so instead of pretending durability.
 */
import { trpc } from "@/lib/trpc";
import { SkyButton, SkyCard } from "./SkyPrimitives";
import { TrustLabel, WAVE1_SCREEN_TITLES } from "./Wave1Screens";
import type { Wave1Area } from "@shared/wave1-depth";
import { wave1ScreenState } from "@shared/next-sprint";

const CATALOG: { itemId: string; area: Wave1Area; priceCredits: number; label: string }[] = [
  { itemId: "skyschool-starter-course", area: "skyschool", priceCredits: 200, label: "SkySchool starter course — 200 credits" },
  { itemId: "hope-brief-plus", area: "hope", priceCredits: 100, label: "HOPE brief plus — 100 credits" },
  { itemId: "community-badge", area: "community", priceCredits: 50, label: "Community badge — 50 credits" },
];

export function Wave1LiveScreens() {
  const utils = trpc.useUtils();
  const overview = trpc.wave1.overview.useQuery();
  const checkout = trpc.wave1.checkout.useMutation({
    onSuccess: () => utils.wave1.overview.invalidate(),
  });
  const give = trpc.wave1.give.useMutation({
    onSuccess: () => utils.wave1.overview.invalidate(),
  });

  const topState = wave1ScreenState({
    isLoading: overview.isLoading,
    isError: overview.isError || !overview.data,
    ledgerEntries: overview.data?.recentLedger.length ?? 0,
    entitlements: 0,
  });

  if (overview.isLoading) {
    return (
      <SkyCard label="Wave 1 loading">
        <p role="status" aria-live="polite" aria-busy="true">{topState.message}</p>
      </SkyCard>
    );
  }
  if (overview.isError || !overview.data) {
    return (
      <SkyCard label="Wave 1 error">
        <p role="alert">{topState.message}</p>
        <SkyButton onClick={() => overview.refetch()}>Try again</SkyButton>
      </SkyCard>
    );
  }

  const data = overview.data;
  const busy = checkout.isPending || give.isPending;

  return (
    <div style={{ display: "grid", gap: 16, minWidth: 0 }} aria-busy={busy}>
      <SkyCard label="Wave 1 balance">
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Your ecosystem</h2>
          <TrustLabel />
        </header>
        <p aria-live="polite">
          Balance: <strong>{data.balanceCredits.toLocaleString()}</strong> simulated credits
          {data.durable ? "" : " · demo state, resets on restart until staging persistence"}
        </p>
        <p>Simulated credits only — no real money, mainnet, or promised returns.</p>
        {data.audit.length > 0 && <p role="alert">Ledger audit: {data.audit.join("; ")}</p>}
        {(checkout.isError || give.isError) && (
          <p role="alert">{checkout.error?.message ?? give.error?.message}</p>
        )}
        {checkout.isSuccess && <p role="status">Checkout complete. Entitlements landed in their rooms.</p>}
        {give.isSuccess && <p role="status">Gift recorded in the public ledger (simulated).</p>}
        {busy && <p role="status">Working… please wait, nothing is charged twice.</p>}
      </SkyCard>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          minWidth: 0,
        }}
      >
        {data.areas.map((row) => {
          const meta = WAVE1_SCREEN_TITLES[row.area];
          const items = CATALOG.filter((i) => i.area === row.area);
          const state = wave1ScreenState({
            isLoading: false,
            isError: false,
            ledgerEntries: row.ledgerEntries,
            entitlements: row.entitlements,
          });
          return (
            <SkyCard key={row.area} label={`${meta.title} screen`}>
              <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>{meta.title}</h3>
                <TrustLabel />
              </header>
              <p style={{ lineHeight: 1.6 }}>{row.workflow.join(" → ")}</p>
              <p>
                {row.ledgerEntries} ledger entries · {row.entitlements} entitlements · {row.qualityMetric}
              </p>
              <p aria-live={state.ariaLive} data-state={state.state}>{state.message}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {items.map((item) => (
                  <SkyButton
                    key={item.itemId}
                    onClick={() => {
                      if (busy) return;
                      checkout.mutate({
                        items: [{ itemId: item.itemId, area: item.area, priceCredits: item.priceCredits }],
                        idempotencyKey: `ui-${item.itemId}-${Date.now()}`,
                      });
                    }}
                  >
                    {busy ? "Working…" : item.label}
                  </SkyButton>
                ))}
                {row.area === "charity" && (
                  <SkyButton
                    variant="ghost"
                    onClick={() => {
                      if (busy) return;
                      give.mutate({ amountCredits: 25, idempotencyKey: `ui-give-${Date.now()}` });
                    }}
                  >
                    Give 25 simulated credits
                  </SkyButton>
                )}
                {row.area === "shop" && (
                  <SkyButton
                    onClick={() => {
                      if (busy) return;
                      checkout.mutate({
                        items: CATALOG.map(({ itemId, area, priceCredits }) => ({ itemId, area, priceCredits })),
                        idempotencyKey: `ui-bundle-${Date.now()}`,
                      });
                    }}
                  >
                    Checkout bundle in simulated credits
                  </SkyButton>
                )}
              </div>
            </SkyCard>
          );
        })}
      </div>

      <SkyCard label="Recent ledger">
        <h3 style={{ marginTop: 0 }}>Recent ledger</h3>
        {data.recentLedger.length === 0 ? (
          <p role="status">No entries yet. Your first simulated action will appear here with a receipt.</p>
        ) : (
          <ul style={{ display: "grid", gap: 6, paddingLeft: 18, overflowWrap: "anywhere" }}>
            {data.recentLedger.map((e) => (
              <li key={e.id}>
                {e.area} · {e.kind} · {e.amountCredits} credits · {e.reason}
              </li>
            ))}
          </ul>
        )}
      </SkyCard>
    </div>
  );
}
