import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export function HonestPreviewPage({
  feature,
  title,
  description,
  details,
  primaryHref = "/explore",
  primaryLabel = "Open Explore",
  secondaryHref = "/system-status",
  secondaryLabel = "System status",
}: {
  feature: string;
  title: string;
  description: string;
  details: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <SimulatedPreviewBanner feature={feature} />
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 md:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">{description}</p>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{details}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={primaryHref}>
              <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">{primaryLabel}</Button>
            </Link>
            <Link href={secondaryHref}>
              <Button variant="outline" className="border-white/15 text-white hover:bg-white/5">
                {secondaryLabel}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
