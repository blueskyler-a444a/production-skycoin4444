/**
 * ProfileWallet — YC MVP Surface 3
 * Identity + Balance + Activity History + Monetization CTA
 * The "value accumulation" layer of the core loop
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { Link } from "wouter";
import {
  ArrowLeft, Wallet, TrendingUp, DollarSign, Zap, Star,
  Copy, Shield, CheckCircle, ArrowUpRight,
  ArrowDownLeft, Bot, ShoppingBag, Users, MessageSquare,
  Settings, ChevronRight, Edit3, Camera
} from "lucide-react";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export default function ProfileWallet() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "earn">("overview");
  const [copied, setCopied] = useState(false);

  const { data: profile } = trpc.user.profile.useQuery({ userId: user?.id ?? 0 }, { enabled: !!user });
  const { data: walletData } = trpc.wallet.getBalance.useQuery(undefined, { enabled: !!user });

  const balance = (walletData as any)?.balance ?? null;
  const walletAddress = (walletData as any)?.address ?? "Wallet unavailable";
  const profileData = profile as any;

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stats = [
    { label: "Followers", value: profileData?.followersCount ?? "—", icon: Users },
    { label: "Posts", value: profileData?.postsCount ?? "—", icon: MessageSquare },
    { label: "Tips Received", value: "Disabled", icon: DollarSign },
    { label: "AI Actions", value: "—", icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-4">
        <SimulatedPreviewBanner feature="Profile wallet balances and activity" />
      </div>
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border/50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/chat" className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-muted-foreground">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="font-bold text-lg">Profile & Wallet</h1>
        </div>
        <Link href="/settings" className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-muted-foreground">
          <Settings className="w-4 h-4" />
        </Link>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Profile hero */}
        <div className="relative">
          {/* Banner */}
          <div className="h-28 bg-gradient-to-r from-primary/30 via-purple-500/30 to-pink-500/30 relative">
            <button className="absolute bottom-2 right-2 p-1.5 bg-black/40 rounded-lg text-white hover:bg-black/60 transition-colors">
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          {/* Avatar */}
          <div className="px-4 pb-4">
            <div className="flex items-end justify-between -mt-10 mb-3">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-purple-500 border-4 border-background flex items-center justify-center text-2xl font-bold text-white">
                  {user?.username?.[0]?.toUpperCase() ?? "U"}
                </div>
                <button className="absolute bottom-0 right-0 p-1 bg-secondary rounded-full border-2 border-background">
                  <Edit3 className="w-3 h-3" />
                </button>
              </div>
              <div className="flex gap-2">
                <Link href="/chat" className="px-4 py-1.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">
                  Message
                </Link>
                <Link href="/action-panel" className="px-4 py-1.5 bg-secondary/50 hover:bg-secondary rounded-xl text-sm font-medium transition-colors">
                  Actions
                </Link>
              </div>
            </div>
            <div>
              <h2 className="font-bold text-xl">{user?.username ?? "Anonymous"}</h2>
              <p className="text-sm text-muted-foreground">@{user?.username?.toLowerCase() ?? "user"}</p>
              <p className="text-sm mt-1 text-muted-foreground">Building the future of AI-powered messaging 🚀</p>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-2 px-4 mb-4">
          {stats.map(stat => (
            <div key={stat.label} className="card p-2.5 text-center">
              <stat.icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <div className="font-bold text-sm">{stat.value}</div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Wallet card */}
        <div className="mx-4 mb-4 p-4 rounded-2xl bg-gradient-to-br from-primary/20 via-purple-500/10 to-pink-500/10 border border-primary/20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              <span className="font-semibold">SKY444 Wallet</span>
            </div>
            <div className="flex items-center gap-1 text-xs text-green-400">
              <Shield className="w-3 h-3" />
              Secured
            </div>
          </div>
          <div className="mb-3">
            <div className="text-3xl font-bold">{balance == null ? "—" : balance.toLocaleString()} <span className="text-lg text-muted-foreground">SKY</span></div>
            <div className="text-sm text-muted-foreground">USD value unavailable — financial features are disabled</div>
          </div>
          <div className="flex items-center gap-2 bg-black/20 rounded-xl px-3 py-2 mb-3">
            <span className="text-xs font-mono text-muted-foreground flex-1 truncate">{walletAddress}</span>
            <button onClick={copyAddress} className="text-muted-foreground hover:text-foreground transition-colors">
              {copied ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Link href="/action-panel" className="flex flex-col items-center gap-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors">
              <ArrowUpRight className="w-4 h-4 text-red-400" />
              <span className="text-xs">Send</span>
            </Link>
            <Link href="/wallet" className="flex flex-col items-center gap-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors">
              <ArrowDownLeft className="w-4 h-4 text-green-400" />
              <span className="text-xs">Receive</span>
            </Link>
            <Link href="/token-swap" className="flex flex-col items-center gap-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-xs">Swap</span>
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 mb-4">
          <div className="flex gap-1 bg-secondary/30 rounded-xl p-1">
            {(["overview", "activity", "earn"] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${activeTab === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="px-4 pb-8">
          {activeTab === "overview" && (
            <div className="space-y-3">
              <div className="card p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-green-400" /> This Week</h3>
                <p className="text-sm text-muted-foreground">Weekly earnings, spend, and activity totals are unavailable while financial features are disabled.</p>
              </div>
              <div className="card p-4">
                <h3 className="font-semibold mb-3">Quick Links</h3>
                <div className="space-y-2">
                  {[
                    { label: "Creator Analytics", href: "/creator-analytics", icon: TrendingUp },
                    { label: "Subscriptions", href: "/subscriptions", icon: Star },
                    { label: "Marketplace", href: "/marketplace", icon: ShoppingBag },
                    { label: "AI Engineer", href: "/ai-engineer", icon: Bot },
                  ].map(link => (
                    <Link key={link.href} href={link.href} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <link.icon className="w-4 h-4 text-primary" />
                        <span className="text-sm">{link.label}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "activity" && (
            <div className="card p-4 text-sm text-muted-foreground">
              No verified wallet activity is available. Fabricated tips, subscriptions, and service payments are not shown.
            </div>
          )}

          {activeTab === "earn" && (
            <div className="space-y-3">
              <div className="card p-4 border border-primary/30 bg-primary/5">
                <h3 className="font-bold mb-1 flex items-center gap-2"><Zap className="w-4 h-4 text-yellow-400" /> Earning is disabled</h3>
                <p className="text-sm text-muted-foreground">Tips, sales, staking yield, and cashback are unavailable until financial features complete an independent review.</p>
              </div>
              <div className="card p-4">
                <h3 className="font-semibold mb-3">Monetization Options</h3>
                <div className="space-y-2">
                  {[
                    { label: "Creator Subscriptions", desc: "Charge monthly for exclusive content", href: "/creator-monetization" },
                    { label: "Sell in Marketplace", desc: "List products, templates, services", href: "/marketplace" },
                    { label: "Staking Rewards", desc: "Earn yield on your SKY444", href: "/staking" },
                    { label: "Referral Program", desc: "Earn 10% on referrals", href: "/affiliate" },
                  ].map(opt => (
                    <Link key={opt.href} href={opt.href} className="flex items-center justify-between p-3 rounded-xl hover:bg-secondary/30 transition-colors">
                      <div>
                        <div className="text-sm font-medium">{opt.label}</div>
                        <div className="text-xs text-muted-foreground">{opt.desc}</div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
