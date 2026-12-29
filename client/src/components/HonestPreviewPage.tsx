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
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <SimulatedPreviewBanner feature={feature} />
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">Coming soon · Unpublished</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">{description}</p>
          <p className="mt-4 text-sm leading-7 text-slate-300">{details}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={primaryHref} className="sm:w-auto">
              <Button className="h-11 w-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 sm:w-auto">
                {primaryLabel}
              </Button>
            </Link>
            <Link href={secondaryHref} className="sm:w-auto">
              <Button variant="outline" className="h-11 w-full border-white/15 text-white hover:bg-white/5 sm:w-auto">
                {secondaryLabel}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
