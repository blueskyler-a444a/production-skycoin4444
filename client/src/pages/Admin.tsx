import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getLoginUrl } from "@/const";
import { Lock } from "lucide-react";
import { UnifiedProfitCard } from "@/components/UnifiedProfitCard";
import { AdminEasterEggs, AdminWishlistQueue } from "@/components/AdminSprint80Panels";
import { AdminSprint101Panels } from "@/components/AdminSprint101Panels";
import { AdminVotePanel } from "@/components/AdminVotePanel";
import { AdminCharityFullCircle } from "@/components/AdminCharityFullCircle";
import { AdminOrdersQueue } from "@/components/AdminOrdersQueue";
import { AdminHopeHubPanel } from "@/components/AdminHopeHubPanel";
import { Link } from "wouter";

function AdminHomepageAnnouncements() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const list = trpc.ecosystem.announcements.useQuery(undefined, { enabled: isAdmin });
  const save = trpc.ecosystem.saveAnnouncement.useMutation({ onSuccess: () => list.refetch() });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <div className="space-y-2" data-testid="admin-homepage-announcements">
      <p className="text-xs text-zinc-400">Homepage announcements. Only published items appear on Home.</p>
      <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Announcement title" className="bg-black/50" />
      <Input value={body} onChange={(event) => setBody(event.target.value)} placeholder="Announcement body" className="bg-black/50" />
      <Button size="sm" onClick={() => save.mutate({ title, body, published: true })}>Publish homepage announcement</Button>
      {(list.data ?? []).map((item) => (
        <p key={item.id} className="text-xs text-zinc-300">{item.title}: {item.body}</p>
      ))}
    </div>
  );
}

function AdminBossGoal() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const goal = trpc.charity.getBossGoal.useQuery(undefined, { enabled: isAdmin });
  const utils = trpc.useUtils();
  const save = trpc.charity.adminSetBossGoal.useMutation({
    onSuccess: () => {
      utils.charity.getBossGoal.invalidate();
    },
  });
  const [target, setTarget] = useState("50000");
  const [contributed, setContributed] = useState("0");
  const [causeLabel, setCauseLabel] = useState("Clean Water");
  return (
    <section className="cyber-card space-y-3 p-5" data-testid="admin-boss-goal">
      <h2 className="font-mono text-sm text-[#00ff9d]">Weekly charity boss goal override</h2>
      <p className="text-xs text-zinc-400">Sandbox SKY444T only. Override target, recorded community progress, or force-unlock 2x XP and the 24h Super Shop flash sale.</p>
      <p className="font-mono text-xs text-zinc-300">
        Live: {goal.data?.causeLabel ?? "—"} · {goal.data?.contributedSky444t ?? 0}/{goal.data?.targetSky444t ?? 0} · {goal.data?.unlocked ? "unlocked" : "in progress"}
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Input value={causeLabel} onChange={(event) => setCauseLabel(event.target.value)} className="bg-black/50" aria-label="Boss cause label" />
        <Input value={target} onChange={(event) => setTarget(event.target.value)} className="bg-black/50 font-mono" aria-label="Boss target SKY444T" />
        <Input value={contributed} onChange={(event) => setContributed(event.target.value)} className="bg-black/50 font-mono" aria-label="Boss contributed SKY444T" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => save.mutate({
          causeLabel,
          targetSky444t: Number.parseInt(target, 10) || 50000,
          contributedSky444t: Number.parseInt(contributed, 10) || 0,
        })}>Save override</Button>
        <Button size="sm" variant="outline" onClick={() => save.mutate({ unlocked: true, adminNote: "Admin unlocked weekly boss perks." })}>Force unlock perks</Button>
      </div>
    </section>
  );
}

function AdminTipMargin() {
  const { user } = useAuth();
  const margin = trpc.universalTips.adminMargin.useQuery(undefined, { enabled: user?.role === "admin" });
  return (
    <section className="cyber-card space-y-2 p-5" data-testid="admin-tip-margin">
      <h2 className="font-mono text-sm text-[#00ff9d]">Universal tip and raffle margin</h2>
      <p className="text-xs text-zinc-400">Sandbox SKY444T only. Tips 85/10/5. Date raffles 50/40/10.</p>
      <p className="font-mono text-xs text-[#00ff9d]">Tips platform {margin.data?.tips.platform ?? 0} · charity {margin.data?.tips.charity ?? 0} · recipient {margin.data?.tips.recipient ?? 0}</p>
      <p className="font-mono text-xs text-[#f59e0b]">Raffle platform {margin.data?.raffles.platform ?? 0} · charity {margin.data?.raffles.charity ?? 0} · host {margin.data?.raffles.host ?? 0}</p>
    </section>
  );
}

