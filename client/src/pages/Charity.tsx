import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Heart, HandHeart, Users, Sparkles, Vote,
  Trophy, BarChart3, Target, Coins, Shield,
} from "lucide-react";
import { Sky444tTreasuryBanner } from "@/components/Sky444tTreasuryBanner";
import { CharityBossGoalCard } from "@/components/CharityBossGoalCard";
import { CharityKarmaHub } from "@/components/CharityKarmaHub";
import { CharityImpactCalculator } from "@/components/CharityImpactCalculator";
import { CharityFullCircleHub } from "@/components/CharityFullCircleHub";
import { Link } from "wouter";
import { GROWTH_DISCLAIMER } from "@shared/growth";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";


export default function Charity() {
  const { isAuthenticated } = useAuth();
  const [application, setApplication] = useState({ title: "", description: "", goal: "", category: "community", organizationName: "", organizationCountry: "", organizationRegistrationNumber: "", organizationWebsite: "", evidenceUrl: "" });
  const createCampaign = trpc.charity.create.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        toast.success("Campaign submitted for review. It will remain private until approved.");
        setApplication({ title: "", description: "", goal: "", category: "community", organizationName: "", organizationCountry: "", organizationRegistrationNumber: "", organizationWebsite: "", evidenceUrl: "" });
        refetchMyApplications();
      } else toast.error(result.message || "Submission could not be saved.");
    },
    onError: () => toast.error("Submission failed. Please review the required fields and try again."),
  });
  const { data: campaigns, isLoading } = trpc.charity.campaigns.useQuery({});
  const { data: myApplications = [], refetch: refetchMyApplications } = trpc.charity.myApplications.useQuery(
    { limit: 50 }, { enabled: isAuthenticated, refetchInterval: 30000 }
  );
  const { data: charityStats } = trpc.charity.stats.useQuery();
  const transparency = trpc.missingAreas.charityTransparency.useQuery();
  const wagerHistory = trpc.ecosystemPillars.wagerHistory.useQuery(undefined, { enabled: isAuthenticated });
  const { data: impactSummary } = trpc.ecosystemPillars.impact.useQuery();
  const { data: growthCharity } = trpc.growthLoop.charityMilestones.useQuery(undefined, { refetchInterval: 8000 });
  const impactMetrics = [
    { label: "Active Campaigns", value: String(charityStats?.activeCampaigns ?? "—"), icon: Target, color: "text-primary" },
    { label: "Total Campaigns", value: String(charityStats?.totalCampaigns ?? "—"), icon: HandHeart, color: "text-purple-400" },
    { label: "Donation processing", value: "Not connected", icon: Coins, color: "text-[oklch(0.7_0.2_60)]" },
    { label: "Recorded donations", value: "Unpublished", icon: Users, color: "text-green-400" },
  ];

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden">
      {/* ═══ CINEMATIC CHARITY HERO ═══ */}
      <section className="hero-cinematic overflow-hidden border-b border-slate-800/60" style={{ minHeight: 320 }}>
        <div className="glow-orb glow-orb-pink w-96 h-96 -top-20 right-0 animate-hero-float" />
        <div className="glow-orb w-64 h-64 bottom-0 left-10 animate-hero-float" style={{ background: 'oklch(0.55 0.24 15 / 0.18)', animationDelay: '2s' }} />
        <div className="container mx-auto px-4 relative z-10 py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/30 bg-red-500/10 mb-6">
              <Heart className="h-3.5 w-3.5 text-red-400 animate-pulse" />
              <span className="text-xs font-bold text-red-400 tracking-wide">COMMUNITY CAUSES & CAMPAIGN REVIEW</span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black mb-4 leading-tight text-rainbow">
              <span className="text-white">Charity</span>{' '}
              <span className="text-gradient">Hub</span>
            </h1>
            <p className="text-lg leading-relaxed max-w-xl desc-metallic">
              Discover community causes, review campaign verification, learn about local impact, and support giving when secure donation processing is available.
            </p>
            <div className="mt-6 max-w-3xl"><Sky444tTreasuryBanner compact /></div>
            <p className="mt-3 max-w-3xl text-xs text-slate-400">{GROWTH_DISCLAIMER}</p>
            <div className="mt-6 max-w-3xl"><CharityBossGoalCard /></div>
            <div className="mt-4 max-w-3xl"><GuestBrowseCta surface="charity" /></div>
            <p className="mt-4 text-sm text-white/70">
              <Link href="/karma" className="text-emerald-300 underline">Open the Karma pledge calculator</Link>
              {" · "}
              <Link href="/impact" className="text-rose-300 underline">Open the public Impact page</Link>
              {" · "}
              <Link href="/impact-map" className="text-emerald-300 underline">Open the PGP-signed Proof of Charity Impact Map</Link>
              {" · "}
              <Link href="/squads" className="text-cyan-300 underline">Squad turf wars</Link>
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
            {impactMetrics.map((metric, i) => (
              <div key={metric.label} className="card-epic overflow-hidden p-4 sm:p-5 text-center animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 bg-white/5">
                  <metric.icon className={`w-5 h-5 ${metric.color}`} />
                </div>
                <div className={`text-xl sm:text-3xl font-black leading-tight break-words stat-number ${metric.color} mb-1`}>{metric.value}</div>
                <div className="text-xs text-slate-500">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-800/60 py-8">
        <div className="container mx-auto space-y-6 px-4">
          <CharityImpactCalculator />
          <CharityFullCircleHub />
          <CharityKarmaHub />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card-epic p-5">
              <h2 className="mb-3 text-lg font-bold">Community charity milestones</h2>
              <p className="mb-4 text-xs text-slate-400">Progress is fueled automatically by Charity Wager splits, zap splits, and Super Shop charity contributions. Points are sandbox impact records, not cash donations.</p>
              {(growthCharity?.milestones ?? []).map((milestone) => (
                <div key={milestone.id} className="mb-3">
                  <div className="flex justify-between text-sm">
                    <span>{milestone.label}</span>
                    <span>{milestone.progress}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-muted/30">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${milestone.progress}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{milestone.summary}</p>
                </div>
              ))}
            </div>
            <div className="card-epic p-5">
              <h2 className="mb-3 text-lg font-bold">Top Charity Champions</h2>
              <p className="mb-4 text-xs text-slate-400">Public handles ranked by sandbox charity impact from wagers, zaps, and shop contributions.</p>
              {(growthCharity?.champions ?? []).length === 0 && <p className="text-sm text-slate-500">No champion scores yet.</p>}
              {(growthCharity?.champions ?? []).map((row) => (
                <div key={`${row.rank}-${row.handle}`} className="mb-2 flex justify-between text-sm">
                  <span>#{row.rank} @{row.handle}</span>
                  <span className="font-mono text-primary">{row.points} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-24">
        <div className="container mx-auto px-4">
          <Tabs defaultValue="campaigns" className="w-full max-w-full">
            <div className="max-w-full overflow-x-auto">
            <TabsList className="inline-flex h-auto w-max min-w-full max-w-none bg-card/80 border border-border/50">
              <TabsTrigger value="campaigns" className="flex-1 whitespace-nowrap">
                <HandHeart className="w-4 h-4 mr-1.5" /> Campaigns
              </TabsTrigger>
              <TabsTrigger value="apply" className="flex-1 whitespace-nowrap">Apply</TabsTrigger>
              {isAuthenticated && <TabsTrigger value="applications" className="flex-1 whitespace-nowrap">My applications</TabsTrigger>}
              <TabsTrigger value="dao" className="flex-1 whitespace-nowrap">
                <Vote className="w-4 h-4 mr-1.5" /> DAO Voting
              </TabsTrigger>
              <TabsTrigger value="leaderboard" className="flex-1 whitespace-nowrap">
                <Trophy className="w-4 h-4 mr-1.5" /> Leaderboard
              </TabsTrigger>
              <TabsTrigger value="impact" className="flex-1 whitespace-nowrap">
                <BarChart3 className="w-4 h-4 mr-1.5" /> Impact
              </TabsTrigger>
              <TabsTrigger value="wagers" className="flex-1 whitespace-nowrap">Wager history</TabsTrigger>
            </TabsList>
            </div>

            {/* Campaigns Tab */}
            <TabsContent value="campaigns" className="mt-6">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="p-5 rounded-xl border border-border/50 animate-pulse">
                      <div className="h-4 bg-muted/20 rounded w-1/3 mb-3" />
                      <div className="h-5 bg-muted/20 rounded w-2/3 mb-2" />
                      <div className="h-3 bg-muted/20 rounded w-full mb-4" />
                      <div className="h-2 bg-muted/20 rounded w-full" />
                    </div>
                  ))}
                </div>
              ) : campaigns && campaigns.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campaigns.map((c: any) => {
                    const progress = 0;
                    return (
                      <div key={c.id} className="p-5 rounded-xl border border-border/50 bg-card/80 hover:border-primary/30 transition-all">
                        <div className="flex items-center gap-2 mb-3">
                          <Badge variant="outline" className="text-[10px]">{c.category}</Badge>
                          {c.isVerified && <Badge className="text-[10px] bg-green-600/10 text-green-400 border-green-500/30"><Shield className="w-2.5 h-2.5 mr-1" /> Reviewed</Badge>}
                          <Badge className={`text-[10px] ${c.status === "active" ? "bg-purple-600/10 text-purple-400 border-purple-500/30" : "bg-muted/20 text-muted-foreground"}`}>
                            {c.status}
                          </Badge>
                        </div>
                        <h3 className="font-semibold mb-2">{c.title}</h3>
                        <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{c.description}</p>
                        <div className="mb-2">
                          {/* Progress bar with milestone markers */}
                          <div className="relative h-3 bg-background/50 rounded-full overflow-visible border border-border/30 mb-1">
                            <div className="h-full bg-gradient-to-r from-primary to-[oklch(0.72_0.28_160)] rounded-full transition-all" style={{ width: `${Math.min(100, progress)}%` }} />
                            {/* Milestone markers at 25%, 50%, 75% */}
                            {[25, 50, 75].map(pct => (
                              <div key={pct} className="absolute top-0 bottom-0 w-0.5 flex flex-col items-center" style={{ left: `${pct}%` }}>
                                <div className={`w-2 h-2 rounded-full border-2 mt-0.5 transition-all ${progress >= pct ? "bg-[oklch(0.80_0.18_70)] border-[oklch(0.80_0.18_70)]" : "bg-background border-border/50"}`} />
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between text-[9px] text-muted-foreground/50 px-1">
                            <span>25%</span><span>50%</span><span>75%</span><span>100%</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs mb-4">
                          <span className="font-mono text-primary">Donation processing is not connected</span>
                          <span className="text-muted-foreground">Raised totals unpublished</span>
                        </div>
                        <Button size="sm" variant="outline" className="w-full text-xs" disabled>
                          <Heart className="w-3 h-3 mr-1" /> Donations opening after payment review
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16">
                  <HandHeart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">No Active Campaigns</h3>
                  <p className="text-muted-foreground text-sm max-w-md mx-auto">
                    No verified campaigns are available yet. New submissions remain unpublished until an authorized review confirms the organization, campaign details, and recipient information.
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="apply" className="mt-6">
              <div className="max-w-3xl mx-auto rounded-xl border border-border/50 bg-card/80 p-6">
                <h2 className="text-xl font-bold mb-2">Submit a community campaign</h2>
                <p className="text-sm text-muted-foreground mb-5">Applications are reviewed by an authorized administrator. Submission does not create a verified nonprofit status or enable donations.</p>
                {!isAuthenticated ? (
                  <Button onClick={() => { window.location.href = "/login"; }}>Sign in to apply</Button>
                ) : (
                  <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={(event) => {
                    event.preventDefault();
                    createCampaign.mutate({
                      title: application.title, description: application.description,
                      goal: Number(application.goal), category: application.category,
                      organizationName: application.organizationName,
                      organizationCountry: application.organizationCountry,
                      organizationRegistrationNumber: application.organizationRegistrationNumber || undefined,
                      organizationWebsite: application.organizationWebsite || undefined,
                      evidenceUrl: application.evidenceUrl,
                    });
                  }}>
                    <label className="text-sm">Campaign title<input required maxLength={200} value={application.title} onChange={e => setApplication(v => ({ ...v, title: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Organization / group name<input required maxLength={200} value={application.organizationName} onChange={e => setApplication(v => ({ ...v, organizationName: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Organization country<input required maxLength={100} value={application.organizationCountry} onChange={e => setApplication(v => ({ ...v, organizationCountry: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Registration number (if applicable)<input maxLength={120} value={application.organizationRegistrationNumber} onChange={e => setApplication(v => ({ ...v, organizationRegistrationNumber: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Organization website (HTTPS)<input type="url" placeholder="https://" value={application.organizationWebsite} onChange={e => setApplication(v => ({ ...v, organizationWebsite: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Evidence / registration document link (HTTPS) *<input required type="url" placeholder="https://" value={application.evidenceUrl} onChange={e => setApplication(v => ({ ...v, evidenceUrl: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Funding goal (display only)<input required type="number" min="1" step="0.01" value={application.goal} onChange={e => setApplication(v => ({ ...v, goal: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <label className="text-sm">Category<select value={application.category} onChange={e => setApplication(v => ({ ...v, category: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2"><option value="community">Community</option><option value="education">Education</option><option value="health">Health</option><option value="environment">Environment</option><option value="animals">Animals</option><option value="disaster_relief">Disaster relief</option><option value="poverty">Poverty relief</option><option value="other">Other</option></select></label>
                    <label className="text-sm md:col-span-2">Campaign purpose and planned use of funds<textarea required minLength={10} rows={4} value={application.description} onChange={e => setApplication(v => ({ ...v, description: e.target.value }))} className="mt-1 w-full rounded-md border border-border bg-background p-2" /></label>
                    <div className="md:col-span-2"><Button type="submit" disabled={createCampaign.isPending}>{createCampaign.isPending ? "Submitting…" : "Submit for review"}</Button><p className="text-xs text-muted-foreground mt-2">Do not submit sensitive personal data. Public listing requires approval; donations remain disabled.</p></div>
                  </form>
                )}
              </div>
            </TabsContent>

            {isAuthenticated && <TabsContent value="applications" className="mt-6">
              <div className="max-w-3xl mx-auto space-y-4">
                <div><h2 className="text-xl font-bold">My campaign applications</h2><p className="text-sm text-muted-foreground">Track your submissions. Status updates appear after an administrator completes a review.</p></div>
                {myApplications.length === 0 ? <div className="rounded-xl border border-border/50 bg-card/80 p-8 text-center"><HandHeart className="w-10 h-10 mx-auto mb-3 text-muted-foreground"/><h3 className="font-semibold">No applications yet</h3><p className="text-sm text-muted-foreground mt-1">Submit a campaign to see its review status here.</p></div> : myApplications.map((item: any) => <div key={item.id} className="rounded-xl border border-border/50 bg-card/80 p-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{item.title}</h3><p className="text-xs text-muted-foreground">{item.organizationName} · Submitted {new Date(item.createdAt).toLocaleDateString()}</p>{item.reviewedAt && <p className="text-xs text-muted-foreground mt-1">Reviewed {new Date(item.reviewedAt).toLocaleDateString()}</p>}</div><Badge variant={item.reviewStatus === "approved" ? "default" : "outline"}>{item.reviewStatus === "pending" ? "Awaiting review" : item.reviewStatus === "approved" ? "Approved" : "Not approved"}</Badge></div>)}
                <p className="text-xs text-muted-foreground">Approval means the campaign passed this platform's publication review; it is not a government nonprofit certification. Donations remain unavailable until payment processing is approved and connected.</p>
              </div>
            </TabsContent>}

            {/* Governance is intentionally not presented as live until real proposals and voting are wired to persisted records. */}
            <TabsContent value="dao" className="mt-6">
              <div className="max-w-2xl mx-auto rounded-xl border border-border/50 bg-card/80 p-6 text-center">
                <Vote className="w-10 h-10 text-primary mx-auto mb-3" />
                <h3 className="text-lg font-bold mb-2">Community grant governance</h3>
                <p className="text-sm text-muted-foreground">Grant proposals, eligibility rules, vote records, quorum, and execution controls are being prepared. No live DAO vote or fund-allocation authority is active in this preview.</p>
              </div>
            </TabsContent>

            {/* Leaderboard Tab */}
            <TabsContent value="leaderboard" className="mt-6">
              <div className="max-w-2xl mx-auto rounded-xl border border-border/50 bg-card/80 p-6 text-center">
                <Trophy className="w-10 h-10 text-yellow-400 mx-auto mb-3" />
                <h3 className="text-lg font-bold mb-2">Giving recognition</h3>
                <p className="text-sm text-muted-foreground">A public donor leaderboard is not enabled. We will not publish donor identities or amounts until privacy controls, anonymous-giving rules, and verified donation records are in place.</p>
              </div>
            </TabsContent>

            {/* Impact Analytics Tab */}
            <TabsContent value="wagers" className="mt-6">
              <div className="space-y-4">
                <div className="rounded-xl border border-border/50 bg-card/80 p-5">
                  <h2 className="text-lg font-bold">Transparent totals from recorded rows</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{transparency.data?.disclaimer}</p>
                  <p className="mt-3 font-mono text-sm">Impact points: {transparency.data?.impact.totalPoints ?? impactSummary?.totalPoints ?? 0}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(transparency.data?.causes ?? []).map((cause) => {
                      const live = transparency.data?.impact.byCause.find((row) => row.id === cause.id);
                      return (
                        <div key={cause.id} className="rounded-xl border border-border/40 p-3">
                          <p className="font-medium">{cause.name}</p>
                          <p className="text-xs text-muted-foreground">{cause.summary}</p>
                          <p className="mt-2 font-mono text-xs">{live?.points ?? 0} recorded points</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="rounded-xl border border-border/50 bg-card/80 p-5">
                  <h2 className="text-lg font-bold">Charity wager history</h2>
                  {!isAuthenticated && <p className="mt-2 text-sm text-muted-foreground">Sign in to see your recorded charity wager rounds.</p>}
                  {isAuthenticated && (wagerHistory.data ?? []).length === 0 && <p className="mt-2 text-sm text-muted-foreground">No charity wager rounds recorded for this account.</p>}
                  {(wagerHistory.data ?? []).map((row: any, index: number) => (
                    <div key={`${row.game}-${index}`} className="mt-2 flex justify-between text-sm">
                      <span>{row.game} · {row.causeId}</span>
                      <span className="font-mono">{row.wager} SKY444T · {row.charityPoints} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="impact" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl border border-border/50 bg-card/80">
                  <h3 className="font-semibold mb-3 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> Sandbox impact by cause</h3>
                  <p className="text-xs text-muted-foreground mb-3">{impactSummary?.note}</p>
                  {(impactSummary?.byCause ?? []).map((cause) => (
                    <div key={cause.id} className="mb-3">
                      <div className="flex justify-between text-sm"><span>{cause.name}</span><span>{cause.points} pts</span></div>
                      <div className="mt-1 h-2 rounded-full bg-muted/30"><div className="h-2 rounded-full bg-primary" style={{ width: `${cause.progress}%` }} /></div>
                    </div>
                  ))}
                </div>
                <div className="p-5 rounded-xl border border-border/50 bg-card/80">
                  <h3 className="font-semibold mb-3 flex items-center gap-2"><Sparkles className="w-4 h-4 text-yellow-400" /> Contribution sources</h3>
                  <p className="text-sm text-muted-foreground mb-3">Live audited disbursements: {impactSummary?.liveAuditedDisbursements ?? 0}. Sandbox points: {impactSummary?.totalPoints ?? 0}.</p>
                  {(impactSummary?.bySource ?? []).map((row) => (
                    <div key={row.source} className="flex justify-between text-sm mb-2"><span className="capitalize">{row.source}</span><span>{row.points}</span></div>
                  ))}
                  <div className="mt-4 flex gap-2">
                    <Link href="/gaming-for-charity"><Button size="sm" variant="outline">Gaming for Charity</Button></Link>
                    <Link href="/marketplace"><Button size="sm" variant="outline">Super Shop</Button></Link>
                  </div>
                </div>
                <div className="p-5 rounded-xl border border-border/50 bg-card/80 md:col-span-2">
                  <h3 className="font-semibold mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-purple-400" /> Transparency standards</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                    <li>Campaigns must pass organization and recipient review before public listing.</li>
                    <li>Donation totals must come from persisted records and confirmed payment or chain receipts.</li>
                    <li>Fees, refunds, disbursements, and outcomes must be reported separately.</li>
                    <li>Independent audit or partner claims will only be displayed when evidence is available.</li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-4">Donation processing is disabled in this preview. No donation or disbursement is represented as completed.</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </div>
  );
}
