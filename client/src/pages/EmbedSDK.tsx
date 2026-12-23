import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Code2 } from "lucide-react";

export default function EmbedSDK() {
  return (
    <div className="min-h-screen">
      <PageHeader
        title="Embed SDK"
        subtitle="No public embed SDK, API keys, or paid widget plans are published."
      />
      <div className="container max-w-3xl space-y-6 py-8">
        <SimulatedPreviewBanner feature="Embed SDK" />
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="mb-4 flex items-center gap-3">
            <Code2 className="h-5 w-5 text-cyan-300" />
            <h1 className="text-xl font-semibold text-white">Embed tools are not available</h1>
          </div>
          <p className="mb-6 text-sm leading-relaxed text-white/70">
            This build does not ship an embeddable wallet, live price chart, tipping button, or paid SDK.
            Financial features remain disabled, and no third-party demo host is used.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/system-status">
              <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">System status</Button>
            </Link>
            <Link href="/about">
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/5">About this build</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
