import { EcosystemAreaHub } from "@/components/EcosystemAreaHub";

export default function ActivityHub() {
  return (
    <EcosystemAreaHub
      eyebrow="Learn & Account"
      title="Activity Inbox"
      subtitle="Catch tips, follows, system notes, and unread community activity. This inbox hub links to the live notification surfaces already serving the account."
      links={[
        { href: "/notifications", label: "Notifications", description: "Open the live notification list and mark items read." },
        { href: "/messages", label: "Messages & Calls", description: "Jump into unread private conversations." },
        { href: "/dashboard", label: "Dashboard", description: "Account overview and personal shortcuts." },
        { href: "/arcade", label: "Arcade", description: "Casual games that stay available while quest rewards are unpublished." },
      ]}
      actions={[
        { href: "/notifications", label: "Open notifications" },
        { href: "/messages", label: "Open messages" },
        { href: "/dashboard", label: "Open dashboard" },
      ]}
    />
  );
}
