import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { DROPSHIP_CATALOG } from "@shared/dropship-catalog";

export function AdminSprint101Panels() {
  const status = trpc.sprint101.importerStatus.useQuery();
  const drafts = trpc.sprint101.originalDrafts.useQuery();
  const originals = trpc.sprint101.originals.useQuery();
  const preview = trpc.sprint101.previewImport.useMutation();
  const publish = trpc.sprint101.publishImport.useMutation({
    onSuccess: () => toast.success("Listing photos published"),
    onError: (error) => toast.error(error.message),
  });
  const upload = trpc.sprint101.uploadManualImages.useMutation({
    onSuccess: () => toast.success("Manual photos stored"),
    onError: (error) => toast.error(error.message),
  });
  const refresh = trpc.sprint101.refreshImages.useMutation({
    onSuccess: (result) => toast.success(`Refresh finished · ${result.results.filter((item) => item.ok).length} updated`),
  });
  const generate = trpc.sprint101.generateOriginalDraft.useMutation({
    onSuccess: () => {
      toast.success("Draft saved for review");
      drafts.refetch();
    },
  });
  const review = trpc.sprint101.reviewOriginalDraft.useMutation({ onSuccess: () => drafts.refetch() });
  const setPublished = trpc.sprint101.setOriginalPublished.useMutation({ onSuccess: () => originals.refetch() });
  const [sku, setSku] = useState(DROPSHIP_CATALOG[0]?.sku ?? "");
  const [url, setUrl] = useState("");
  const [topic, setTopic] = useState("A one-page incident communication checklist");
  const [files, setFiles] = useState<string[]>([]);

  return (
    <>
      <section className="cyber-card space-y-3 p-5" data-testid="admin-dhgate-import">
        <h2 className="font-mono text-sm text-[#00ff9d]">Import from DHgate URL</h2>
        <p className="text-xs text-zinc-400">
          Pulls title, price, variants, and listing images through the official Open Platform API when credentials are set.
          Automated HTML fetches honor robots.txt and stop if DHgate returns a bot challenge. Branded or licensed goods are blocked.
        </p>
        <p className="font-mono text-[11px] text-zinc-500">
          API ready: {status.data?.credentials.readyForApi ? "yes" : "no"}
          {status.data?.credentials.missing?.length ? ` · missing ${status.data.credentials.missing.join(", ")}` : ""}
          {" · "}S3: {status.data?.s3Configured ? "configured" : "local fallback"}
        </p>
        <select value={sku} onChange={(event) => setSku(event.target.value)} className="w-full rounded-md border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs">
          {DROPSHIP_CATALOG.map((item) => <option key={item.sku} value={item.sku}>{item.sku} · {item.title}</option>)}
        </select>
        <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://www.dhgate.com/product/example/123456789.html" className="bg-black/50 font-mono" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => preview.mutate({ url, sku })}>Preview listing</Button>
          <Button size="sm" variant="outline" onClick={() => publish.mutate({ sku, url })} disabled={!preview.data?.ok}>Publish photos</Button>
          <Button size="sm" variant="outline" onClick={() => refresh.mutate({})}>Refresh images</Button>
        </div>
        {preview.data && (
          <div className="rounded-xl border border-white/10 p-3 text-xs text-zinc-300">
            <p>{preview.data.message}</p>
            {preview.data.listing && (
              <>
                <p className="mt-2 font-semibold">{preview.data.listing.title}</p>
                <p>{preview.data.listing.imageUrls.length} listing images · {preview.data.listing.variants.length} variants</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {preview.data.listing.imageUrls.slice(0, 6).map((image) => (
                    <img key={image} src={image} alt="" className="h-20 w-full rounded object-cover" />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        <label className="block text-xs text-zinc-400">
          Manual image upload fallback
          <input
            type="file"
            accept="image/*"
            multiple
            className="mt-1 block w-full text-xs"
            onChange={async (event) => {
              const selected = [...(event.target.files ?? [])];
              const encoded = await Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = () => reject(reader.error);
                reader.readAsDataURL(file);
              })));
              setFiles(encoded);
            }}
          />
        </label>
        <Button size="sm" variant="outline" disabled={files.length === 0} onClick={() => upload.mutate({ sku, url: url || undefined, imagesBase64: files })}>
          Re-host image
        </Button>
      </section>

      <section className="cyber-card space-y-3 p-5" data-testid="admin-originals-review">
        <h2 className="font-mono text-sm text-[#00ff9d]">Skycoin Originals review</h2>
        <p className="text-xs text-zinc-400">Generate a draft with the shared LLM client, then approve or reject before any new pack goes on sale.</p>
        <Input value={topic} onChange={(event) => setTopic(event.target.value)} className="bg-black/50" />
        <Button size="sm" onClick={() => generate.mutate({ topic })}>Generate draft</Button>
        {(drafts.data ?? []).map((draft) => (
          <div key={draft.id} className="rounded-xl border border-white/10 p-3 text-xs">
            <p className="font-semibold">{draft.title} · {draft.status}</p>
            <p className="mt-1 line-clamp-4 text-zinc-400">{draft.body}</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => review.mutate({ id: draft.id, status: "approved" })}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => review.mutate({ id: draft.id, status: "rejected" })}>Reject</Button>
            </div>
          </div>
        ))}
        {(originals.data ?? []).map((item) => (
          <div key={item.sku} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>{item.sku} · {item.title}</span>
            <Button size="sm" variant="outline" onClick={() => setPublished.mutate({ sku: item.sku, published: false })}>Unpublish</Button>
          </div>
        ))}
      </section>
    </>
  );
}
