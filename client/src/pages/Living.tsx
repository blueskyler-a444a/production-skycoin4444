import { LivingLaunch } from "@/components/LivingLaunch";
import { HopeBriefAway } from "@/components/HopeBriefAway";
import { Wave1LiveScreens } from "@/components/Wave1LiveScreens";
import { FoundingUsersPanel } from "@/components/FoundingUsersPanel";
import { AsiaLegacyPanel } from "@/components/AsiaLegacyPanel";

const SECTIONS = [
  { id: "living-launch", label: "Launch" },
  { id: "living-brief", label: "HOPE brief" },
  { id: "living-wave1", label: "Wave 1 rooms" },
  { id: "living-founding", label: "Founding users" },
  { id: "living-asia-legacy", label: "Asia + legacy" },
] as const;

export default function Living() {
  return (
    <main
      style={{
        display: "grid",
        gap: 24,
        padding: "16px 16px 40px",
        maxWidth: 1100,
        margin: "0 auto",
        overflowX: "hidden",
      }}
    >
      <a
        href="#living-launch"
        style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}
        className="focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        Skip to the living launch
      </a>
      <header>
        <p style={{ margin: "0 0 6px", letterSpacing: "0.14em", textTransform: "uppercase", fontSize: 12 }}>
          Testnet simulation · Early access
        </p>
        <h1 style={{ margin: "0 0 8px", lineHeight: 1.15 }}>Living Skycoin4444</h1>
        <p style={{ margin: 0, maxWidth: 720, lineHeight: 1.6 }}>
          Launch, HOPE brief, agent away-report, Wave 1 rooms, and founding-user preview.
          SKY444T is Sepolia testnet only — no mainnet, market price, or promised returns.
          Agents are disclosed, credits are simulated, and critical actions stay approval-gated.
        </p>
        <nav aria-label="Living sections" style={{ marginTop: 14 }}>
          <ul
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              listStyle: "none",
              padding: 0,
              margin: 0,
            }}
          >
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  style={{
                    minHeight: 44,
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "10px 16px",
                    borderRadius: 999,
                  }}
                  className="focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <section id="living-launch" aria-label="Living launch" style={{ scrollMarginTop: 16 }}>
        <LivingLaunch />
      </section>
      <section id="living-brief" aria-label="HOPE brief and away report" style={{ scrollMarginTop: 16 }}>
        <HopeBriefAway />
      </section>
      <section id="living-wave1" aria-label="Wave 1 rooms" style={{ scrollMarginTop: 16 }}>
        <Wave1LiveScreens />
      </section>
      <section id="living-founding" aria-label="Founding users" style={{ scrollMarginTop: 16 }}>
        <FoundingUsersPanel />
      </section>
      <section id="living-asia-legacy" aria-label="Asia language exchange and family legacy" style={{ scrollMarginTop: 16 }}>
        <AsiaLegacyPanel />
      </section>
    </main>
  );
}
