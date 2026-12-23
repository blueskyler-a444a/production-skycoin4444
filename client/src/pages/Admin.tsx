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

export default function Admin() {
  const { user, isAuthenticated, loading } = useAuth();
  const isAdmin = user?.role === "admin";
  const settings = trpc.operator.settings.useQuery(undefined, { enabled: isAdmin });
  const directory = trpc.operator.directory.useQuery({ query: "" }, { enabled: isAdmin });
  const shop = trpc.operator.shopQueue.useQuery(undefined, { enabled: isAdmin });
  const disputes = trpc.operator.disputes.useQuery(undefined, { enabled: isAdmin });
  const treasury = trpc.operator.treasury.useQuery(undefined, { enabled: isAdmin });
  const audit = trpc.operator.audit.useQuery(undefined, { enabled: isAdmin });
  const utils = trpc.useUtils();
  const updateSettings = trpc.operator.updateSettings.useMutation({ onSuccess: () => utils.operator.settings.invalidate() });
  const setRole = trpc.operator.setRole.useMutation({ onSuccess: () => utils.operator.directory.invalidate() });
  const suspend = trpc.operator.suspend.useMutation({ onSuccess: () => utils.operator.directory.invalidate() });
  const revoke = trpc.operator.revokeSessions.useMutation();
  const moderateThread = trpc.operator.moderateThread.useMutation();
  const moderateListing = trpc.operator.moderateListing.useMutation({ onSuccess: () => utils.operator.shopQueue.invalidate() });
  const resolveDispute = trpc.operator.resolveDispute.useMutation({ onSuccess: () => utils.operator.disputes.invalidate() });
  const [query, setQuery] = useState("");
  const [threadId, setThreadId] = useState("");
  const search = trpc.operator.directory.useQuery({ query }, { enabled: isAdmin });
  const dropshipQueue = trpc.dropship.adminQueue.useQuery(undefined, { enabled: isAdmin });
  const flashOrders = trpc.sprint83.adminFlashOrders.useQuery(undefined, { enabled: isAdmin });
  const updateFlashFulfillment = trpc.sprint83.updateFlashFulfillment.useMutation({ onSuccess: () => flashOrders.refetch() });
  const tokenPurchases = trpc.dropship.adminTokenPurchases.useQuery(undefined, { enabled: isAdmin });
  const updateFulfillment = trpc.dropship.updateFulfillment.useMutation({ onSuccess: () => dropshipQueue.refetch() });
  const verifyCrypto = trpc.dropship.verifyCrypto.useMutation({ onSuccess: () => dropshipQueue.refetch() });
  const approveToken = trpc.dropship.approveTokenPurchase.useMutation({ onSuccess: () => tokenPurchases.refetch() });
  const skyPulse = trpc.operator.skyPulseStatus.useQuery(undefined, { enabled: isAdmin });
  const updateSkyPulse = trpc.operator.skyPulseUpdate.useMutation({ onSuccess: () => skyPulse.refetch() });
  const generateSkyPulse = trpc.operator.skyPulseGenerateNow.useMutation({ onSuccess: () => skyPulse.refetch() });
  const [pulseSurface, setPulseSurface] = useState<"mix" | "boards-thread" | "boards-reply" | "social">("mix");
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
        </div>

        <UnifiedProfitCard />
        <AdminTipMargin />
        <AdminWishlistQueue />
        <AdminEasterEggs />
        <AdminBossGoal />

        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Dropship fulfillment queue</h2>
          <p className="text-xs text-zinc-400">Paid or queued orders show buyer shipping, payment method, retail vs supplier cost vs margin, and the original DHgate link.</p>
          {(dropshipQueue.data?.orders ?? []).length === 0 && <p className="text-sm text-zinc-400">No dropship orders yet.</p>}
          {(dropshipQueue.data?.orders ?? []).map((order: any) => (
            <div key={order.id} className="rounded-xl border border-white/10 p-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span>#{order.id} · {order.buyerHandle} · {order.paymentMethod} · {order.paymentStatus}</span>
                <span className="font-mono">{order.fulfillmentStatus}</span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">{order.shipping?.name}, {order.shipping?.line1}, {order.shipping?.city}</p>
              <p className="mt-1 font-mono text-xs">retail ${(order.retailTotalCents / 100).toFixed(2)} · supplier ${(order.supplierCostCents / 100).toFixed(2)} · margin ${(order.profitMarginCents / 100).toFixed(2)}</p>
              {(order.items ?? []).map((item: any) => (
                <a key={item.sku} href={item.supplierUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-cyan-400 underline">Open Original DHgate Link</a>
              ))}
              <div className="mt-2 flex flex-wrap gap-2">
                {(["pending", "ordered_from_supplier", "shipped", "delivered"] as const).map((status) => (
                  <Button key={status} size="sm" variant="outline" onClick={() => updateFulfillment.mutate({ orderId: order.id, status })}>{status}</Button>
                ))}
                {order.paymentStatus === "awaiting_tx_verification" && (
                  <>
                    <Button size="sm" onClick={() => verifyCrypto.mutate({ orderId: order.id, approved: true })}>Verify tx</Button>
                    <Button size="sm" variant="outline" onClick={() => verifyCrypto.mutate({ orderId: order.id, approved: false })}>Reject tx</Button>
                  </>
                )}
              </div>
            </div>
          ))}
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

        <section className="cyber-card space-y-4 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">System controls</h2>
          {current && (
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ["maintenanceBanner", "Maintenance banner"],
                ["boardsReadOnly", "Read-only boards"],
                ["faucetPaused", "Pause faucet"],
                ["wagerPaused", "Pause wagers"],
                ["registrationOpen", "Public registration toggle"],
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
        </section>

        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">User and PGP key directory</h2>
          <Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search handle or fingerprint" className="bg-black/50 font-mono" />
          {(search.data ?? directory.data ?? []).map(row => (
            <div key={row.id} className="flex flex-wrap items-center gap-2 border border-white/10 p-3 text-xs">
              <span className="font-mono">#{row.id} @{row.username || row.name} · {row.role} · {row.fingerprint || "no key"}</span>
              {row.suspendedAt && <span className="text-[#f59e0b]">suspended</span>}
              <Button size="sm" variant="outline" onClick={() => setRole.mutate({ userId: row.id, role: row.role === "admin" ? "user" : "admin" })}>
                {row.role === "admin" ? "Demote" : "Promote admin"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => suspend.mutate({ userId: row.id, suspended: !row.suspendedAt })}>
                {row.suspendedAt ? "Unsuspend" : "Suspend"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => revoke.mutate({ userId: row.id })}>Revoke sessions</Button>
            </div>
          ))}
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

        <section className="cyber-card space-y-4 p-5" data-testid="skypulse-admin-panel">
          <h2 className="font-mono text-sm text-[#00ff9d]">SkyPulse Engine</h2>
          <p className="text-xs text-zinc-400">Organic community hosts for /boards and /social. Auto-post stays off until you enable it here or set ENABLE_SKYPULSE_AUTOPOST=true. Every host post is labeled AI Host.</p>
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
                </select>
                <Button
                  size="sm"
                  data-testid="skypulse-generate-now"
                  onClick={() => generateSkyPulse.mutate({ surface: pulseSurface })}
                  disabled={generateSkyPulse.isPending}
                >
                  Generate & Post One Now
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
                <p className="font-mono text-xs text-zinc-400">Recent SkyPulse history</p>
                {skyPulse.data.history.length === 0 && <p className="text-xs text-zinc-500">No SkyPulse posts yet.</p>}
                {skyPulse.data.history.map(entry => (
                  <p key={entry.id} className="font-mono text-[11px] text-zinc-400">
                    {new Date(entry.createdAt).toISOString()} · {entry.personaId} · {entry.surface} · {entry.source} · {entry.topicKey}
                  </p>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="cyber-card space-y-3 p-5">
          <h2 className="font-mono text-sm text-[#00ff9d]">Treasury and audit</h2>
          <p className="text-sm text-zinc-300">{treasury.data?.disclaimer}</p>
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
