import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { clearGuestSandboxCache, readGuestSandboxCache } from "@/lib/guestSandbox";
import { emitRewardBurst } from "@/lib/rewardFx";
import { toast } from "sonner";

export function GuestBonusClaimer() {
  const { isAuthenticated } = useAuth();
  const claimed = useRef(false);
  const claim = trpc.guest.claimWelcomeBonus.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!isAuthenticated || claimed.current) return;
    const params = new URLSearchParams(window.location.search);
    const cached = readGuestSandboxCache();
    const wantsClaim = params.get("claimGuestBonus") === "1" || Boolean(cached?.token);
    if (!wantsClaim) return;
    claimed.current = true;
    claim.mutate(
      { token: cached?.token },
      {
        onSuccess: (result) => {
          if (!result.success) {
            claimed.current = false;
            return;
          }
          clearGuestSandboxCache();
          if (!result.alreadyClaimed && result.amount > 0) {
            emitRewardBurst({ sky444t: result.amount, xp: 20, label: "Guest welcome bonus claimed" });
            toast.success(`Claimed ${result.amount} SKY444T sandbox welcome credit.`);
          }
          utils.engagement.hud.invalidate();
          utils.quests.getStarterProgress.invalidate();
        },
        onError: () => {
          claimed.current = false;
        },
      },
    );
  }, [isAuthenticated, claim, utils]);

  return null;
}
