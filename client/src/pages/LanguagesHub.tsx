import { EcosystemAreaHub } from "@/components/EcosystemAreaHub";

export default function LanguagesHub() {
  return (
    <EcosystemAreaHub
      eyebrow="Social & Fun"
      title="Language Exchange"
      subtitle="Practice with partners, join sessions, and keep study streaks moving. The dedicated language hub links straight into the live exchange tools already on the platform."
      links={[
        { href: "/language-exchange", label: "Exchange rooms", description: "Open the live language exchange workspace." },
        { href: "/language-partners", label: "Find partners", description: "Browse people practicing the languages you want." },
        { href: "/practice-sessions", label: "Practice sessions", description: "Scheduled speaking practice." },
        { href: "/school", label: "Sky School", description: "Structured tracks, lessons, and quizzes." },
      ]}
      actions={[
        { href: "/language-exchange", label: "Enter exchange" },
        { href: "/school", label: "Open Sky School" },
        { href: "/ai", label: "Ask HOPE AI" },
      ]}
    />
  );
}
