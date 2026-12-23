import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { PageHeader } from "@/components/PageHeader";
import { PageSkeleton } from "@/components/PageSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Webhook } from "lucide-react";

const WEBHOOK_EVENTS = [
  "post.created",
  "post.liked",
  "user.followed",
  "stream.started",
  "stream.ended",
];

export default function WebhookManager() {
  const { user, loading } = useAuth();
  const utils = trpc.useUtils();
  const webhooksQuery = trpc.distribution.listWebhooks.useQuery(undefined, { enabled: !!user });
  const registerMutation = trpc.distribution.registerWebhook.useMutation({
    onSuccess: () => {
      toast.success("Webhook stored. Live delivery stays unpublished.");
      setShowAdd(false);
      setNewUrl("");
      setSelectedEvents([]);
      void utils.distribution.listWebhooks.invalidate();
    },
    onError: (error) => toast.error(error.message || "Failed to register webhook"),
  });
  const deleteMutation = trpc.distribution.deleteWebhook.useMutation({
    onSuccess: () => {
      toast.success("Webhook removed");
      void utils.distribution.listWebhooks.invalidate();
    },
    onError: (error) => toast.error(error.message || "Failed to delete webhook"),
  });
  const [showAdd, setShowAdd] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);

  if (loading) return <PageSkeleton rows={3} />;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl">
          <SimulatedPreviewBanner feature="Webhook manager entries" />
          <EmptyState
            title="Sign in to view stored webhooks"
            description="This page does not invent webhook URLs, secrets, success rates, or delivery logs."
            actionLabel="Sign in"
            onAction={() => {
              window.location.href = getLoginUrl();
            }}
          />
          <p className="mt-4 text-center text-sm text-slate-400">
            After sign-in, stored endpoints stay on this page. Live delivery logs remain unpublished.
          </p>
        </div>
      </div>
    );
  }

  const webhooks = webhooksQuery.data ?? [];

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <SimulatedPreviewBanner feature="Webhook manager entries" />
        <PageHeader
          title="Webhook Manager"
          subtitle="Stored endpoints for this account. Live delivery logs and test events stay unpublished."
          backHref="/settings"
          icon={Webhook}
          actions={
            <Button onClick={() => setShowAdd(!showAdd)} className="h-11 bg-cyan-500 text-slate-950 hover:bg-cyan-400">
              Add webhook
            </Button>
          }
        />

        {showAdd ? (
          <div className="mb-6 rounded-2xl border border-white/10 bg-[#111827] p-4 sm:p-5">
            <Label className="text-sm text-slate-300">Endpoint URL</Label>
            <Input
              value={newUrl}
              onChange={(event) => setNewUrl(event.target.value)}
              placeholder="https://example.com/webhooks"
              className="mt-2 border-white/10 bg-[#0a0e1a] text-white"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map((event) => (
                <button
                  key={event}
                  type="button"
                  onClick={() =>
                    setSelectedEvents((current) =>
                      current.includes(event) ? current.filter((item) => item !== event) : [...current, event]
                    )
                  }
                  className={`rounded-full px-3 py-1 text-xs ${
                    selectedEvents.includes(event) ? "bg-cyan-500 text-slate-950" : "bg-white/5 text-slate-300"
                  }`}
                >
                  {event}
                </button>
              ))}
            </div>
            <Button
              className="mt-4 h-11 bg-cyan-500 text-slate-950 hover:bg-cyan-400"
              disabled={registerMutation.isPending}
              onClick={() => {
                if (!newUrl || selectedEvents.length === 0) {
                  toast.error("Enter a URL and select at least one event");
                  return;
                }
                registerMutation.mutate({ url: newUrl, events: selectedEvents });
              }}
            >
              Store webhook
            </Button>
          </div>
        ) : null}

        {webhooksQuery.isLoading ? (
          <PageSkeleton rows={3} />
        ) : webhooksQuery.isError ? (
          <EmptyState
            title="Stored webhooks could not be loaded"
            description="Retry the webhook list query."
            actionLabel="Retry"
            onAction={() => {
              void webhooksQuery.refetch();
            }}
          />
        ) : webhooks.length === 0 ? (
          <EmptyState
            title="No webhooks are stored yet"
            description="Registered endpoints appear here. Live delivery and success-rate telemetry stay unpublished."
            actionLabel="Add webhook"
            onAction={() => setShowAdd(true)}
          />
        ) : (
          <div className="space-y-3">
            {webhooks.map((hook) => (
              <div key={hook.id} className="rounded-2xl border border-white/10 bg-[#111827] p-4">
                <p className="truncate font-mono text-sm">{hook.url}</p>
                <p className="mt-2 text-xs text-slate-400">{hook.events.join(", ")}</p>
                <p className="mt-1 text-xs text-slate-500">Secret {hook.secret}</p>
                <Button
                  variant="outline"
                  className="mt-3 h-11 border-white/15 text-white hover:bg-white/5"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate({ webhookId: hook.id })}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
