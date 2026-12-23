/**
 * IdentityMode — OS Shell: Identity Mode
 * Profile + Trust Score + Wallet + Social Graph
 * Old /profile + /wallet data in the new OS interface
 */
import { Link } from "wouter";
import { Shield, Wallet, Users, Star, TrendingUp, Award, Settings, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export function IdentityMode() {
  const { user } = useAuth();
  const { data: meData } = trpc.auth.me.useQuery();

  const followers = (meData as any)?.followersCount ?? 0;
  const following = (meData as any)?.followingCount ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        {/* Profile header */}
        <div className="card p-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-2xl font-black text-white shrink-0">
              {user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-lg">{user?.name ?? "User"}</h2>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border border-white/10 text-muted-foreground">
                  <Shield className="w-3 h-3" />
                  Trust unpublished
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{user?.email ?? ""}</p>
              <div className="flex items-center gap-4 mt-2">
                <div className="text-center">
                  <div className="font-bold text-sm">{followers}</div>
                  <div className="text-xs text-muted-foreground">Followers</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-sm">{following}</div>
                  <div className="text-xs text-muted-foreground">Following</div>
                </div>
                <div className="text-center">
                  <div className="font-bold text-sm text-muted-foreground">Unpublished</div>
                  <div className="text-xs text-muted-foreground">Balance</div>
                </div>
              </div>
            </div>
            <Link href="/settings">
              <button aria-label="Open settings" className="p-2 rounded-lg hover:bg-secondary/50 transition-colors text-muted-foreground">
                <Settings className="w-4 h-4" />
              </button>
            </Link>
          </div>
        </div>

        {/* Trust score breakdown */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-semibold">Trust Score Breakdown</span>
            <span className="ml-auto text-sm font-semibold text-muted-foreground">Unpublished</span>
          </div>
          <p className="text-xs text-muted-foreground">No verified trust-scoring source is connected. This panel does not invent payment, content, or transaction scores.</p>
        </div>

        {/* Wallet summary */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Wallet className="w-4 h-4 text-green-400" />
            <span className="text-sm font-semibold">Wallet</span>
            <Link href="/wallet" className="ml-auto text-xs text-primary hover:underline flex items-center gap-1">
              Full view <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-secondary/30 rounded-xl p-3 text-center">
              <div className="text-sm font-bold text-muted-foreground">Unpublished</div>
              <div className="text-xs text-muted-foreground">Available</div>
            </div>
            <div className="bg-secondary/30 rounded-xl p-3 text-center">
              <div className="text-sm font-bold text-muted-foreground">Unpublished</div>
              <div className="text-xs text-muted-foreground">Pending</div>
            </div>
            <div className="bg-secondary/30 rounded-xl p-3 text-center">
              <div className="text-sm font-bold text-muted-foreground">Unpublished</div>
              <div className="text-xs text-muted-foreground">Earned</div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">Payments, tips, and wallet balances stay disabled while financial features are off.</p>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { href: "/profile", icon: Users, label: "Full Profile", color: "text-purple-400" },
            { href: "/creator-analytics", icon: TrendingUp, label: "Creator Stats", color: "text-cyan-400" },
            { href: "/leaderboards", icon: Star, label: "Leaderboard", color: "text-yellow-400" },
            { href: "/achievements", icon: Award, label: "Achievements", color: "text-green-400" },
          ].map(item => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <div className="card p-3 flex items-center gap-3 hover:bg-secondary/50 transition-colors cursor-pointer">
                  <Icon className={`w-5 h-5 ${item.color}`} />
                  <span className="text-sm font-medium">{item.label}</span>
                  <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
