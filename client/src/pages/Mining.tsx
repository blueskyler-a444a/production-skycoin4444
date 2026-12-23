import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Cpu } from "lucide-react";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export default function Mining() {
  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden text-white">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <SimulatedPreviewBanner feature="Mining rewards" />
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-8">
          <div className="status-chip mb-4">
            <Cpu className="h-3 w-3" /> Rewards disabled
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mining rewards are disabled</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
            This page does not invent SKY444 balances, hashes, hash rates, daily mined totals, or earned figures.
          </p>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            Token mining and engagement rewards stay off while financial features are disabled. No live leaderboard payouts are published here.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/social" className="sm:w-auto">
              <Button className="h-11 w-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 sm:w-auto">
                Open Social
              </Button>
            </Link>
            <Link href="/system-status" className="sm:w-auto">
              <Button variant="outline" className="h-11 w-full border-white/15 text-white hover:bg-white/5 sm:w-auto">
                System status
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
