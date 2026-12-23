import { EcosystemAreaHub } from "@/components/EcosystemAreaHub";

export default function HangoutsHub() {
  return (
    <EcosystemAreaHub
      eyebrow="Social & Fun"
      title="Hangout Rooms"
      subtitle="Drop-in rooms for friends, study groups, and live community hangs. Dedicated Sprint hangout tooling will land here; until then these live surfaces stay one tap away."
      badge="NEW"
      note="This hub yields cleanly when the dedicated hangout rooms sprint replaces it."
      links={[
        { href: "/live", label: "Live & Streams", description: "Join live rooms and watch-along sessions." },
        { href: "/messages", label: "Messages & Calls", description: "Private calls and PGP chat with people you already know." },
        { href: "/languages", label: "Language Exchange", description: "Practice rooms and partner sessions." },
        { href: "/social", label: "Social Feed", description: "Find people to invite into a hangout." },
      ]}
      actions={[
        { href: "/live", label: "Open live rooms" },
        { href: "/messages", label: "Start a call" },
        { href: "/charity", label: "See charity impact" },
      ]}
    />
  );
}
