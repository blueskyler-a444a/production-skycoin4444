import { LivingLaunch } from "@/components/LivingLaunch";
import { HopeBriefAway } from "@/components/HopeBriefAway";
import { Wave1LiveScreens } from "@/components/Wave1LiveScreens";

export default function Living() {
  return (
    <main style={{ display: "grid", gap: 24, padding: 16, maxWidth: 1100, margin: "0 auto" }}>
      <header>
        <h1 style={{ marginBottom: 4 }}>Living Skycoin4444</h1>
        <p>Launch, HOPE brief, agent away-report, and Wave 1 rooms. Simulation, testnet only.</p>
      </header>
      <LivingLaunch />
      <HopeBriefAway />
      <Wave1LiveScreens />
    </main>
  );
}
