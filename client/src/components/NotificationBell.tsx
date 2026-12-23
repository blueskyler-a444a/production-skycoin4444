import { useState } from "react";
import { Link } from "wouter";
import { Bell } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const inbox = trpc.growthLoop.notifications.useQuery({ limit: 8 }, { enabled: isAuthenticated, refetchInterval: 8000 });
  const markRead = trpc.growthLoop.markRead.useMutation({ onSuccess: () => inbox.refetch() });
  const markAll = trpc.growthLoop.markAllRead.useMutation({ onSuccess: () => inbox.refetch() });
  const unread = inbox.data?.unread ?? 0;

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Open notifications"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-lg border border-[#00ff9d]/25 bg-black/40 p-2 text-[#00ff9d] hover:bg-[#00ff9d]/10"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-[#f59e0b] px-1 text-center font-mono text-[10px] text-black">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-[130] mt-2 w-80 rounded-xl border border-[#00ff9d]/20 bg-[#07090d] p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">INBOX</p>
            <button type="button" className="text-[11px] text-zinc-400 hover:text-white" onClick={() => markAll.mutate()}>
              Mark all read
            </button>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {(inbox.data?.items ?? []).length === 0 && <p className="text-xs text-zinc-500">No notifications yet.</p>}
            {(inbox.data?.items ?? []).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`block w-full rounded-lg border px-2 py-2 text-left ${item.readAt ? "border-white/5 text-zinc-400" : "border-[#f59e0b]/30 text-zinc-100"}`}
                onClick={() => {
                  markRead.mutate({ id: item.id });
                  if (item.href) window.location.assign(item.href);
                }}
              >
                <p className="text-xs font-semibold">{item.title}</p>
                <p className="text-[11px] text-zinc-400">{item.body}</p>
              </button>
            ))}
          </div>
          <Link href="/activity" className="mt-2 block text-center font-mono text-[11px] text-[#00ff9d]" onClick={() => setOpen(false)}>
            Open /activity
          </Link>
        </div>
      )}
    </div>
  );
}
