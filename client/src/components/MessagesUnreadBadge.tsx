import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export function MessagesUnreadBadge({ className = "" }: { className?: string }) {
  const { isAuthenticated } = useAuth();
  const unread = trpc.sprint95.unread.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 8000,
  });
  const count = unread.data?.count ?? 0;
  if (!isAuthenticated || count <= 0) return null;
  return (
    <span
      data-testid="messages-unread-badge"
      className={`min-w-4 rounded-full bg-[#f59e0b] px-1 text-center font-mono text-[10px] leading-4 text-black ${className}`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}
