import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Snowflake, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { STREAK_VAULT_DAYS } from "@shared/sprint86";

const VAULT_SHOWN_KEY = "skycoin4444.streakVault.shownDay";

function utcDayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function vaultBlockedPath(location: string) {
  return (
    location.startsWith("/game/") ||
    location === "/arcade" ||
    location === "/gaming" ||
    location === "/gaming-for-charity" ||
    location.startsWith("/hope") ||
    location === "/ai" ||
    location.startsWith("/checkout") ||
    location === "/login" ||
    location === "/signup" ||
    location === "/register" ||
    location === "/pgp-login"
  );
}

function readVaultShownToday() {
  try {
    return localStorage.getItem(VAULT_SHOWN_KEY) === utcDayStamp();
  } catch {
    return false;
  }
}

function writeVaultShownToday() {
  try {
    localStorage.setItem(VAULT_SHOWN_KEY, utcDayStamp());
  } catch {
    // Ignore storage failures; the in-memory open flag still prevents repeat opens this session.
  }
}

export function StreakVaultClaimModal() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const vault = trpc.sprint86.vault.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 20000 });
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [dismissedToday, setDismissedToday] = useState(readVaultShownToday);
  const claim = trpc.sprint86.claimVault.useMutation({
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(`Vault opened · +${result.claim.sky444t} SKY444T · +${result.claim.charityXp} charity XP`);
      utils.sprint86.vault.invalidate();
      utils.sprint86.digest.invalidate();
      utils.rewards.getStreakChests.invalidate();
      setOpen(false);
    },
  });
  const freeze = trpc.sprint86.buyFreeze.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Streak Freeze armed for the next missed day.");
        utils.sprint86.vault.invalidate();
      }
    },
  });

  useEffect(() => {
    if (!vault.data?.signedIn || !vault.data.shouldShowClaimModal) return;
    if (dismissedToday || vaultBlockedPath(location) || readVaultShownToday()) return;
    writeVaultShownToday();
    setDismissedToday(true);
    setOpen(true);
  }, [vault.data?.signedIn, vault.data?.shouldShowClaimModal, dismissedToday, location]);

  if (!isAuthenticated) return null;
  const data = vault.data?.signedIn ? vault.data : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          writeVaultShownToday();
          setDismissedToday(true);
        }
      }}
    >
      <DialogContent className="max-w-lg overflow-hidden border-amber-300/30 bg-[#0b0914] text-white" data-testid="streak-vault-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-black">
            <Sparkles className="h-5 w-5 text-amber-300" />
            Daily streak vault
          </DialogTitle>
        </DialogHeader>
        <AnimatePresence>
          {data ? (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="space-y-4"
            >
              <p className="text-sm text-white/70">
                Welcome back. Day {data.currentDay} of your {data.streak}-day streak is ready.
                {data.comebackMultiplier > 1 ? ` Comeback multiplier ${data.comebackMultiplier}x is live.` : ""}
              </p>
              <div className="grid grid-cols-7 gap-1">
                {(data.days ?? STREAK_VAULT_DAYS).map((day) => (
                  <motion.div
                    key={day.day}
                    animate={day.day === data.currentDay ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    transition={{ repeat: day.day === data.currentDay ? Infinity : 0, duration: 1.6 }}
                    className={`rounded-lg border p-1.5 text-center ${day.day === data.currentDay ? "border-amber-300/60 bg-amber-300/15" : "border-white/10"}`}
                  >
                    <p className="font-mono text-[9px] text-white/50">D{day.day}</p>
                    <p className="text-[10px] font-semibold">{day.previewSky444t}</p>
                  </motion.div>
                ))}
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-300">{data.todayReward.label}</p>
                <p className="mt-1 text-2xl font-black">+{data.todayReward.previewSky444t} SKY444T</p>
                <p className="text-sm text-emerald-300">+{data.todayReward.previewCharityXp} charity XP</p>
                <p className="mt-2 text-xs text-white/45">{data.disclaimer}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  className="bg-amber-300 text-black hover:bg-amber-200"
                  disabled={claim.isPending || data.claimedToday}
                  onClick={() => claim.mutate()}
                  data-testid="claim-streak-vault"
                >
                  <Flame className="mr-1 h-4 w-4" />
                  {data.claimedToday ? "Claimed today" : "Claim vault"}
                </Button>
                <Button
                  variant="outline"
                  className="border-cyan-400/30 text-cyan-100"
                  disabled={freeze.isPending}
                  onClick={() => freeze.mutate()}
                >
                  <Snowflake className="mr-1 h-4 w-4" />
                  Freeze · {data.freezeCount} held
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}

export function StreakVaultCard() {
  const { isAuthenticated } = useAuth();
  const vault = trpc.sprint86.vault.useQuery(undefined, { refetchInterval: 15000 });
  const data = vault.data;
  return (
    <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4" data-testid="streak-vault-card">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-300">Comeback vault</p>
      <h2 className="mt-1 text-lg font-black text-white">
        {data?.signedIn ? `${data.streak} day streak` : "Guest vault preview"}
      </h2>
      <p className="mt-1 text-xs text-zinc-400">
        Days 1–7 escalate SKY444T testnet credits and charity XP. Returning after a gap applies a comeback multiplier. Freeze costs {data?.freezeCost ?? 25} SKY444T.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {(data?.days ?? STREAK_VAULT_DAYS.map((row) => ({ ...row, unlocked: false, claimed: false, previewSky444t: row.sky444t, previewCharityXp: row.charityXp }))).map((day) => (
          <div key={day.day} className={`rounded-xl border p-2 ${day.unlocked ? "border-amber-300/40 bg-amber-300/10" : "border-white/10"}`}>
            <p className="font-mono text-[10px] text-zinc-400">Day {day.day}</p>
            <p className="text-xs font-semibold text-white">{day.label}</p>
            <p className="text-[11px] text-zinc-400">{day.previewSky444t} SKY444T · {day.previewCharityXp} XP</p>
          </div>
        ))}
      </div>
      {!isAuthenticated ? (
        <p className="mt-3 text-xs text-cyan-200">Sign in to claim. Guests cannot touch real balances.</p>
      ) : data?.signedIn && data.comebackMultiplier > 1 ? (
        <p className="mt-3 text-xs text-amber-200">Comeback multiplier {data.comebackMultiplier}x is ready on today&apos;s claim.</p>
      ) : null}
    </section>
  );
}
