import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatUsd } from "@shared/super-shop-catalog";

export default function OriginalProduct() {
  const { isAuthenticated } = useAuth();
  const [, params] = useRoute("/shop/originals/:sku");
  const sku = params?.sku ?? "";
  const product = trpc.sprint101.original.useQuery({ sku }, { enabled: Boolean(sku) });
  const checkout = trpc.sprint101.checkoutOriginal.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else if (result.url) window.location.href = result.url;
    },
  });

  if (product.isLoading) return <div className="p-4 text-sm text-zinc-400">Loading Original…</div>;
  if (!product.data) {
    return (
      <div className="p-4">
        <p>This Original is not published.</p>
        <Link href="/shop/originals" className="text-emerald-300 underline">Back to Originals</Link>
      </div>
    );
  }
  const item = product.data;
  return (
    <div className="mx-auto max-w-3xl space-y-4 overflow-x-hidden px-3 py-4" data-testid="original-product-page">
      <Link href="/shop/originals" className="text-sm text-emerald-300 underline">Originals catalog</Link>
      <img src={item.coverPath} alt="" className="w-full rounded-2xl border border-white/10" />
      <p className="font-mono text-[11px] text-emerald-300">{item.sku}</p>
      <h1 className="text-2xl font-bold">{item.title}</h1>
      <p className="text-sm leading-6 text-zinc-300">{item.description}</p>
      {item.disclaimer && <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-100">{item.disclaimer}</p>}
      <img src={item.previewPath} alt="Sample preview page" className="w-full rounded-2xl border border-white/10" loading="lazy" />
      <p className="font-mono text-cyan-300">{formatUsd(item.priceCents)}</p>
      {item.charityAllocationBps > 0 && (
        <p className="text-xs text-amber-200">{item.charityAllocationBps / 100}% modeled charity allocation to {item.charityCauseId}. Sandbox impact only.</p>
      )}
      <ul className="text-sm text-zinc-400">
        {item.files.map((file) => <li key={file.name}>{file.label} · {file.kind.toUpperCase()}</li>)}
      </ul>
      <Button
        disabled={checkout.isPending}
        onClick={() => {
          if (!isAuthenticated) {
            window.location.href = "/login";
            return;
          }
          checkout.mutate({ sku: item.sku });
        }}
      >
        Buy with Stripe TEST
      </Button>
    </div>
  );
}
