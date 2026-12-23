import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BookOpen, Search } from "lucide-react";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

const FAQS = [
  { q: "What is SKYCOIN4444?", a: "SKYCOIN4444 is an early-access product for learning, language practice, casual games, social communities, creator tools, and HOPE AI. Many modules are still previews." },
  { q: "When is the SKY444 ICO?", a: "No ICO, presale, whitelist, or public token offering is open. Financial features stay disabled until an independent security review." },
  { q: "How does Hope AI work?", a: "HOPE AI is a bounded assistant for tutoring, explanations, brainstorming, and project planning. It does not read hidden behavioral biometrics, and consequential actions stay behind human review." },
  { q: "Is my data private?", a: "Privacy tools in this preview are incomplete. Do not treat Ghost Mode, Shadow Relay, or Tor Bridge claims as independently verified protections." },
  { q: "How do I earn on the platform?", a: "Earning, staking, tips, marketplace payouts, and affiliate programs are disabled in this preview. No yield or cash rewards are offered." },
  { q: "What wallets are supported?", a: "Wallet connections and custody are disabled while financial features are off. This preview does not hold funds or issue a custodial wallet." },
];

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter((faq) => `${faq.q} ${faq.a}`.toLowerCase().includes(q));
  }, [search]);

  return (
    <div className="min-h-screen bg-[#0a0e1a] px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <SimulatedPreviewBanner feature="Help" />
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
            <BookOpen className="h-3 w-3" /> Help
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">How can we help?</h1>
          <p className="mt-2 text-sm text-slate-400">These answers describe the current preview. Article libraries and video tutorials are unpublished.</p>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search help answers"
            aria-label="Search help answers"
            className="border-white/10 bg-white/5 pl-9 text-white"
          />
        </div>
        <div className="space-y-3">
          {filtered.map((faq) => (
            <Card key={faq.q} className="border-white/10 bg-[#111827]">
              <CardContent className="p-4">
                <h2 className="text-sm font-semibold">{faq.q}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{faq.a}</p>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-400">No help answers match that search.</p>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/hope-ai">
            <Button className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">Open Hope AI</Button>
          </Link>
          <Link href="/system-status">
            <Button variant="outline" className="border-white/15 text-white hover:bg-white/5">System status</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
