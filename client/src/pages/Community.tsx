import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Users, Shield, Hash, Lock, Globe, MessageCircle, Plus, Search, Coins
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { getLoginUrl } from "@/const";

export default function Community() {
  const { isAuthenticated } = useAuth();
  const { data: communities, isLoading } = trpc.community.list.useQuery({});
  const [searchQuery, setSearchQuery] = useState("");

  const joinCommunity = trpc.community.join.useMutation({
    onSuccess: () => toast.success("Joined community!"),
    onError: () => toast.error("Please sign in to join."),
  });

  const displayCommunities = Array.isArray(communities) ? communities : [];
  const tokenGatedCount = displayCommunities.filter((community: any) => community.tokenGated).length;
  const memberCount = displayCommunities.reduce((sum: number, community: any) => sum + Number(community.members || community.memberCount || 0), 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Communities
              </span>
            </h1>
            <p className="text-muted-foreground">Browse stored communities. Channel, role, and token-gated tabs are preview scaffolds.</p>
          </div>
          {isAuthenticated ? (
            <a href="/communities/create">
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                <Plus className="w-4 h-4 mr-2" /> Create Community
              </Button>
            </a>
          ) : (
            <a href={getLoginUrl()}>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">Sign In</Button>
            </a>
          )}
        </div>

        <Card className="p-4 mb-8 border-border/50 bg-card/80 text-sm text-muted-foreground">
          Official Discord, Telegram, Reddit, and X destinations are unpublished. Use stored communities below, or open Social to browse posts.
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 text-center border-border/50 bg-card/80">
            <Globe className="w-5 h-5 text-primary mx-auto mb-2" />
            <div className="text-xl font-mono font-bold">{displayCommunities.length}</div>
            <div className="text-xs text-muted-foreground">Communities</div>
          </Card>
          <Card className="p-4 text-center border-border/50 bg-card/80">
            <Users className="w-5 h-5 text-blue-400 mx-auto mb-2" />
            <div className="text-xl font-mono font-bold">{memberCount}</div>
            <div className="text-xs text-muted-foreground">Stored members</div>
          </Card>
          <Card className="p-4 text-center border-border/50 bg-card/80">
            <Lock className="w-5 h-5 text-yellow-400 mx-auto mb-2" />
            <div className="text-xl font-mono font-bold">{tokenGatedCount}</div>
            <div className="text-xs text-muted-foreground">Token-Gated</div>
          </Card>
          <Card className="p-4 text-center border-border/50 bg-card/80">
            <MessageCircle className="w-5 h-5 text-purple-400 mx-auto mb-2" />
            <div className="text-xl font-mono font-bold">—</div>
            <div className="text-xs text-muted-foreground">Messages unpublished</div>
          </Card>
        </div>

        <Tabs defaultValue="browse" className="w-full">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-card/80 border border-border/50">
            <TabsTrigger value="browse" className="min-w-[7.5rem] flex-1">
              <Globe className="w-3 h-3 mr-1.5" /> Browse
            </TabsTrigger>
            <TabsTrigger value="channels" className="min-w-[7.5rem] flex-1">
              <Hash className="w-3 h-3 mr-1.5" /> Channels
            </TabsTrigger>
            <TabsTrigger value="roles" className="min-w-[7.5rem] flex-1">
              <Shield className="w-3 h-3 mr-1.5" /> Roles
            </TabsTrigger>
            <TabsTrigger value="token-gated" className="min-w-[7.5rem] flex-1">
              <Lock className="w-3 h-3 mr-1.5" /> Token-Gated
            </TabsTrigger>
          </TabsList>

          {/* Browse Communities */}
          <TabsContent value="browse" className="mt-4">
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search communities..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-card/80 border-border/50"
                />
              </div>
            </div>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading communities…</p>
            ) : displayCommunities.length === 0 ? (
              <Card className="p-6 border-border/50 bg-card/80 text-sm text-muted-foreground">
                No communities are published yet. Create one if you are signed in, or open Social to browse posts.
              </Card>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(displayCommunities as any[])
                .filter((c: any) => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((community: any) => (
                <Card
                  key={community.id}
                  className="p-4 border-border/50 bg-card/80 hover:border-primary/30 transition-all"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">
                        {community.icon || community.name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm truncate">{community.name}</h3>
                        {community.tokenGated && <Lock className="w-3 h-3 text-yellow-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{community.members || community.memberCount || 0} members</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{community.description || "No description"}</p>
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px]">{community.category || "General"}</Badge>
                    <Button size="sm" variant="outline" className="h-7 text-xs border-border/50" onClick={() => {
                      if (!isAuthenticated) { toast.error("Sign in to join"); return; }
                      joinCommunity.mutate({ communityId: community.id });
                    }} disabled={joinCommunity.isPending}>
                      {joinCommunity.isPending ? "Joining..." : "Join"}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            )}
          </TabsContent>

          {/* Channels */}
          <TabsContent value="channels" className="mt-4">
            <Card className="p-6 border-border/50 bg-card/80 text-sm text-muted-foreground">
              Community channels are unpublished. Open Channels to browse stored communities, or create a community if you are signed in.
            </Card>
          </TabsContent>

          {/* Roles */}
          <TabsContent value="roles" className="mt-4">
            <Card className="p-6 border-border/50 bg-card/80 text-sm text-muted-foreground">
              Community roles and permission ladders are unpublished in this preview.
            </Card>
          </TabsContent>

          {/* Token-Gated */}
          <TabsContent value="token-gated" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-5 border-border/50 bg-card/80 border-yellow-500/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Token-Gated Access</h3>
                    <p className="text-xs text-muted-foreground">Token-gated access is disabled while financial features are off.</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-background/50 border border-border/30 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">Basic Access</div>
                      <div className="text-xs text-muted-foreground">Token holding is not enforced</div>
                    </div>
                    <Badge className="bg-purple-600/10 text-purple-400 border-purple-500/30 text-[10px]">Disabled</Badge>
                  </div>
                  <div className="p-3 rounded-lg bg-background/50 border border-border/30 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">Whale Lounge</div>
                      <div className="text-xs text-muted-foreground">Token holding is not enforced</div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">Locked</Badge>
                  </div>
                  <div className="p-3 rounded-lg bg-background/50 border border-border/30 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium">DAO Council</div>
                      <div className="text-xs text-muted-foreground">Token holding is not enforced</div>
                    </div>
                    <Badge variant="outline" className="text-[10px]">Locked</Badge>
                  </div>
                </div>
              </Card>

              <Card className="p-5 border-border/50 bg-card/80">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Coins className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">Premium Benefits</h3>
                    <p className="text-xs text-muted-foreground">Token-holder perks are unpublished</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Trading signals, revenue share, governance weight, and private token lounges are disabled while financial features are off.
                </p>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
