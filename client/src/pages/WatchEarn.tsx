import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { LOCAL_MEDIA } from "@/lib/localMedia";
import { Play } from "lucide-react";

export default function WatchEarn() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <SimulatedPreviewBanner feature="Watch and earn" />
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 md:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/15">
              <Play className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold">Watch preview</h1>
              <p className="text-sm text-slate-400">Hosted videos and watch-to-earn payouts are not available.</p>
            </div>
          </div>
          <img
            src={LOCAL_MEDIA.photoPlaceholder}
            alt="Video placeholder. No hosted watch catalog is published."
            className="mb-5 h-48 w-full rounded-xl object-cover"
          />
          <p className="mb-6 text-sm leading-relaxed text-slate-300">
            This page does not play a live catalog, count views, or credit SKY444, XP, or cash rewards.
            Financial features stay disabled until they are independently reviewed.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/explore">
              <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">Open Explore</Button>
            </Link>
            <Link href="/social">
              <Button variant="outline" className="border-white/15 text-white hover:bg-white/5">Open Social</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
