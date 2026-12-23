import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/_core/hooks/useAuth";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

export default function CitizenPassport() {
  const { user } = useAuth();
  const { data: myProfile } = trpc.enterprise.behavior.myProfile.useQuery();
  const archetype = myProfile?.archetype ?? "Unpublished";
  const joinDate = (user as Record<string, unknown>)?.createdAt
    ? new Date((user as Record<string, unknown>).createdAt as string).toLocaleDateString()
    : "Join date unpublished";

  return (
    <div className="min-h-screen overflow-x-hidden bg-black text-white">
      <div className="max-w-4xl mx-auto px-6 pt-6">
        <SimulatedPreviewBanner feature="Citizen passport" />
      </div>
      <div className="bg-gradient-to-br from-yellow-950/40 via-black to-purple-950/20 border-b border-yellow-500/20">
        <div className="max-w-4xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative shrink-0">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-yellow-500/30 to-purple-500/30 border-2 border-yellow-500/40 flex items-center justify-center">
                <span className="text-5xl">🪪</span>
              </div>
            </div>
            <div className="flex-1 text-center md:text-left">
              <div className="text-xs text-yellow-500/60 uppercase tracking-widest mb-1">
                Stored account record
              </div>
              <h1 className="text-3xl font-black text-white mb-1">{user?.name ?? "Anonymous"}</h1>
              <div className="text-lg font-bold text-white/70 mb-3">Citizenship tier unpublished</div>
              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                <Badge className="bg-yellow-500/20 text-yellow-400 border-0">{archetype}</Badge>
                <Badge className="bg-white/10 text-white/60 border-0">Since {joinDate}</Badge>
                <Badge className="bg-white/10 text-white/60 border-0">Verification unpublished</Badge>
              </div>
            </div>
            <div className="text-center shrink-0">
              <div className="text-xs text-white/40 uppercase tracking-widest mb-1">TRUST SCORE</div>
              <div className="text-2xl font-black text-white/70">Unpublished</div>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-yellow-500/20">
            <div className="font-mono text-xs text-white/30">
              Stored member id: {user?.id ?? "unsigned"}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        <div>
          <h2 className="text-xs text-white/40 uppercase tracking-widest mb-4">REPUTATION DIMENSIONS</h2>
          <p className="text-sm text-white/60">Learning, building, teaching, community, and trust scores stay unpublished. This page does not invent citizenship ranks from heuristic activity signals.</p>
        </div>

        <Card className="bg-black/60 border-yellow-500/20">
          <CardHeader>
            <CardTitle className="text-yellow-400 text-sm uppercase tracking-widest">
              CITIZENSHIP RIGHTS & PRIVILEGES
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-white/60">Governance voting, premium AI, elite councils, mentoring ranks, and venture-studio launch rights stay unpublished. Staking rewards disabled.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
