import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { registerServiceWorker, urlBase64ToUint8Array } from "@/lib/pwa";
import type { PushNotificationPrefs } from "@shared/web-push";

const LABELS: Array<{ key: keyof PushNotificationPrefs; title: string; summary: string }> = [
  { key: "tips", title: "Tips", summary: "When someone sends you a SKY444T tip" },
  { key: "dms", title: "Direct messages", summary: "When a private message arrives" },
  { key: "calls", title: "Incoming calls", summary: "When someone starts a voice or video call" },
  { key: "dating", title: "Dating matches", summary: "When a consensual dating match unlocks chat" },
  { key: "boards", title: "Board replies", summary: "When you want board activity pings" },
];

export function PushNotificationSettings() {
  const { user } = useAuth();
  const status = trpc.notifications.getPushStatus.useQuery(undefined, { enabled: !!user });
  const register = trpc.notifications.registerPushSubscription.useMutation();
  const unregister = trpc.notifications.unregisterPushSubscription.useMutation();
  const testPush = trpc.notifications.sendTestPush.useMutation();
  const setPrefs = trpc.notifications.setPushPrefs.useMutation();
  const [prefs, setLocalPrefs] = useState<PushNotificationPrefs | null>(null);

  useEffect(() => {
    if (status.data?.prefs) setLocalPrefs(status.data.prefs);
  }, [status.data?.prefs]);

  if (!user) {
    return <p className="text-sm text-muted-foreground">Sign in with PGP to manage push notifications.</p>;
  }

  const enable = async () => {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Notification permission was not granted.");
        return;
      }
      const registration = await registerServiceWorker();
      const vapid = status.data?.vapidPublicKey;
      if (!registration || !vapid) {
        toast.message("Push keys are not configured. In-app notifications stay on as the fallback.");
        await testPush.mutateAsync();
        status.refetch();
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid),
      });
      const json = subscription.toJSON();
      await register.mutateAsync({
        endpoint: subscription.endpoint,
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
        userAgent: navigator.userAgent,
      });
      toast.success("Push notifications enabled.");
      status.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not enable push.");
    }
  };

  const disable = async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await unregister.mutateAsync({ endpoint: subscription.endpoint });
      await subscription.unsubscribe();
    }
    toast.success("Push subscription removed.");
    status.refetch();
  };

  return (
    <div className="space-y-4" data-testid="push-notification-settings">
      <p className="text-sm text-muted-foreground">
        {status.data?.vapidConfigured
          ? "Web Push is configured. Alerts deep-link to messages, dating, boards, or gaming."
          : "VAPID keys are absent, so alerts fail closed to in-app notifications."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={enable}>Enable push</Button>
        <Button type="button" variant="outline" onClick={disable}>Disable push</Button>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await testPush.mutateAsync();
            toast.success(result.fallback ? "Test sent as an in-app notification." : "Test push delivered.");
          }}
        >
          Send test
        </Button>
      </div>
      <div className="space-y-3">
        {LABELS.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3">
            <div>
              <Label>{item.title}</Label>
              <p className="text-xs text-muted-foreground">{item.summary}</p>
            </div>
            <Switch
              checked={prefs?.[item.key] ?? true}
              onCheckedChange={(checked) => {
                const next = { ...(prefs ?? status.data?.prefs ?? { tips: true, dms: true, calls: true, dating: true, boards: true }), [item.key]: checked };
                setLocalPrefs(next);
                setPrefs.mutate({ [item.key]: checked });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
