import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

interface LifeDimension {
  key: string;
  label: string;
  icon: string;
  description: string;
}

function DimensionCard({ dim }: { dim: LifeDimension }) {
  return (
    <Card className="bg-black/60 border-white/10 hover:border-yellow-500/40 transition-all duration-300">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{dim.icon}</span>
            <span className="text-sm font-semibold text-white/70 uppercase tracking-wider">
              {dim.label}
            </span>
          </div>
        </div>
        <div className="text-2xl font-black text-white/70 font-mono mb-2">Unpublished</div>
        <Progress value={0} className="h-1.5 mb-2" />
        <p className="text-xs text-white/40">{dim.description}</p>
      </CardContent>
    </Card>
  );
}

export default function LifeCommand() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "actions" | "history">("overview");

  const { data: twin } = trpc.hopeIntelligence.twin.get.useQuery();
  const { data: today } = trpc.hopeIntelligence.missionControl.today.useQuery();
  const { data: myProfile } = trpc.enterprise.behavior.myProfile.useQuery();
  const archetype = myProfile?.archetype ?? "Unpublished";

  const dimensions: LifeDimension[] = [
    { key: "wealth", label: "Wealth", icon: "💰", description: "Token holdings and staking rewards stay unpublished" },
    { key: "knowledge", label: "Knowledge", icon: "🧠", description: "Stored learning records only. Course completions stay unpublished." },
    { key: "influence", label: "Influence", icon: "⚡", description: "Governance vote totals stay unpublished." },
    { key: "purpose", label: "Purpose", icon: "🎯", description: "Mission completion claims stay unpublished." },
    { key: "productivity", label: "Productivity", icon: "⚙️", description: "Daily task claims stay unpublished." },
    { key: "connection", label: "Connection", icon: "🌐", description: "Network growth claims stay unpublished." },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-black text-white">
      <div className="max-w-6xl mx-auto px-6 pt-6">
        <SimulatedPreviewBanner feature="Life Command" />
      </div>
      {/* Header */}
      <div className="border-b border-yellow-500/20 bg-gradient-to-r from-black via-yellow-950/10 to-black">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-white tracking-widest uppercase">
                LIFE COMMAND
              </h1>
              <p className="text-sm text-yellow-500/60 mt-1">
                Your personal operating system — {archetype} archetype
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-white/40 uppercase tracking-widest">Life Score</div>
              <div className="text-2xl font-black text-white/70">Unpublished</div>
              <Badge className="text-white/60 bg-transparent border border-current text-xs mt-1">
                Rank unpublished
              </Badge>
            </div>
          </div>

          <p className="mt-6 text-xs text-white/40">Life-score ranks stay unpublished. This page does not invent a progress ladder.</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Tabs */}
        <div className="flex gap-2">
          {(["overview", "actions", "history"] as const).map((tab) => (
            <Button
              key={tab}
              variant={activeTab === tab ? "default" : "outline"}
              size="sm"
              className={
                activeTab === tab
                  ? "bg-yellow-500 text-black font-bold"
                  : "border-white/20 text-white/60 hover:text-white"
              }
              onClick={() => setActiveTab(tab)}
            >
              {tab.toUpperCase()}
            </Button>
          ))}
        </div>

        {activeTab === "overview" && (
          <>
            {/* 6 Dimensions Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {dimensions.map((dim) => (
                <DimensionCard key={dim.key} dim={dim} />
              ))}
            </div>

            {/* Digital Twin Summary */}
            {twin && (
              <Card className="bg-black/60 border-yellow-500/20">
                <CardHeader>
              <CardTitle className="text-yellow-400 text-sm uppercase tracking-widest">
                DIGITAL TWIN — {user?.name ?? "Your AI Self"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-white/5 rounded-lg">
                      <div className="text-xs text-white/40 mb-1">Personality</div>
                      <div className="text-white font-semibold">{(twin as Record<string, unknown>).personality as string ?? "Unpublished"}</div>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg">
                      <div className="text-xs text-white/40 mb-1">Primary Goal</div>
                      <div className="text-white font-semibold">{(twin as Record<string, unknown>).primaryGoal as string ?? "Unpublished"}</div>
                    </div>
                    <div className="p-4 bg-white/5 rounded-lg">
                      <div className="text-xs text-white/40 mb-1">Memory Depth</div>
                      <div className="text-white font-semibold">{(twin as Record<string, unknown>).memoryDepth as number ?? twin.goals?.length ?? 0} memories</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Today's Priority Actions */}
            <Card className="bg-black/60 border-yellow-500/20">
              <CardHeader>
                <CardTitle className="text-yellow-400 text-sm uppercase tracking-widest">
                  TODAY'S PRIORITY ACTIONS
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {today?.suggestions?.slice(0, 5).map((suggestion: string, i: number) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10 hover:border-yellow-500/30 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-400 text-xs font-bold shrink-0">
                      {i + 1}
                    </div>
                    <span className="text-sm text-white/80">{suggestion}</span>
                    <Badge className="ml-auto bg-yellow-500/10 text-yellow-400 text-xs border-0 shrink-0">
                      XP unpublished
                    </Badge>
                  </div>
                )) ?? (
                  <div className="text-center py-6 text-white/30">
                    <div className="text-3xl mb-2">🎯</div>
                    <div className="text-sm">Complete your first mission to unlock AI suggestions</div>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "actions" && (
          <div className="grid md:grid-cols-2 gap-4">
            {[
              { icon: "📚", label: "Open school outlines", desc: "Course rewards stay unpublished", href: "/school", color: "blue" },
              { icon: "🗳️", label: "Open stored proposals", desc: "Token voting stays disabled", href: "/governance", color: "purple" },
              { icon: "🚀", label: "Open mission control", desc: "Purpose scores stay unpublished", href: "/mission-control", color: "emerald" },
              { icon: "💎", label: "Staking disabled", desc: "Wealth scores stay unpublished", href: "/staking", color: "yellow" },
              { icon: "🤝", label: "Open community", desc: "Connection scores stay unpublished", href: "/community", color: "pink" },
              { icon: "🏗️", label: "Open creator tools", desc: "Productivity scores stay unpublished", href: "/creator-studio", color: "orange" },
            ].map((action, i) => (
              <button
                key={i}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-yellow-500/40 hover:bg-white/10 transition-all text-left"
                onClick={() => window.location.href = action.href}
              >
                <span className="text-3xl">{action.icon}</span>
                <div>
                  <div className="font-semibold text-white">{action.label}</div>
                  <div className="text-xs text-white/40">{action.desc}</div>
                </div>
                <span className="ml-auto text-white/20">→</span>
              </button>
            ))}
          </div>
        )}

        {activeTab === "history" && (
          <Card className="bg-black/60 border-yellow-500/20">
            <CardHeader>
              <CardTitle className="text-yellow-400 text-sm uppercase tracking-widest">
                LIFE HISTORY — THE HISTORY OF YOU
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-px bg-yellow-500/20" />
                <div className="space-y-4 pl-10">
                  {[
                    { date: "Stored account", event: user?.name ? `Signed in as ${user.name}` : "Sign in to load stored account history", icon: "⚡" },
                    { date: "History", event: "Life-score milestones stay unpublished", icon: "🌟" },
                  ].map((item, i) => (
                    <div key={i} className="relative flex items-start gap-3">
                      <div className="absolute -left-6 w-4 h-4 rounded-full bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center text-xs">
                        {item.icon}
                      </div>
                      <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex-1">
                        <div className="text-xs text-yellow-500/60 mb-1">{item.date}</div>
                        <div className="text-sm text-white">{item.event}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
