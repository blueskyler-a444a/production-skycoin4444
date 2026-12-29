import { Link } from "wouter";
import { ECOSYSTEM_HUBS, getHub, type HubId } from "@shared/ecosystem-hubs";
import { featuresForHub } from "@shared/feature-status";
import { FeatureStatusBadge } from "@/components/FeatureStatusBadge";
export function HubPage({ hubId }: { hubId: HubId }) {
  const hub = getHub(hubId);
  const features = featuresForHub(hubId);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8" data-testid={`hub-${hubId}`}>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black text-white">{hub.label}</h1>
        <FeatureStatusBadge idOrHref={hub.id} />
      </div>
      <p className="mb-6 max-w-2xl text-sm leading-6 text-slate-300">{hub.description}</p>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {hub.links.map((link) => (
          <Link key={link.href} href={link.href}>
            <article className="h-full rounded-2xl border border-white/10 bg-black/30 p-4 hover:border-cyan-400/40">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="font-semibold text-white">{link.label}</h2>
                <FeatureStatusBadge idOrHref={link.href} />
              </div>
              <p className="text-sm text-slate-400">{link.description}</p>
            </article>
          </Link>
        ))}
      </div>
      {features.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-200">Feature status</h2>
          <ul className="space-y-2">
            {features.map((feature) => (
              <li key={feature.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                <FeatureStatusBadge status={feature.status} />
                <Link href={feature.href} className="text-white underline">
                  {feature.label}
                </Link>
                <span className="text-slate-500">{feature.note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav className="mt-10 flex flex-wrap gap-2" aria-label="Other hubs">
        {ECOSYSTEM_HUBS.filter((item) => item.id !== hubId).map((item) => (
          <Link key={item.id} href={item.path} className="text-xs text-cyan-300 underline">
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
