import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Heart, Sparkles, Ticket } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TipButton, TipModal } from "@/components/TipButton";
import { DATE_RAFFLE_DEFAULT_TICKET, DATING_CONSENT_DISCLOSURE, SUPER_GIFT_COST_SKY444T, TIP_GIFT_BADGES } from "@shared/universal-tips";
import { getLoginUrl } from "@/const";
import { GuestBrowseCta } from "@/components/GuestBrowseCta";
import { voiceActionBus } from "@/lib/voiceActionBus";
import { SpeedDatingRoulette } from "@/components/SpeedDatingRoulette";
import { WishlistPanel } from "@/components/WishlistPanel";
import { TipGoalBar } from "@/components/TipGoalBar";
import { TipGoalCreator } from "@/components/TipGoalCreator";
import { RoundUpToggle } from "@/components/RoundUpToggle";
import { InlineTranslateButton } from "@/components/InlineTranslateButton";
import { celebrate } from "@/lib/celebrationFx";

export default function DatingHome() {
  const { user, isAuthenticated } = useAuth();
  const discover = trpc.datingHub.discover.useQuery();
  const me = trpc.datingHub.me.useQuery(undefined, { enabled: isAuthenticated });
  const raffles = trpc.datingHub.raffles.useQuery();
  const matches = trpc.datingHub.matches.useQuery(undefined, { enabled: isAuthenticated });
  const pinned = trpc.datingHub.pinnedGifts.useQuery(undefined, { enabled: isAuthenticated });
  const save = trpc.datingHub.saveProfile.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success("Dating profile saved"); me.refetch(); discover.refetch(); } } });
  const like = trpc.datingHub.like.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success(result.matched ? "It's a match — private chat unlocked" : "Like saved"); if (result.matched) celebrate("dating-match"); } matches.refetch(); } });
  const superGift = trpc.datingHub.superGift.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else toast.success("Super-Gift spotlight pinned to their inbox"); } });
  const createRaffle = trpc.datingHub.createRaffle.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success("Charity Date Raffle opened"); raffles.refetch(); } } });
  const enterRaffle = trpc.datingHub.enterRaffle.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success("Ticket recorded"); raffles.refetch(); } } });
  const drawRaffle = trpc.datingHub.drawRaffle.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success(`Winner user ${result.winnerUserId}`); raffles.refetch(); } } });
  const sendTip = trpc.universalTips.send.useMutation({ onSuccess: (result) => { if (!result.success) toast.error(result.message); else { toast.success(`Tipped ${result.split.amount} SKY444T`); celebrate("tip"); } } });
  const credits = trpc.universalTips.ensureCredits.useMutation();

  const [form, setForm] = useState({
    handle: "",
    bio: "",
    interests: "",
    vibeTags: "",
    city: "",
    remoteOk: true,
    lookingFor: "consensual social matching",
    optedIn: false,
    ageConfirmed: false,
  });
  const [raffleForm, setRaffleForm] = useState({ title: "Charity coffee", experience: "Virtual coffee / social experience", ticketPrice: DATE_RAFFLE_DEFAULT_TICKET, clientSeed: "sky-date-seed" });
  const [pending, setPending] = useState<{ kind: "tip" | "spoil" | "raffle"; amount: number } | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipAmount, setTipAmount] = useState(500);
  const [mode, setMode] = useState<"hub" | "roulette">("hub");

  const profiles = discover.data?.profiles ?? [];
  const myProfile = me.data;
  useEffect(() => {
    if (!myProfile) return;
    setForm({
      handle: myProfile.handle,
      bio: myProfile.bio,
      interests: myProfile.interests,
      vibeTags: myProfile.vibeTags,
      city: myProfile.city,
      remoteOk: myProfile.remoteOk,
      lookingFor: myProfile.lookingFor,
      optedIn: myProfile.optedIn,
      ageConfirmed: myProfile.ageConfirmed,
    });
  }, [myProfile]);

  const focusSection = (focus?: "raffle" | "spoil" | "tip") => {
    const id = focus === "spoil" ? "spoil" : focus === "tip" ? "tip" : "raffle";
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const confirmPending = () => {
    if (!pending) return;
    const target = profiles[0];
    if (pending.kind === "tip") {
      if (!target) {
        toast.error("No opted-in dating profile is available to tip yet.");
        return;
      }
      void credits.mutateAsync().then(() => {
        sendTip.mutate({
          recipientId: target.userId,
          amount: pending.amount,
          surface: "dating-profile",
          targetId: String(target.userId),
        });
      });
    } else if (pending.kind === "spoil") {
      if (!target) {
        toast.error("No opted-in dating profile is available for a Super-Gift yet.");
        return;
      }
      superGift.mutate({ userId: target.userId, giftBadge: TIP_GIFT_BADGES[2], note: "Priority spotlight" });
    } else {
      const raffle = (raffles.data ?? []).find((item) => item.status === "open");
      if (!raffle) {
        toast.error("No open Charity Date Raffle yet. Create or wait for a 500 SKY444T raffle.");
        focusSection("raffle");
        return;
      }
      enterRaffle.mutate({ raffleId: raffle.id });
    }
    setPending(null);
  };

  useEffect(() => {
    const offFocus = voiceActionBus.on("dating:focus", ({ focus }) => focusSection(focus));
    const offPrepare = voiceActionBus.on("dating:prepare", ({ kind, amount }) => {
      setPending({ kind, amount });
      setTipAmount(amount);
      focusSection(kind === "spoil" ? "spoil" : kind === "raffle" ? "raffle" : "tip");
    });
    const offConfirm = voiceActionBus.on("dating:confirm", () => confirmPending());
    const hash = window.location.hash.replace("#", "");
    if (hash === "spoil" || hash === "raffle" || hash === "tip") focusSection(hash);
    return () => {
      offFocus();
      offPrepare();
      offConfirm();
    };
  }, [pending, profiles, raffles.data]);

  return (
    <div className="cyber-shell page-shell-safe min-h-screen overflow-x-hidden px-4 py-8 text-white" data-testid="dating-hub">
      <div className="mx-auto max-w-5xl space-y-6">
        <p className="font-mono text-xs tracking-[0.25em] text-[#00ff9d]">CONSENSUAL 18+ DATING</p>
        <h1 className="text-3xl font-black break-words">Dating hub, Super-Gift spotlights, and Charity Date Raffles</h1>
        <p className="max-w-3xl text-sm leading-6 text-zinc-400">{DATING_CONSENT_DISCLOSURE}</p>
        <GuestBrowseCta surface="dating" />
        <RoundUpToggle amount={5} />

        <div className="flex flex-wrap gap-2" data-testid="dating-mode-tabs">
          <Button size="sm" variant={mode === "hub" ? "default" : "outline"} onClick={() => setMode("hub")}>Dating hub</Button>
          <Button size="sm" variant={mode === "roulette" ? "default" : "outline"} data-testid="speed-dating-tab" onClick={() => setMode("roulette")}>Speed-Dating Roulette</Button>
        </div>
        {mode === "roulette" && <SpeedDatingRoulette />}
        {isAuthenticated && user?.id ? <TipGoalCreator /> : null}

        <div id="spoil" className="flex flex-wrap gap-2" data-testid="dating-spoil-controls">
          <Button size="sm" data-hawking-target="try-spoil" onClick={() => { setPending({ kind: "spoil", amount: SUPER_GIFT_COST_SKY444T }); focusSection("spoil"); }}>Try Spoil / Super-Gift</Button>
          <Button size="sm" variant="outline" data-hawking-target="date-raffle" onClick={() => { setRaffleForm((form) => ({ ...form, ticketPrice: 500 })); focusSection("raffle"); }}>500 SKY444T Charity Date Raffle</Button>
          <Button size="sm" variant="outline" data-hawking-target="tip-500" onClick={() => { setPending({ kind: "tip", amount: 500 }); setTipAmount(500); focusSection("tip"); }}>Tip 500</Button>
        </div>
        {pending && (
          <div className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-sm text-amber-100" data-testid="dating-pending-confirm">
            Pending consensual {pending.kind} of {pending.amount} SKY444T. Say confirm or send it — coins move only after confirmation.
            <Button size="sm" className="ml-3" data-hawking-target="dating-confirm" onClick={confirmPending}>Confirm</Button>
          </div>
        )}
        {profiles[0] && (
          <TipModal
            open={tipOpen}
            onOpenChange={setTipOpen}
            recipientId={profiles[0].userId}
            recipientName={profiles[0].handle}
            surface="dating-profile"
            targetId={String(profiles[0].userId)}
            initialAmount={tipAmount}
          />
        )}

        {(pinned.data ?? []).length > 0 && (
          <section className="rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/5 p-4" data-testid="super-gift-inbox">
            <h2 className="font-mono text-sm text-[#f59e0b]">Priority Super-Gift spotlight</h2>
            {(pinned.data ?? []).map((gift) => (
              <p key={gift.id} className="mt-2 text-sm text-zinc-200">{gift.giftBadge} from user {gift.fromUserId}{gift.note ? ` · ${gift.note}` : ""}</p>
            ))}
          </section>
        )}

        <section className="rounded-xl border border-white/10 p-4">
          <h2 className="font-semibold">Your opt-in profile</h2>
          {!isAuthenticated ? (
            <p className="mt-2 text-sm text-zinc-400">Sign in with PGP to publish a dating profile. <a className="text-[#00ff9d] underline" href={getLoginUrl()}>Open login</a></p>
          ) : (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <Input placeholder="Handle" value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} className="border-white/10 bg-white/5" />
              <Input placeholder="City or Remote" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="border-white/10 bg-white/5" />
              <Textarea placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="border-white/10 bg-white/5 md:col-span-2" />
              <Input placeholder="Interests" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} className="border-white/10 bg-white/5" />
              <Input placeholder="Vibe tags" value={form.vibeTags} onChange={(e) => setForm({ ...form, vibeTags: e.target.value })} className="border-white/10 bg-white/5" />
              <Input placeholder="Looking for" value={form.lookingFor} onChange={(e) => setForm({ ...form, lookingFor: e.target.value })} className="border-white/10 bg-white/5" />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.remoteOk} onChange={(e) => setForm({ ...form, remoteOk: e.target.checked })} /> Remote ok</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.ageConfirmed} onChange={(e) => setForm({ ...form, ageConfirmed: e.target.checked })} /> I confirm I am 18+</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.optedIn} onChange={(e) => setForm({ ...form, optedIn: e.target.checked })} /> Opt in to dating discovery</label>
              <Button onClick={() => save.mutate(form)} disabled={save.isPending}>Save profile</Button>
            </div>
          )}
        </section>

        <section id="tip" className="grid gap-4 md:grid-cols-2">
          {profiles.length === 0 && <p className="text-sm text-zinc-400">No opted-in dating profiles yet. Publish yours to appear here.</p>}
          {profiles.map((profile) => (
            <article key={profile.userId} className="rounded-xl border border-white/10 p-4" data-testid="dating-profile-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold">{profile.handle}</h3>
                  <p className="text-xs text-zinc-500">{profile.city}{profile.remoteOk ? " · remote ok" : ""} · {profile.lookingFor}</p>
                </div>
                <TipButton recipientId={profile.userId} recipientName={profile.handle} surface="dating-profile" targetId={String(profile.userId)} />
              </div>
              <p className="mt-2 text-sm text-zinc-300">{profile.bio}</p>
              {profile.bio && <InlineTranslateButton text={profile.bio} surface="dating-bio" contentId={profile.userId} />}
              <p className="mt-2 font-mono text-[11px] text-[#00ff9d]">{profile.interests}</p>
              <p className="font-mono text-[11px] text-[#f59e0b]">{profile.vibeTags}</p>
              <div className="mt-3 space-y-2">
                <TipGoalBar creatorId={profile.userId} compact />
                <WishlistPanel userId={profile.userId} compact />
              </div>
              {isAuthenticated && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => like.mutate({ userId: profile.userId })}><Heart className="mr-1 h-3.5 w-3.5" /> Like</Button>
                  <Button size="sm" variant="outline" onClick={() => superGift.mutate({ userId: profile.userId, giftBadge: TIP_GIFT_BADGES[2], note: "Priority spotlight" })}>
                    <Sparkles className="mr-1 h-3.5 w-3.5" /> Super-Gift · {SUPER_GIFT_COST_SKY444T}
                  </Button>
                </div>
              )}
            </article>
          ))}
        </section>

        <section className="rounded-xl border border-white/10 p-4">
          <h2 className="font-semibold">Matches</h2>
          {(matches.data ?? []).length === 0 ? <p className="mt-2 text-sm text-zinc-400">Mutual likes unlock private chat in Messages.</p> : (
            <div className="mt-2 space-y-2">
              {(matches.data ?? []).map((match) => (
                <Link key={match.id} href="/messages" className="block text-sm text-[#00ff9d] underline">Match with user {match.peerId} · open Messages</Link>
              ))}
            </div>
          )}
        </section>

        <section id="raffle" className="rounded-xl border border-white/10 p-4" data-testid="charity-date-raffles">
          <h2 className="flex items-center gap-2 font-semibold"><Ticket className="h-4 w-4 text-[#f59e0b]" /> Charity Date Raffles</h2>
          <p className="mt-1 text-xs text-zinc-400">Donate {DATE_RAFFLE_DEFAULT_TICKET} SKY444T by default for a chance to win a consensual virtual coffee / social experience. Split: 50% Charity Impact / 40% host / 10% platform. Provably fair SHA-256 server seed + client seed.</p>
          {isAuthenticated && myProfile?.optedIn && (
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              <Input value={raffleForm.title} onChange={(e) => setRaffleForm({ ...raffleForm, title: e.target.value })} className="border-white/10 bg-white/5" />
              <Input value={raffleForm.experience} onChange={(e) => setRaffleForm({ ...raffleForm, experience: e.target.value })} className="border-white/10 bg-white/5" />
              <Input type="number" value={raffleForm.ticketPrice} onChange={(e) => setRaffleForm({ ...raffleForm, ticketPrice: Number(e.target.value) })} className="border-white/10 bg-white/5" />
              <Button onClick={() => createRaffle.mutate({ title: raffleForm.title, experience: raffleForm.experience, ticketPrice: raffleForm.ticketPrice })}>Create raffle</Button>
            </div>
          )}
          <div className="mt-4 space-y-3">
            {(raffles.data ?? []).map((raffle) => (
              <div key={raffle.id} className="rounded-lg border border-white/10 p-3 text-sm">
                <p className="font-medium">{raffle.title} · {raffle.ticketPrice} SKY444T · {raffle.entryCount} entries · {raffle.status}</p>
                <p className="text-xs text-zinc-400">{raffle.experience}</p>
                <p className="font-mono text-[11px] text-zinc-500">seed hash {raffle.serverSeedHash}</p>
                {raffle.status === "drawn" && <p className="text-xs text-[#00ff9d]">Winner user {raffle.winnerUserId} · digest {raffle.drawDigest} · revealed seed {raffle.serverSeed}</p>}
                {isAuthenticated && raffle.status === "open" && raffle.hostUserId !== user?.id && (
                  <Button size="sm" className="mt-2" onClick={() => enterRaffle.mutate({ raffleId: raffle.id })}>Enter · {raffle.ticketPrice} SKY444T</Button>
                )}
                {isAuthenticated && raffle.status === "open" && raffle.hostUserId === user?.id && (
                  <div className="mt-2 flex gap-2">
                    <Input value={raffleForm.clientSeed} onChange={(e) => setRaffleForm({ ...raffleForm, clientSeed: e.target.value })} className="border-white/10 bg-white/5" />
                    <Button size="sm" onClick={() => drawRaffle.mutate({ raffleId: raffle.id, clientSeed: raffleForm.clientSeed })}>Draw</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
