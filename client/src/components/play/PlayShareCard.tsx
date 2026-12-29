import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function PlayShareCard(props: { gameTitle: string; score: number; streak: number }) {
  const [busy, setBusy] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://skycoin4444.com";
  const url = `${origin}${typeof window !== "undefined" ? window.location.pathname : "/play"}`;
  const headline = `I scored ${props.score} in ${props.gameTitle} on SKYCOIN4444 Quick Play. Streak ${props.streak}.`;

  const copyLink = async () => {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(`${headline} ${url}`);
      toast.success("Score card link copied.");
    } catch {
      toast.error("Could not copy the score card.");
    } finally {
      setBusy(false);
    }
  };

  const copyImage = async () => {
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#07090d";
      ctx.fillRect(0, 0, 1200, 630);
      ctx.fillStyle = "#00ff9d";
      ctx.font = "bold 28px monospace";
      ctx.fillText("SKYCOIN4444 QUICK PLAY", 64, 90);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 56px sans-serif";
      ctx.fillText(props.gameTitle, 64, 200);
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 72px sans-serif";
      ctx.fillText(String(props.score), 64, 310);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = "28px sans-serif";
      ctx.fillText(`Streak ${props.streak} · skill game, not a wager`, 64, 380);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "22px monospace";
      ctx.fillText(url, 64, 540);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not render share image");
      if (navigator.clipboard && "write" in navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast.success("Share image copied.");
      } else {
        await navigator.clipboard.writeText(`${headline} ${url}`);
        toast.success("Score text copied.");
      }
    } catch {
      toast.error("Could not build the share card.");
    } finally {
      setBusy(false);
    }
  };

  const tweet = () => {
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${headline} ${url}`)}`;
    window.open(intent, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4" data-testid="play-share-card">
      <p className="text-sm font-semibold">Share this score</p>
      <p className="mt-1 text-xs text-white/50">{headline}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => void copyImage()} disabled={busy}>Copy image</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => void copyLink()} disabled={busy}>Copy link</Button>
        <Button type="button" size="sm" variant="outline" onClick={tweet}>Share on X</Button>
      </div>
    </div>
  );
}
