import { useMemo, useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

type Filter = "all" | "activity" | "tips" | "follows" | "system";

export default function Notifications() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const stored = trpc.user.notifications.useQuery(undefined, { enabled: Boolean(user), refetchInterval: 30000 });
  const activity = trpc.growthLoop.notifications.useQuery({ limit: 50 }, { enabled: Boolean(user), refetchInterval: 8000 });
  const markRead = trpc.user.markNotificationRead.useMutation({ onSuccess: () => stored.refetch() });
  const markActivity = trpc.growthLoop.markRead.useMutation({ onSuccess: () => activity.refetch() });
  const markAllActivity = trpc.growthLoop.markAllRead.useMutation({ onSuccess: () => activity.refetch() });

  const items = useMemo(() => {
    const left = (stored.data ?? []).map((item: any) => ({
      id: `n-${item.id}`,
      source: "stored" as const,
      rawId: item.id,
      title: item.message || item.content || "Notification",
      body: item.type || "system",
      unread: !item.readAt && !item.isRead,
      createdAt: item.createdAt,
      kind: item.type || "system",
    }));
    const right = (activity.data?.items ?? []).map((item) => ({
      id: `a-${item.id}`,
      source: "activity" as const,
      rawId: item.id,
      title: item.title,
      body: item.body,
      unread: !item.readAt,
      createdAt: item.createdAt,
      kind: "activity",
    }));
    return [...left, ...right].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [activity.data?.items, stored.data]);

  const filtered = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "activity") return item.source === "activity";
    if (filter === "tips") return item.kind === "tip" || item.kind === "donation";
    if (filter === "follows") return item.kind === "follow";
    return item.kind === "system" || item.kind === "announcement" || item.source === "activity";
  });
  const unreadCount = items.filter((item) => item.unread).length;

  if (!user) {
    return (
      <div className="page-shell-safe min-h-screen overflow-x-hidden bg-background p-6">
        <div className="mx-auto max-w-lg rounded-xl border border-border p-6 text-center">
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to open the unified notification center.</p>
          <Link href="/login" className="mt-3 inline-block text-sm underline">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-cyan-400">NOTIFICATIONS · LIVE</p>
            <h1 className="text-2xl font-bold">Unified inbox</h1>
            <p className="mt-1 text-sm text-muted-foreground">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
            <p className="mt-1 text-xs text-muted-foreground"><Link href="/activity" className="underline">Open Pro Member and HOPE credit packs</Link></p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                (stored.data ?? []).filter((item: any) => !item.readAt && !item.isRead).forEach((item: any) => markRead.mutate({ id: item.id }));
                markAllActivity.mutate();
                toast.success("Marked visible notifications as read");
              }}
            >
              Mark all read
            </Button>
          )}
        </div>
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList className="flex h-auto w-full flex-wrap bg-card">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="tips">Tips</TabsTrigger>
            <TabsTrigger value="follows">Follows</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>
          <TabsContent value={filter} className="mt-4 space-y-2">
            {stored.isLoading || activity.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading inbox…</p>
            ) : filtered.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No notifications in this category</CardContent></Card>
            ) : (
              filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`block w-full rounded-xl border p-4 text-left ${item.unread ? "border-cyan-400/30 bg-cyan-400/5" : "border-border"}`}
                  onClick={() => {
                    if (!item.unread) return;
                    if (item.source === "stored") markRead.mutate({ id: item.rawId });
                    else markActivity.mutate({ id: item.rawId });
                  }}
                >
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.body}</p>
                </button>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
