import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Coins, Users, Heart, Zap, Globe, Play, Trophy, Cpu, BookOpen } from "lucide-react";
import { FOUNDER_GALLERY, LOCAL_MEDIA } from "@/lib/localMedia";

const STATS = [
  { label: "Active Users", value: "Unpublished", icon: Users, color: "text-cyan-400" },
  { label: "Token distribution", value: "Disabled", icon: Coins, color: "text-yellow-400" },
  { label: "Charity transfers", value: "Disabled", icon: Heart, color: "text-pink-400" },
  { label: "Games Played", value: "Unpublished", icon: Trophy, color: "text-purple-400" },
];

const FEATURES = [
  { icon: Play, title: "Watch preview", desc: "Video rewards are disabled. No watch-to-earn payouts are offered.", color: "from-cyan-500 to-blue-600" },
  { icon: Cpu, title: "Mining preview", desc: "Browser mining is a preview only. No token rewards are issued.", color: "from-orange-500 to-yellow-500" },
  { icon: Heart, title: "Charity preview", desc: "Charity flows stay fail-closed until transfers and donor privacy are independently reviewed.", color: "from-pink-500 to-red-500" },
  { icon: BookOpen, title: "Sky School", desc: "Learning outlines are available. On-chain certificates are not issued.", color: "from-green-500 to-emerald-600" },
  { icon: Zap, title: "Hope AI", desc: "Assistant previews exist. Provider connectivity and safety evaluation are not independently verified.", color: "from-purple-500 to-violet-600" },
  { icon: Globe, title: "Creator tools", desc: "Posting and streaming previews exist. Subscriptions, tips, and payouts remain disabled.", color: "from-indigo-500 to-blue-600" },
];

const TIMELINE = [
  { year: "2023", event: "SkyCoin4444 concept born — one platform for social, crypto, and impact" },
  { year: "2024 Q1", event: "Backend architecture designed. Early evaluation build started." },
  { year: "2024 Q3", event: "Hope AI prototype integrated. Mining and earn features remain disabled." },
  { year: "2025 Q1", event: "Sky School outlines published. Charity flows stay fail-closed." },
  { year: "2025 Q4", event: "Marketplace and agent modules exist in code and still need verification." },
  { year: "2026", event: "No ICO, token listing, or public sale is open. Independent review is still required." },
];

export default function About() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-purple-500/5 to-transparent" />
        <div className="absolute top-20 right-20 w-96 h-96 rounded-full bg-cyan-500/5 blur-3xl" />
        <div className="absolute bottom-0 left-20 w-64 h-64 rounded-full bg-purple-500/5 blur-3xl" />
        <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16 relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                Built by Skyler Blue
              </Badge>
              <h1 className="text-3xl sm:text-5xl font-black leading-tight mb-6">
                One Platform.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">
                  Early access.
                </span>
              </h1>
              <p className="text-lg text-gray-300 mb-8 leading-relaxed">
                SkyCoin4444 is an independent evaluation build for learning, games, language exchange, creators, and HOPE AI.
                Financial features, token rewards, and payouts remain disabled.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/dashboard">
                  <Button className="bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold px-6 py-3 rounded-xl">
                    Get Started <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/watch-earn">
                  <Button variant="outline" className="border-white/20 text-white hover:bg-white/5 px-6 py-3 rounded-xl">
                    <Play className="w-4 h-4 mr-2" />Watch preview
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative">
              <div className="w-full max-w-md mx-auto">
                <div className="relative aspect-square">
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 blur-xl" />
                  <img
                    src={LOCAL_MEDIA.founderPortrait}
                    alt="Skyler Blue smiling in glasses"
                    width={720}
                    height={542}
                    decoding="async"
                    className="relative h-full w-full rounded-3xl border border-white/10 object-cover object-top"
                  />
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/60 p-4">
                  <div className="font-bold">Skyler Blue</div>
                  <div className="text-sm text-cyan-400">Founder & CEO · Software Engineer</div>
                  <p className="mt-2 text-xs text-gray-400">Founder of SKYCOIN4444 and Innovative Information Technology Resolutions LLC.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Founder gallery */}
      <section className="max-w-6xl mx-auto px-4 py-10 sm:py-14">
        <h2 className="mb-6 text-2xl font-black sm:text-3xl">Founder photos</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
          {FOUNDER_GALLERY.map((photo) => (
            <figure key={photo.src} className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
                className="aspect-[3/4] h-full w-full object-cover object-top"
              />
            </figure>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-white/5 bg-[#0d1220]/50">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {STATS.map((stat, i) => (
              <div key={i} className="text-center">
                <stat.icon className={`w-6 h-6 mx-auto mb-2 ${stat.color}`} />
                <div className={`text-2xl sm:text-3xl font-black break-words ${stat.color}`}>{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-4xl font-black mb-4">Everything in One Place</h2>
          <p className="text-gray-400 text-lg">Learning, community, and preview tools. Token rewards and payouts stay disabled.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <div key={i} className="bg-[#111827] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all group">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Founder Story */}
      <section className="bg-[#0d1220]/50 border-y border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-4xl font-black mb-4">The Story</h2>
          </div>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-cyan-500 to-purple-500" />
            <div className="space-y-8 pl-12">
              {TIMELINE.map((item, i) => (
                <div key={i} className="relative">
                  <div className="absolute -left-10 w-4 h-4 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 border-2 border-[#0a0e1a]" />
                  <div className="bg-[#111827] border border-white/5 rounded-xl p-4">
                    <Badge className="mb-2 bg-cyan-500/10 border-cyan-500/30 text-cyan-400 text-xs">{item.year}</Badge>
                    <p className="text-gray-300">{item.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 py-12 sm:py-16 text-center">
        <div className="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-white/10 rounded-3xl p-6 sm:p-12">
          <h2 className="text-2xl sm:text-4xl font-black mb-4">Explore the evaluation build</h2>
          <p className="text-gray-400 text-base sm:text-lg mb-8">Public pages are available without an account. Earnings, mining rewards, and user counts are unpublished.</p>
          <div className="flex flex-wrap gap-3 sm:gap-4 justify-center">
            <Link href="/dashboard">
              <Button className="bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-base sm:text-lg">
                Create Account <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/mining">
              <Button variant="outline" className="border-orange-500/40 text-orange-400 hover:bg-orange-500/10 px-6 sm:px-8 py-3 sm:py-4 rounded-xl text-base sm:text-lg">
                <Cpu className="w-5 h-5 mr-2" />Mining preview
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
