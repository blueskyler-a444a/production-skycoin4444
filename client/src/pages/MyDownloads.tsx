import { useEffect } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function MyDownloads() {
  const { isAuthenticated } = useAuth();
  const downloads = trpc.sprint101.myDownloads.useQuery(undefined, { enabled: isAuthenticated });
  const confirm = trpc.sprint101.confirmOriginal.useMutation({
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message);
      else {
        toast.success("Download unlocked");
        downloads.refetch();
      }
    },
  });

  useEffect(() => {
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (sessionId && isAuthenticated) confirm.mutate({ sessionId });
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg space-y-3 p-4">
        <h1 className="text-2xl font-bold">My Downloads</h1>
        <p className="text-sm text-zinc-400">Sign in to see purchased Skycoin Originals.</p>
        <Link href="/login" className="text-cyan-300 underline">Open login</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 overflow-x-hidden px-3 py-4" data-testid="my-downloads">
      <h1 className="text-2xl font-bold">My Downloads</h1>
      <p className="text-sm text-zinc-400">Links are signed and expire after 15 minutes. Refresh this page for a new set.</p>
      {(downloads.data ?? []).length === 0 ? (
        <p className="text-sm text-zinc-500">No Originals yet. <Link href="/shop/originals" className="text-emerald-300 underline">Browse the catalog</Link>.</p>
      ) : (
        (downloads.data ?? []).map((item) => (
          <section key={item.sku} className="rounded-2xl border border-white/10 p-4">
            <h2 className="font-semibold">{item.title}</h2>
            <div className="mt-3 flex flex-col gap-2">
              {item.files.map((file) => (
                <a key={file.name} href={file.href} className="text-sm text-cyan-300 underline">{file.label}</a>
              ))}
            </div>
          </section>
        ))
      )}
      <Button variant="outline" onClick={() => downloads.refetch()}>Refresh signed links</Button>
    </div>
  );
}
