import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { referralInviteUrl } from "@shared/sprint81-fair";

type ShareKind = "crash-win" | "certificate" | "charity";

export function ViralShareCard(props: {
  kind: ShareKind;
  headline: string;
  multiplier?: number;
  charity?: number;
  trackTitle?: string;
  charityTotal?: number;
}) {
  const { user, isAuthenticated } = useAuth();
  const [busy, setBusy] = useState(false);
  const create = trpc.viralShare.create.useMutation();
  const handle = (user as { username?: string | null; name?: string | null } | null)?.username || user?.name || "sky";
  const origin = typeof window !== "undefined" ? window.location.origin : "https://skycoin4444.com";
  const fallbackUrl = useMemo(() => referralInviteUrl(origin, handle), [origin, handle]);

  const payload = async () => {
    if (!isAuthenticated) {
      return { headline: props.headline, inviteUrl: fallbackUrl, xIntent: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${props.headline} ${fallbackUrl}`)}` };
    }
    return create.mutateAsync({
      kind: props.kind,
      origin,
      multiplier: props.multiplier,
      charity: props.charity,
      trackTitle: props.trackTitle,
      charityTotal: props.charityTotal,
    });
  };

  const copyLink = async () => {
    setBusy(true);
    try {
      const share = await payload();
      await navigator.clipboard.writeText(share.inviteUrl);
      toast.success("Invite link copied with your referral handle.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not copy invite link");
    } finally {
      setBusy(false);
    }
  };

  const copyImage = async () => {
    setBusy(true);
    try {
      const share = await payload();
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#07090d";
      ctx.fillRect(0, 0, 1200, 630);
      ctx.fillStyle = "#00ff9d";
      ctx.font = "bold 28px monospace";
      ctx.fillText("SKYCOIN4444", 64, 80);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 42px sans-serif";
      wrapText(ctx, share.headline, 64, 180, 1070, 52);
      ctx.fillStyle = "#f59e0b";
      ctx.font = "24px monospace";
      ctx.fillText(share.inviteUrl, 64, 540);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = "18px sans-serif";
      ctx.fillText("SKY444T is a $0-value sandbox utility credit. No cash-out.", 64, 580);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not render share image");
      if (navigator.clipboard && "write" in navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Share image copied.");
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "skycoin4444-share.png";
        link.click();
        URL.revokeObjectURL(url);
        toast.success("Share image downloaded.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not copy share image");
    } finally {
      setBusy(false);
    }
  };

  const postX = async () => {
    const share = await payload();
    window.open(share.xIntent, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rounded-2xl border border-[#00ff9d]/25 bg-[linear-gradient(180deg,rgba(0,255,157,0.08),transparent)] p-4" data-testid="viral-share-card">
      <p className="font-mono text-[10px] tracking-[0.25em] text-[#00ff9d]">VIRAL SHARE CARD</p>
      <p className="mt-2 text-sm text-white/80">{props.headline}</p>
      <p className="mt-1 truncate font-mono text-xs text-amber-200">{fallbackUrl}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" data-hawking-target="share-image" disabled={busy} onClick={copyImage}>Copy Share Image</Button>
        <Button size="sm" variant="outline" data-hawking-target="share-link" disabled={busy} onClick={copyLink}>Copy Invite Link</Button>
        <Button size="sm" variant="outline" data-hawking-target="share-x" disabled={busy} onClick={postX}>Post to X</Button>
      </div>
    </div>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  let cursor = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth) {
      ctx.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, x, cursor);
}
