import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export function TrustFooterBadge() {
  const { data } = trpc.trust.canary.useQuery();
  return (
    <div className="border-t border-[#00ff9d]/20 bg-black/40 px-4 py-3 pb-40 text-center font-mono text-[11px] text-zinc-400 md:pb-3" data-testid="trust-footer-badge">
      <Link href="/privacy" className="text-[#00ff9d] underline">Privacy</Link>
      {" · "}
      <Link href="/terms" className="text-[#00ff9d] underline">Terms</Link>
      {" · "}
      <Link href="/status" className="text-[#00ff9d] underline">Scorecard</Link>
      {" · "}
      <Link href="/canary" className="text-[#00ff9d] underline">Warrant canary</Link>
      {" · "}
      <Link href="/modlog" className="text-[#00ff9d] underline">Mod log</Link>
      {" · "}
      <Link href="/dead-drop" className="text-[#00ff9d] underline">Dead-drop</Link>
      {" · "}
      Official: skycoin4444.com
      {data?.lastVerified ? ` · verified ${data.lastVerified}` : ""}
      {" · "}
      <button
        type="button"
        data-testid="footer-constellation-star"
        aria-label="Hidden constellation star"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] text-white/25 hover:text-white/50"
        onClick={() => window.dispatchEvent(new Event("sky:easter-star"))}
      >
        ✦
      </button>
    </div>
  );
}

export function MaintenanceBanner() {
  const { data } = trpc.trust.runtime.useQuery();
  const announcement = data?.announcementMessage?.trim();
  if (!data?.maintenanceBanner && !announcement && !data?.siteReadOnly) return null;
  return (
    <div className="border-b border-[#f59e0b]/40 bg-[#f59e0b]/15 px-4 py-2 text-center text-sm text-[#f59e0b]" data-testid="maintenance-banner">
      {data?.siteReadOnly ? "Site is in read-only safety mode. " : ""}
      {data?.maintenanceBanner ? data.maintenanceMessage : ""}
      {announcement ? `${data?.maintenanceBanner ? " · " : ""}${announcement}` : ""}
    </div>
  );
}
