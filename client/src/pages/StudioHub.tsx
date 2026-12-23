import { EcosystemAreaHub } from "@/components/EcosystemAreaHub";

export default function StudioHub() {
  return (
    <EcosystemAreaHub
      eyebrow="Shop & Economy"
      title="Creator Studio"
      subtitle="Publish, review creator tools, and jump into live studio surfaces. Monetization stays fail-closed; this hub keeps every creator path reachable without a 404."
      badge="NEW"
      note="Later creator-studio sprints can replace this hub without changing the /studio nav path."
      links={[
        { href: "/creator-studio", label: "Studio status", description: "Current creator studio preview and publishing notes." },
        { href: "/creator", label: "Creator dashboard", description: "Channel overview and creator shortcuts." },
        { href: "/reels", label: "SkyReels", description: "Short-form video publishing and playback." },
        { href: "/social", label: "Social Feed", description: "Post to the live community feed." },
      ]}
      actions={[
        { href: "/social", label: "Create a post" },
        { href: "/reels", label: "Open SkyReels" },
        { href: "/referrals", label: "Share referrals" },
      ]}
    />
  );
}