const FULFILLMENT_STATUSES = ["pending", "ordered", "shipped", "delivered", "refunded"] as const;
const FULFILLMENT_LABELS: Record<(typeof FULFILLMENT_STATUSES)[number], string> = {
  pending: "paid / pending",
  ordered: "ordered from supplier",
  shipped: "shipped with tracking",
  delivered: "delivered",
  refunded: "refunded",
};

export default function Admin() {
  const { user, isAuthenticated, loading } = useAuth();
  const isAdmin = user?.role === "admin";
  const settings = trpc.operator.settings.useQuery(undefined, { enabled: isAdmin });
  const siteControls = trpc.operator.siteControls.useQuery(undefined, { enabled: isAdmin });
  const directory = trpc.operator.directory.useQuery({ query: "" }, { enabled: isAdmin });
  const shop = trpc.operator.shopQueue.useQuery(undefined, { enabled: isAdmin });
  const disputes = trpc.operator.disputes.useQuery(undefined, { enabled: isAdmin });
  const treasury = trpc.operator.treasury.useQuery(undefined, { enabled: isAdmin });
  const kpis = trpc.operator.economyKpis.useQuery(undefined, { enabled: isAdmin });
  const audit = trpc.operator.audit.useQuery(undefined, { enabled: isAdmin });
  const reports = trpc.operator.contentReports.useQuery({ status: "pending", limit: 50 }, { enabled: isAdmin });
  const utils = trpc.useUtils();
  const updateSettings = trpc.operator.updateSettings.useMutation({
    onSuccess: () => {
      utils.operator.settings.invalidate();
      utils.operator.siteControls.invalidate();
    },
  });
  const setRole = trpc.operator.setRole.useMutation({ onSuccess: () => utils.operator.directory.invalidate() });
  const suspend = trpc.operator.suspend.useMutation({ onSuccess: () => utils.operator.directory.invalidate() });
  const warnUser = trpc.operator.warnUser.useMutation();
  const adjustBalance = trpc.operator.adjustBalance.useMutation({ onSuccess: () => utils.operator.directory.invalidate() });
  const freezeAccount = trpc.tokenFeatures.freeze.useMutation();
  const reverseLedger = trpc.tokenFeatures.reverse.useMutation();
  const tokenAudit = trpc.tokenFeatures.audit.useQuery({ limit: 20 }, { enabled: isAdmin });
  const revoke = trpc.operator.revokeSessions.useMutation();
  const moderateThread = trpc.operator.moderateThread.useMutation();
  const moderateListing = trpc.operator.moderateListing.useMutation({ onSuccess: () => utils.operator.shopQueue.invalidate() });
  const resolveDispute = trpc.operator.resolveDispute.useMutation({ onSuccess: () => utils.operator.disputes.invalidate() });
  const reviewReport = trpc.operator.reviewReport.useMutation({ onSuccess: () => reports.refetch() });
  const [query, setQuery] = useState("");
  const [threadId, setThreadId] = useState("");
  const [balanceUserId, setBalanceUserId] = useState("");
  const [balanceDelta, setBalanceDelta] = useState("10");
  const [balanceReason, setBalanceReason] = useState("Founder sandbox adjustment");
  const [announcement, setAnnouncement] = useState("");
  const search = trpc.operator.directory.useQuery({ query }, { enabled: isAdmin });
  const dropshipQueue = trpc.dropship.adminQueue.useQuery(undefined, { enabled: isAdmin });
  const memeAdmin = trpc.memeCoins.adminQueue.useQuery(undefined, { enabled: isAdmin });
  const flashOrders = trpc.sprint83.adminFlashOrders.useQuery(undefined, { enabled: isAdmin });
  const updateFlashFulfillment = trpc.sprint83.updateFlashFulfillment.useMutation({ onSuccess: () => flashOrders.refetch() });
  const dropshipProducts = trpc.dropship.adminProducts.useQuery(undefined, { enabled: isAdmin });
  const tokenPurchases = trpc.dropship.adminTokenPurchases.useQuery(undefined, { enabled: isAdmin });
  const updateFulfillment = trpc.dropship.updateFulfillment.useMutation({ onSuccess: () => dropshipQueue.refetch() });
  const updateProduct = trpc.dropship.updateProduct.useMutation({ onSuccess: () => dropshipProducts.refetch() });
  const verifyCrypto = trpc.dropship.verifyCrypto.useMutation({ onSuccess: () => dropshipQueue.refetch() });
  const approveToken = trpc.dropship.approveTokenPurchase.useMutation({ onSuccess: () => tokenPurchases.refetch() });
  const skyPulse = trpc.operator.skyPulseStatus.useQuery(undefined, { enabled: isAdmin });
  const aiStatus = trpc.operator.aiStatus.useQuery(undefined, { enabled: isAdmin, refetchInterval: 15_000 });
  const updateSkyPulse = trpc.operator.skyPulseUpdate.useMutation({
    onSuccess: () => {
      skyPulse.refetch();
      utils.operator.siteControls.invalidate();
    },
  });
  const generateSkyPulse = trpc.operator.skyPulseGenerateNow.useMutation({ onSuccess: () => skyPulse.refetch() });
  const burstSkyPulse = trpc.operator.skyPulseBurst.useMutation({ onSuccess: () => skyPulse.refetch() });
  const charityBot = trpc.sprint100.adminStatus.useQuery(undefined, { enabled: isAdmin, refetchInterval: 8000 });
  const updateCharityBot = trpc.sprint100.adminUpdate.useMutation({ onSuccess: () => charityBot.refetch() });
  const dealCharityBot = trpc.sprint100.adminDealNow.useMutation({ onSuccess: () => charityBot.refetch() });
  const [pulseSurface, setPulseSurface] = useState<"mix" | "boards-thread" | "boards-reply" | "social" | "social-comment" | "social-react" | "reel-comment" | "litty-thread" | "litty-reply" | "squads" | "gaming" | "arcade" | "school" | "charity" | "karma" | "board-react">("mix");
  const [trackingDrafts, setTrackingDrafts] = useState<Record<number, string>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const setAiMargin = trpc.dropship.setAiMargin.useMutation();

  if (!isAuthenticated && !loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
        <div className="stat-card max-w-md p-12 text-center">
          <Lock className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h2 className="mb-2 text-2xl font-bold">Admin Access Required</h2>
          <a href={getLoginUrl()}><Button>Sign In</Button></a>
        </div>
      </div>
    );
  }

  if (isAuthenticated && !isAdmin) {
    return (
      <div className="cyber-shell flex min-h-[70vh] items-center justify-center px-4 py-16" data-testid="admin-access-denied">
        <div className="cyber-card max-w-md space-y-3 p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-[#f59e0b]" />
          <h1 className="font-mono text-2xl">Access denied</h1>
          <p className="text-sm text-zinc-300">The operator command center is limited to the admin role. Server procedures also reject non-admin callers.</p>
        </div>
      </div>
    );
  }

  const current = settings.data;
  const live = siteControls.data;

  return (
    <div className="cyber-shell min-h-screen overflow-x-hidden px-4 py-10 text-[var(--noir-fg,#e8fff4)]" data-testid="admin-command-center">
      <div className="mx-auto max-w-6xl space-y-6">
        <p className="font-mono text-xs tracking-[0.2em] text-[#00ff9d]">OPERATOR COMMAND CENTER</p>
        <h1 className="font-mono text-3xl font-bold">/admin</h1>
        <p className="text-sm text-zinc-300">Sandbox SKY444T controls only. No real-money escrow or cash-out.</p>
        <div className="flex flex-wrap gap-3 text-sm">
          <a href="/admin/charity-review" className="text-[#00ff9d] underline">Charity application review</a>
          <a href="/economy" className="text-[#00ff9d] underline">Economy dashboard</a>
          <a href="/token-store" className="text-[#00ff9d] underline">Token store</a>
          <Link href="/admin/finance" className="text-[#00ff9d] underline">Commission calculator</Link>
          <Link href="/status" className="text-[#00ff9d] underline">Production Scorecard</Link>
        </div>

        <UnifiedProfitCard />
        <AdminTipMargin />
        <AdminWishlistQueue />
        <AdminEasterEggs />
        <AdminOrdersQueue />
        <AdminSprint101Panels />
        <AdminBossGoal />
        <AdminCharityFullCircle />
        <AdminHopeHubPanel />

        <section className="cyber-card space-y-3 p-5" data-testid="admin-users-roles">
          <h2 className="font-mono text-sm text-[#00ff9d]">Users and roles</h2>
          <Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search handle, email, or fingerprint" className="bg-black/50 font-mono" />
          {(search.data ?? directory.data ?? []).map(row => (
            <div key={row.id} className="space-y-2 border border-white/10 p-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono">#{row.id} @{row.username || row.name} · {row.email || "no email"} · {row.role} · {row.fingerprint || "no key"} · {row.sky444tBalance ?? 0} SKY444T · {row.status || (row.suspendedAt ? "banned" : "active")}</span>
                {row.suspendedAt && <span className="text-[#f59e0b]">banned</span>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setRole.mutate({ userId: row.id, role: "admin" })}>Promote to Admin</Button>
                <Button size="sm" variant="outline" onClick={() => setRole.mutate({ userId: row.id, role: "moderator" })}>Promote to Moderator</Button>
                <Button size="sm" variant="outline" onClick={() => setRole.mutate({ userId: row.id, role: "user" })}>Set User</Button>
                <Button size="sm" variant="outline" onClick={() => suspend.mutate({ userId: row.id, suspended: !row.suspendedAt })}>
                  {row.suspendedAt ? "Unban" : "Ban"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => warnUser.mutate({ userId: row.id, reason: "Operator warning from /admin." })}>Warn</Button>
                <Button size="sm" variant="outline" onClick={() => revoke.mutate({ userId: row.id })}>Revoke sessions</Button>
              </div>
            </div>
          ))}
          <div className="grid gap-2 sm:grid-cols-4">
            <Input value={balanceUserId} onChange={event => setBalanceUserId(event.target.value)} placeholder="User ID" className="bg-black/50 font-mono" aria-label="Balance user id" />
            <Input value={balanceDelta} onChange={event => setBalanceDelta(event.target.value)} placeholder="Delta SKY444T" className="bg-black/50 font-mono" aria-label="Balance delta" />
            <Input value={balanceReason} onChange={event => setBalanceReason(event.target.value)} placeholder="Reason" className="bg-black/50" aria-label="Balance reason" />
            <Button size="sm" onClick={() => adjustBalance.mutate({
              userId: Number.parseInt(balanceUserId, 10),
              delta: Number.parseInt(balanceDelta, 10),
              reason: balanceReason,
            })}>Adjust SKY444T Balance</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => freezeAccount.mutate({
              userId: Number.parseInt(balanceUserId, 10),
              frozen: true,
              reason: balanceReason || "Admin freeze",
            })}>Freeze SKY444T account</Button>
            <Button size="sm" variant="outline" onClick={() => freezeAccount.mutate({
              userId: Number.parseInt(balanceUserId, 10),
              frozen: false,
              reason: balanceReason || "Admin unfreeze",
            })}>Unfreeze</Button>
            <Button size="sm" variant="outline" onClick={() => reverseLedger.mutate({
              userId: Number.parseInt(balanceUserId, 10),
              amount: Number.parseInt(balanceDelta, 10),
              reason: balanceReason || "Admin reverse",
            })}>Reverse SKY444T</Button>
          </div>
          <div className="space-y-1 text-xs text-zinc-400">
            {(tokenAudit.data ?? []).slice(0, 8).map((row) => (
              <p key={row.id}>{row.action} · user {row.targetUserId ?? "—"} · {row.amount} · {row.detail}</p>
            ))}
          </div>
        </section>

        <section className="cyber-card space-y-4 p-5" data-testid="admin-site-controls">
          <h2 className="font-mono text-sm text-[#00ff9d]">Site controls and kill-switches</h2>
          <div className="grid gap-2 text-xs text-zinc-300 sm:grid-cols-2">
            <p>PGP registration env: {live?.pgpRegistrationEnvEnabled ? "on" : "fail-closed"} · live: {live?.pgpRegistrationLive ? "open" : "closed"}</p>
            <p>Financial features env: {live?.financialFeaturesEnvEnabled ? "on" : "fail-closed"} · live: {live?.financialFeaturesLive ? "open" : "paused/closed"}</p>
            <p>SkyPulse env: {live?.skyPulseAutopostEnvEnabled ? "on" : "off"} · live: {live?.skyPulseAutopostLive ? "autoposting" : "idle"}</p>
          </div>
          {current && (
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ["maintenanceBanner", "Maintenance banner"],
                ["boardsReadOnly", "Read-only boards"],
                ["siteReadOnly", "Maintenance / read-only safety"],
                ["faucetPaused", "Pause faucet"],
                ["wagerPaused", "Pause wagers"],
                ["registrationOpen", "PGP registration runtime"],
                ["financialFeaturesPaused", "Pause financial features"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between border border-white/10 p-3 text-sm">
                  {label}
                  <Switch
                    checked={Boolean(current[key])}
                    onCheckedChange={value => updateSettings.mutate({ [key]: value })}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Input
              value={announcement || current?.announcementMessage || ""}
              onChange={event => setAnnouncement(event.target.value)}
              placeholder="Site-wide announcement"
              className="bg-black/50"
              aria-label="Site-wide announcement"
            />
            <Button size="sm" onClick={() => updateSettings.mutate({ announcementMessage: announcement, maintenanceBanner: true, maintenanceMessage: announcement || current?.maintenanceMessage })}>
              Publish announcement
            </Button>
          </div>
          <AdminHomepageAnnouncements />
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-meme-coin-payments">
          <h2 className="font-mono text-sm text-[#00ff9d]">DOGE and TRUMP receive wallets</h2>
          {memeAdmin.data?.options.needsConfig.doge ? <p className="text-sm text-amber-200">DOGE checkout needs configuring: set DOGE_RECEIVE_ADDRESS. Never store a private key.</p> : <p className="text-sm text-emerald-200">DOGE receive address is configured.</p>}
          {memeAdmin.data?.options.needsConfig.trump ? <p className="text-sm text-amber-200">TRUMP checkout needs configuring: set TRUMP_SOL_RECEIVE_ADDRESS. Never store a private key.</p> : <p className="text-sm text-emerald-200">TRUMP Solana receive address is configured.</p>}
          {(memeAdmin.data?.payments ?? []).slice(0, 20).map((payment: any) => (
            <div key={payment.publicId ?? payment.public_id} className="rounded-xl border border-white/10 p-3 text-xs">
              {(payment.coin ?? "").toUpperCase()} · {payment.purpose} · {payment.status} · {payment.quotedAmount ?? payment.quoted_amount} · {payment.publicId ?? payment.public_id}
            </div>
          ))}
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-dropship-fulfillment">
          <h2 className="font-mono text-sm text-[#00ff9d]">Super Shop and DHgate fulfillment</h2>
          <p className="text-xs text-zinc-400">Paid or queued orders show buyer, item, total paid, payment method, and the original DHgate link. Status changes email the buyer: paid, ordered from supplier, shipped with tracking, delivered, refunded.</p>
          {(dropshipQueue.data?.orders ?? []).length === 0 && <p className="text-sm text-zinc-400">No dropship orders yet.</p>}
          {(dropshipQueue.data?.orders ?? []).map((order: any) => (
            <div key={order.id} className="rounded-xl border border-white/10 p-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span>#{order.id} · {order.buyerHandle}{order.buyerEmail ? ` · ${order.buyerEmail}` : ""} · {(order.items ?? []).map((item: any) => item.title).join(", ")} · {order.paymentMethod} · {order.paymentStatus}</span>
                <span className="font-mono">{order.fulfillmentStatus}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">{order.shipping?.name}, {order.shipping?.line1}, {order.shipping?.city}</p>
              <p className="mt-1 font-mono text-xs">total ${(order.retailTotalCents / 100).toFixed(2)} · supplier ${(order.supplierCostCents / 100).toFixed(2)} · margin ${(order.profitMarginCents / 100).toFixed(2)}</p>
              {(order.items ?? []).map((item: any) => (
                <a key={item.sku} href={item.supplierUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-cyan-400 underline">Open Original DHgate Link</a>
              ))}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  className="border border-white/10 bg-black/50 px-2 py-1 font-mono text-xs"
                  value={order.fulfillmentStatus === "ordered_from_supplier" ? "ordered" : order.fulfillmentStatus}
                  onChange={event => updateFulfillment.mutate({ orderId: order.id, status: event.target.value as typeof FULFILLMENT_STATUSES[number], trackingNumber: trackingDrafts[order.id] ?? order.trackingNumber ?? "" })}
                  aria-label={`Fulfillment status for order ${order.id}`}
                >
                  {FULFILLMENT_STATUSES.map(status => <option key={status} value={status}>{FULFILLMENT_LABELS[status]}</option>)}
                </select>
                <Input
                  value={trackingDrafts[order.id] ?? order.trackingNumber ?? ""}
                  onChange={event => setTrackingDrafts({ ...trackingDrafts, [order.id]: event.target.value })}
                  placeholder="Tracking number"
                  className="w-44 bg-black/50 font-mono"
                  aria-label={`Tracking number for order ${order.id}`}
                />
                <Button size="sm" variant="outline" onClick={() => updateFulfillment.mutate({ orderId: order.id, status: order.fulfillmentStatus, trackingNumber: trackingDrafts[order.id] ?? "" })}>Save tracking</Button>
                {order.paymentStatus === "awaiting_tx_verification" && (
                  <>
                    <Button size="sm" onClick={() => verifyCrypto.mutate({ orderId: order.id, approved: true })}>Verify tx</Button>
                    <Button size="sm" variant="outline" onClick={() => verifyCrypto.mutate({ orderId: order.id, approved: false })}>Reject tx</Button>
                  </>
                )}
              </div>
            </div>
          ))}
          <div className="space-y-2">
            <p className="font-mono text-xs text-zinc-400">Product price and visibility</p>
            {(dropshipProducts.data ?? []).slice(0, 24).map((product: any) => (
              <div key={product.sku} className="flex flex-wrap items-center gap-2 border border-white/10 p-3 text-xs">
                <span className="font-mono">{product.sku} · {product.title} · ${(product.retailPriceCents / 100).toFixed(2)} · {product.hidden ? "hidden" : "visible"}</span>
                <Input
                  value={priceDrafts[product.sku] ?? String(product.retailPriceCents)}
                  onChange={event => setPriceDrafts({ ...priceDrafts, [product.sku]: event.target.value })}
                  className="w-28 bg-black/50 font-mono"
                  aria-label={`Price cents for ${product.sku}`}
                />
                <Button size="sm" variant="outline" onClick={() => updateProduct.mutate({ sku: product.sku, retailPriceCents: Number.parseInt(priceDrafts[product.sku] ?? String(product.retailPriceCents), 10) })}>Set price</Button>
                <Button size="sm" variant="outline" onClick={() => updateProduct.mutate({ sku: product.sku, hidden: !product.hidden })}>{product.hidden ? "Show" : "Hide"}</Button>
              </div>
            ))}
          </div>
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-flash-fulfillment">
          <h2 className="font-mono text-sm text-[#00ff9d]">Flash drop fulfillment queue</h2>
          <p className="text-xs text-zinc-400">SKY444T and Stripe test flash-drop orders route here for packing and shipment. No fiat cash-out.</p>
          {(flashOrders.data?.orders ?? []).length === 0 && <p className="text-sm text-zinc-400">No flash drop orders yet.</p>}
          {(flashOrders.data?.orders ?? []).map((order: any) => (
            <div key={order.id} className="rounded-xl border border-white/10 p-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span>#{order.id} · drop {order.dropId} · {order.paymentMethod} · {order.paymentStatus}</span>
                <span className="font-mono">{order.fulfillmentStatus}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["pending", "packed", "shipped", "delivered"] as const).map((status) => (
                  <Button key={status} size="sm" variant="outline" onClick={() => updateFlashFulfillment.mutate({ orderId: order.id, status })}>{status}</Button>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Token-store purchase queue</h2>
          {(tokenPurchases.data ?? []).map((purchase: any) => (
            <div key={purchase.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2 text-sm">
              <span>#{purchase.id} · {purchase.sky444tAmount ?? purchase.sky444t_amount} SKY444T · {purchase.paymentStatus ?? purchase.payment_status}</span>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => approveToken.mutate({ purchaseId: purchase.id, approved: true })}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => approveToken.mutate({ purchaseId: purchase.id, approved: false })}>Reject</Button>
              </div>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setAiMargin.mutate({ marginMultiplier: 1.25 })}>Set AI margin 1.25x</Button>
        </section>

        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Board and Super Shop moderation</h2>
          <div className="flex flex-wrap gap-2">
            <Input value={threadId} onChange={event => setThreadId(event.target.value)} placeholder="Thread ID" className="w-32 bg-black/50 font-mono" />
            <Button size="sm" variant="outline" onClick={() => moderateThread.mutate({ threadId: Number(threadId), pinned: true, reason: "Pinned by operator." })}>Pin</Button>
            <Button size="sm" variant="outline" onClick={() => moderateThread.mutate({ threadId: Number(threadId), locked: true, reason: "Locked by operator." })}>Lock</Button>
            <Button size="sm" variant="outline" onClick={() => moderateThread.mutate({ threadId: Number(threadId), hidden: true, reason: "Removed by operator." })}>Remove</Button>
          </div>
          {(shop.data ?? []).map(item => (
            <div key={item.sku} className="flex flex-wrap items-center gap-2 border border-white/10 p-3 text-xs">
              <span>{item.sku} · {item.vendorName}</span>
              <Button size="sm" variant="outline" onClick={() => moderateListing.mutate({ sku: item.sku, vendorFingerprint: item.vendorFingerprint, verified: true, flagged: false, note: "Vendor verified." })}>Verify</Button>
              <Button size="sm" variant="outline" onClick={() => moderateListing.mutate({ sku: item.sku, vendorFingerprint: item.vendorFingerprint, verified: false, flagged: true, note: "Listing flagged." })}>Flag</Button>
            </div>
          ))}
          {(disputes.data ?? []).map(item => (
            <div key={item.id} className="flex flex-wrap items-center gap-2 border border-white/10 p-3 text-xs">
              <span>Dispute #{item.id} · {item.status} · {item.summary}</span>
              {item.status !== "resolved" && (
                <Button size="sm" variant="outline" onClick={() => resolveDispute.mutate({ id: item.id, resolution: "Resolved as sandbox SKY444T dispute. No cash moved." })}>Resolve</Button>
              )}
            </div>
          ))}
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-content-reports">
          <h2 className="font-mono text-sm text-[#00ff9d]">Moderation reports</h2>
          {(reports.data ?? []).length === 0 && <p className="text-sm text-zinc-400">No pending content reports.</p>}
          {(reports.data ?? []).map((report: any) => (
            <div key={report.id} className="flex flex-wrap items-center gap-2 border border-white/10 p-3 text-xs">
              <span>#{report.id} · {report.reason} · post {report.postId ?? "—"} · user {report.targetUserId ?? "—"}</span>
              <Button size="sm" variant="outline" onClick={() => reviewReport.mutate({ reportId: report.id, action: "dismiss" })}>Dismiss</Button>
              <Button size="sm" variant="outline" onClick={() => reviewReport.mutate({ reportId: report.id, action: "remove" })}>Remove content</Button>
              <Button size="sm" variant="outline" onClick={() => reviewReport.mutate({ reportId: report.id, action: "warn", targetUserId: report.targetUserId ?? undefined, reason: "Warned from content report." })}>Warn user</Button>
            </div>
          ))}
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-ai-status">
          <h2 className="font-mono text-sm text-[#00ff9d]">AI provider status</h2>
          <p className="text-xs text-zinc-400">Shared LLM client for HOPE AI, SkyPulse, translation, and Sky School. Keys stay on the server and are never shown here.</p>
          <div className="grid gap-2 font-mono text-xs text-zinc-300 sm:grid-cols-2">
            <p>Configured: {aiStatus.data?.configured ? "yes" : "no"}</p>
            <p>Model: {aiStatus.data?.model || "—"}</p>
            <p>Requested model: {aiStatus.data?.requestedModel || "—"}</p>
            <p>Remapped from: {aiStatus.data?.remappedFrom || "—"}</p>
            <p>Provider host: {aiStatus.data?.providerHost || "—"}</p>
            <p>Key source: {aiStatus.data?.keySource || "—"}</p>
            <p>Last success: {aiStatus.data?.lastSuccessAt ?? "never"}</p>
            <p>Fallback rate: {aiStatus.data ? `${Math.round((aiStatus.data.fallbackRate ?? 0) * 100)}%` : "—"}</p>
          </div>
        </section>

        <AdminVotePanel />

        <section className="cyber-card space-y-4 p-5" data-testid="skypulse-admin-panel">
          <h2 className="font-mono text-sm text-[#00ff9d]">SkyPulse Engine</h2>
          <p className="text-xs text-zinc-400">Organic community bots for the feed, boards, Litty Lounge, reels, squads, arcade, school, charity, and karma. Auto-post stays off until you enable it here or set ENABLE_SKYPULSE_AUTOPOST=true. Every persona is labeled community bot and is never presented as a real person.</p>
          {skyPulse.data && (
            <>
              <label className="flex items-center justify-between border border-white/10 p-3 text-sm">
                Master auto-post
                <Switch
                  data-testid="skypulse-master-toggle"
                  checked={skyPulse.data.runtime.enabled}
                  onCheckedChange={value => updateSkyPulse.mutate({ enabled: value })}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" data-testid="skypulse-pause" onClick={() => updateSkyPulse.mutate({ enabled: false })}>Pause</Button>
                <Button size="sm" variant="outline" data-testid="skypulse-resume" onClick={() => updateSkyPulse.mutate({ enabled: true })}>Resume</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["chill", "normal", "lively"] as const).map(cadence => (
                  <Button
                    key={cadence}
                    size="sm"
                    variant={skyPulse.data.runtime.cadence === cadence ? "default" : "outline"}
                    onClick={() => updateSkyPulse.mutate({ cadence })}
                  >
                    {cadence}
                  </Button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {([
                  ["boardsThreads", "/boards threads"],
                  ["boardsReplies", "/boards replies"],
                  ["socialPosts", "/social posts"],
                  ["socialReplies", "feed replies"],
                  ["reactions", "reactions"],
                  ["reels", "reels"],
                  ["litty", "Litty Lounge 21+"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between border border-white/10 p-3 text-sm">
                    {label}
                    <Switch
                      checked={Boolean(skyPulse.data.runtime[key])}
                      onCheckedChange={value => updateSkyPulse.mutate({ [key]: value })}
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="border border-white/10 bg-black/50 px-2 py-1 font-mono text-xs"
                  value={pulseSurface}
                  onChange={event => setPulseSurface(event.target.value as typeof pulseSurface)}
                  data-testid="skypulse-surface-select"
                >
                  <option value="mix">mix</option>
                  <option value="boards-thread">/boards thread</option>
                  <option value="boards-reply">/boards reply</option>
                  <option value="social">/social post</option>
                  <option value="social-comment">feed reply</option>
                  <option value="social-react">feed reaction</option>
                  <option value="reel-comment">reel comment</option>
                  <option value="litty-thread">Litty thread</option>
                  <option value="litty-reply">Litty reply</option>
                  <option value="squads">squads</option>
                  <option value="gaming">gaming</option>
                  <option value="arcade">arcade / blackjack</option>
                  <option value="school">Sky School</option>
                  <option value="charity">charity</option>
                  <option value="karma">karma</option>
                  <option value="board-react">board reaction</option>
                </select>
                <Button
                  size="sm"
                  data-testid="skypulse-generate-now"
                  onClick={() => generateSkyPulse.mutate({ surface: pulseSurface })}
                  disabled={generateSkyPulse.isPending}
                >
                  Generate & Post One Now
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="skypulse-burst"
                  onClick={() => burstSkyPulse.mutate({ count: 4 })}
                  disabled={burstSkyPulse.isPending}
                >
                  Immediate burst
                </Button>
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xs text-zinc-400">Persona roster</p>
                {skyPulse.data.personas.map(persona => (
                  <label key={persona.id} className="flex items-center justify-between border border-white/10 p-3 text-xs">
                    <span>{persona.displayName} · {persona.voice}</span>
                    <Switch
                      checked={persona.enabled}
                      onCheckedChange={value => updateSkyPulse.mutate({ personasEnabled: { [persona.id]: value } })}
                    />
                  </label>
                ))}
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xs text-zinc-400">Recent pulse log</p>
                {skyPulse.data.history.length === 0 && <p className="text-xs text-zinc-500">No SkyPulse posts yet.</p>}
                {skyPulse.data.history.map(entry => (
                  <div key={entry.id} className="border border-white/10 p-2">
                    <p className="font-mono text-[11px] text-zinc-400">
                      {new Date(entry.createdAt).toISOString()} · {entry.personaId} · {entry.surface} · {entry.source} · {entry.topicKey}
                    </p>
                    <p className="mt-1 text-xs text-zinc-300">{entry.content}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="cyber-card space-y-4 p-5" data-testid="charity-bot-admin-panel">
          <h2 className="font-mono text-sm text-[#00ff9d]">Lucky the Charity Bot</h2>
          <p className="text-xs text-zinc-400">Labeled community bot. Plays the existing provably fair blackjack engine with house demo chips. Wins add impact points. Not a user wager. Kill switch stays fail-closed unless ENABLE_CHARITY_BOT=true or you enable it here.</p>
          {charityBot.data && (
            <>
              <label className="flex items-center justify-between border border-white/10 p-3 text-sm">
                Charity bot live play
                <Switch
                  data-testid="charity-bot-master-toggle"
                  checked={charityBot.data.enabled}
                  onCheckedChange={value => updateCharityBot.mutate({ enabled: value })}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" data-testid="charity-bot-pause" onClick={() => updateCharityBot.mutate({ enabled: false })}>Pause</Button>
                <Button size="sm" variant="outline" data-testid="charity-bot-resume" onClick={() => updateCharityBot.mutate({ enabled: true })}>Resume</Button>
                <Button size="sm" data-testid="charity-bot-deal-now" onClick={() => dealCharityBot.mutate()} disabled={dealCharityBot.isPending}>Deal a hand now</Button>
              </div>
              <p className="text-xs text-zinc-500">Env default: {charityBot.data.envDefault ? "on" : "off"} · phase {charityBot.data.live.phase} · impact {charityBot.data.live.totalRaisedPoints} pts</p>
            </>
          )}
        </section>

        <section className="cyber-card space-y-3 p-5" data-testid="admin-economy-kpis">
          <h2 className="font-mono text-sm text-[#00ff9d]">Economy, treasury and charity</h2>
          <p className="text-sm text-zinc-300">{treasury.data?.disclaimer}</p>
          <div className="grid gap-2 font-mono text-xs text-zinc-300 sm:grid-cols-2">
            <p>Giveaway pool remaining: {kpis.data?.giveawayPoolRemaining ?? treasury.data?.snapshot.communityRewardsRemaining ?? 250000} / {kpis.data?.giveawayPoolTotal ?? 250000}</p>
            <p>Sale pool remaining: {kpis.data?.salePoolRemaining ?? treasury.data?.snapshot.tokenStoreRemaining ?? 750000} / {kpis.data?.salePoolTotal ?? 750000} at ${kpis.data?.salePriceUsd ?? 0.44}/coin</p>
            <p>Charity impact points: {kpis.data?.charityImpactPoints ?? 0} · {kpis.data?.charitySplitPercent ?? 10}% split</p>
            <p>HOPE AI requests: {kpis.data?.hopeAi?.requestCount ?? 0}</p>
          </div>
          <label className="block text-sm">
            Daily reward cap
            <Input
              type="number"
              defaultValue={current?.dailyRewardCap ?? 250}
              className="mt-1 w-40 bg-black/50 font-mono"
              onBlur={event => updateSettings.mutate({ dailyRewardCap: Number(event.target.value) })}
            />
          </label>
          <div className="space-y-2">
            {(audit.data ?? []).map(entry => (
              <p key={entry.id} className="font-mono text-xs text-zinc-400">{new Date(entry.createdAt).toISOString()} · {entry.action}</p>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
